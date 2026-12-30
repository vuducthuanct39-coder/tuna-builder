package main

import (
	"context"
	"crypto/ed25519"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestMoiHon(t *testing.T) {
	for _, x := range []struct {
		a, b string
		muon bool
	}{{"2026.12.30.1", "2026.12.28.7", true}, {"2026.12.30.10", "2026.12.30.9", true}, {"2027.1.2.0", "2026.12.30.1", true},
		{"2026.12.30.1", "2026.12.30.1", false}, {"2026.12.28.7", "2026.12.30.1", false}, {"hỏng", "2026.12.30.1", false}, {"", "", false}} {
		if moiHon(x.a, x.b) != x.muon {
			t.Error(x)
		}
	}
}

func TestCapNhat(t *testing.T) {
	cong, kin, _ := ed25519.GenerateKey(nil)
	khoaKy, ban = base64.StdEncoding.EncodeToString(cong), "2026.12.30.1"
	exe := []byte("bộ cài giả")
	tra := exe
	h := sha256.Sum256(exe)
	var win BanWin
	may := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/a.exe" {
			w.Write(tra)
			return
		}
		json.NewEncoder(w).Encode(map[string]any{"ngay": "2026-12-31", "ghiChu": []string{"x"}, "win": win})
	}))
	defer may.Close()
	dat := func(b string) {
		win = BanWin{Ban: b, Tep: may.URL + "/a.exe", Co: int64(len(exe)), Sha256: hex.EncodeToString(h[:])}
		win.Ky = base64.StdEncoding.EncodeToString(ed25519.Sign(kin, win.chuKy()))
	}
	c := &CapNhat{thuMuc: filepath.Join(t.TempDir(), "cap-nhat")}
	ctx := context.Background()

	dat("2026.12.30.1")
	if r, err := c.kiemTra(ctx, may.URL); err != nil || r.Moi {
		t.Fatal("cùng bản mà báo mới", r, err)
	}
	if _, err := c.tai(ctx, func(int) {}); err == nil {
		t.Fatal("tải khi chưa có bản mới")
	}
	dat("2026.12.31.1")
	for _, sua := range []func(){func() { win.Sha256 = "00" }, func() { win.Ban = "2027.1.1.1" }, func() { win.Tep += "?x" }, func() { win.Co++ }, func() { win.Ky = "" }} {
		dat("2026.12.31.1")
		sua()
		if _, err := c.kiemTra(ctx, may.URL); err == nil {
			t.Fatal("nhận bản có chữ ký sai", win)
		}
	}
	dat("2026.12.31.1")
	r, err := c.kiemTra(ctx, may.URL)
	if err != nil || !r.Moi || r.Dang != ban {
		t.Fatal(r, err)
	}
	for _, xau := range []string{"bộ cài giẢ", "bộ", "bộ cài giả dài hơn"} {
		tra = []byte(xau)
		if _, err := c.tai(ctx, func(int) {}); err == nil {
			t.Fatal("nhận bộ cài sai", xau)
		}
		if _, err := c.daTai(); err == nil {
			t.Fatal("cho chạy bộ cài sai")
		}
	}
	tra = exe
	cuoi := 0
	tep, err := c.tai(ctx, func(p int) { cuoi = p })
	if err != nil || cuoi != 100 {
		t.Fatal(err, cuoi)
	}
	if x, err := c.daTai(); err != nil || x != tep {
		t.Fatal(x, err)
	}
	os.WriteFile(tep, []byte("bị thay"), 0o600)
	if _, err := c.daTai(); err == nil {
		t.Fatal("bộ cài bị thay sau khi tải mà vẫn cho chạy")
	}
	for _, u := range []string{"http://example.com/a.json", "file:///a", "", "ftp://127.0.0.1/a"} {
		if _, err := c.kiemTra(ctx, u); err == nil {
			t.Fatal("nhận địa chỉ", u)
		}
	}
}
