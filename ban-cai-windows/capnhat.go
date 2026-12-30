package main

import (
	"context"
	"crypto/ed25519"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

// ban là phiên bản của tệp .exe, dung.sh ghi vào lúc dựng.
var ban = "0.0.0.0"

// khoaKy là khóa công khai (Ed25519) để nhận đúng bộ cài do chủ phần mềm phát hành. Tệp phiên bản hoặc bộ cài
// bị thay thì chữ ký không khớp và phần mềm không cài. Khóa bí mật không nằm trong kho mã, xem phat-hanh/HUONG_DAN.md.
var khoaKy = "zwwGoAZ48gDzTINeIF+ZrzuAgY/YmSJvT4AWI1zaH3M="

// BanWin là phần "win" trong phien-ban.json.
type BanWin struct {
	Ban    string `json:"ban"`
	Tep    string `json:"tep"`
	Co     int64  `json:"co"`
	Sha256 string `json:"sha256"`
	Ky     string `json:"ky"`
}

// chuKy là đoạn chữ được ký; phat-hanh/phat-hanh.mjs phải ghép giống hệt.
func (b BanWin) chuKy() []byte {
	return []byte(fmt.Sprintf("tuna-builder-cap-nhat\n%s\n%s\n%d\n%s", b.Ban, b.Tep, b.Co, b.Sha256))
}

// BanMoi là kết quả kiểm tra trả cho trang.
type BanMoi struct {
	Moi    bool     `json:"moi"`
	Ban    string   `json:"ban"`
	Dang   string   `json:"dang"`
	Ngay   string   `json:"ngay"`
	GhiChu []string `json:"ghiChu"`
	Co     int64    `json:"co"`
	Tep    string   `json:"tep"`
}

type CapNhat struct {
	khoa   sync.Mutex
	thuMuc string // nơi chứa bộ cài tải về
	win    BanWin // bản mới đã kiểm chữ ký
}

var khach = &http.Client{
	Transport: &http.Transport{Proxy: http.ProxyFromEnvironment, ForceAttemptHTTP2: true, TLSHandshakeTimeout: 15 * time.Second, ResponseHeaderTimeout: 30 * time.Second},
	CheckRedirect: func(r *http.Request, qua []*http.Request) error {
		if len(qua) > 5 {
			return errors.New("chuyển hướng quá nhiều lần")
		}
		return duongDanDuoc(r.URL.String())
	},
}

// duongDanDuoc chỉ nhận https, trừ địa chỉ trên chính máy này (dùng khi thử).
func duongDanDuoc(s string) error {
	u, err := url.Parse(s)
	if err == nil && (u.Scheme == "https" && u.Host != "" || u.Scheme == "http" && u.Hostname() == "127.0.0.1") {
		return nil
	}
	return errors.New("địa chỉ cập nhật không hợp lệ")
}

func tachBan(s string) (r [4]int, ok bool) {
	p := strings.Split(s, ".")
	if len(p) != 4 {
		return r, false
	}
	for i, x := range p {
		n, err := strconv.Atoi(x)
		if err != nil || n < 0 {
			return r, false
		}
		r[i] = n
	}
	return r, true
}

// moiHon cho biết a mới hơn b. Số phiên bản dạng năm.tháng.ngày.lần.
func moiHon(a, b string) bool {
	x, ok1 := tachBan(a)
	y, ok2 := tachBan(b)
	if !ok1 || !ok2 {
		return false
	}
	for i := range x {
		if x[i] != y[i] {
			return x[i] > y[i]
		}
	}
	return false
}

func (c *CapNhat) kiemTra(ctx context.Context, nguon string) (*BanMoi, error) {
	if err := duongDanDuoc(nguon); err != nil {
		return nil, err
	}
	ctx, thoi := context.WithTimeout(ctx, 30*time.Second)
	defer thoi()
	q, err := http.NewRequestWithContext(ctx, http.MethodGet, nguon, nil)
	if err != nil {
		return nil, err
	}
	q.Header.Set("Cache-Control", "no-cache")
	t, err := khach.Do(q)
	if err != nil {
		return nil, errors.New("chưa nối được tới nơi phát hành, hãy kiểm tra mạng")
	}
	defer t.Body.Close()
	if t.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("nơi phát hành trả lời mã %d", t.StatusCode)
	}
	var tep struct {
		Ngay   string   `json:"ngay"`
		GhiChu []string `json:"ghiChu"`
		Win    BanWin   `json:"win"`
	}
	if err := json.NewDecoder(io.LimitReader(t.Body, 1<<20)).Decode(&tep); err != nil {
		return nil, errors.New("tệp thông tin phiên bản bị hỏng")
	}
	w := tep.Win
	r := &BanMoi{Ban: w.Ban, Dang: ban, Ngay: tep.Ngay, GhiChu: tep.GhiChu, Co: w.Co, Tep: w.Tep}
	if !moiHon(w.Ban, ban) {
		os.RemoveAll(c.thuMuc) // bộ cài của lần cập nhật trước, không cần nữa
		return r, nil
	}
	khoa, e1 := base64.StdEncoding.DecodeString(khoaKy)
	ky, e2 := base64.StdEncoding.DecodeString(w.Ky)
	if e1 != nil || e2 != nil || len(khoa) != ed25519.PublicKeySize || !ed25519.Verify(khoa, w.chuKy(), ky) {
		return nil, errors.New("chữ ký của bản mới không đúng, phần mềm không cập nhật để bảo đảm an toàn")
	}
	if err := duongDanDuoc(w.Tep); err != nil {
		return nil, err
	}
	c.khoa.Lock()
	c.win = w
	c.khoa.Unlock()
	r.Moi = true
	return r, nil
}

func (c *CapNhat) tepCai(w BanWin) string {
	return filepath.Join(c.thuMuc, "Cai_dat_"+w.Ban+".exe") // Ban đã ký, chỉ gồm số và dấu chấm
}

func dungTep(tep string, w BanWin) bool {
	f, err := os.Open(tep)
	if err != nil {
		return false
	}
	defer f.Close()
	h := sha256.New()
	n, err := io.Copy(h, f)
	return err == nil && n == w.Co && hex.EncodeToString(h.Sum(nil)) == w.Sha256
}

// tai tải bộ cài đã kiểm chữ ký, đối chiếu kích thước và mã SHA-256. bao nhận phần trăm đã tải.
func (c *CapNhat) tai(ctx context.Context, bao func(int)) (string, error) {
	c.khoa.Lock()
	defer c.khoa.Unlock()
	w := c.win
	if w.Ban == "" {
		return "", errors.New("chưa có bản mới để tải")
	}
	tep := c.tepCai(w)
	if dungTep(tep, w) {
		return tep, nil
	}
	os.RemoveAll(c.thuMuc)
	if err := os.MkdirAll(c.thuMuc, 0o700); err != nil {
		return "", err
	}
	ctx, thoi := context.WithCancel(ctx)
	defer thoi()
	const choDoi = time.Minute // mạng đứng quá lâu thì bỏ
	hen := time.AfterFunc(choDoi, thoi)
	defer hen.Stop()
	q, err := http.NewRequestWithContext(ctx, http.MethodGet, w.Tep, nil)
	if err != nil {
		return "", err
	}
	dut := errors.New("tải bản mới chưa xong vì mạng bị ngắt, hãy thử lại")
	t, err := khach.Do(q)
	if err != nil {
		return "", dut
	}
	defer t.Body.Close()
	if t.StatusCode != http.StatusOK {
		return "", fmt.Errorf("chưa tải được bản mới, nơi phát hành trả lời mã %d", t.StatusCode)
	}
	f, err := os.Create(tep + ".tam")
	if err != nil {
		return "", err
	}
	defer os.Remove(tep + ".tam")
	var n int64
	phan := -1
	dem := make([]byte, 256<<10)
	for {
		k, loi := t.Body.Read(dem)
		if k > 0 {
			hen.Reset(choDoi)
			if n += int64(k); n > w.Co {
				f.Close()
				return "", errors.New("bộ cài tải về không đúng bản đã phát hành")
			}
			if _, err := f.Write(dem[:k]); err != nil {
				f.Close()
				return "", errors.New("không ghi được bộ cài xuống máy, hãy kiểm tra dung lượng ổ đĩa")
			}
			if p := int(n * 100 / w.Co); p != phan {
				phan = p
				bao(p)
			}
		}
		if loi == io.EOF {
			break
		}
		if loi != nil {
			f.Close()
			return "", dut
		}
	}
	if err := f.Close(); err != nil {
		return "", err
	}
	if !dungTep(tep+".tam", w) {
		return "", errors.New("bộ cài tải về không đúng bản đã phát hành")
	}
	return tep, os.Rename(tep+".tam", tep)
}

// daTai trả về bộ cài đã tải, kiểm lại ngay trước khi chạy.
func (c *CapNhat) daTai() (string, error) {
	c.khoa.Lock()
	defer c.khoa.Unlock()
	if t := c.tepCai(c.win); c.win.Ban != "" && dungTep(t, c.win) {
		return t, nil
	}
	return "", errors.New("chưa tải xong bản mới")
}
