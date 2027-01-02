// TUNA BUILDER ALL IN ONE: khung cửa sổ Windows cho phần mềm.
// Toàn bộ phần mềm (giaodien/) nằm sẵn trong tệp .exe, mở lên không cần mạng.
package main

import (
	"bytes"
	"context"
	"embed"
	"errors"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// giaodien/ do chuan-bi.mjs tạo ra từ index.html ở gốc kho mã.
//
//go:embed all:giaodien
var tep embed.FS

const ten = "TUNA BUILDER ALL IN ONE"

// Khung là phần mềm Windows gọi được từ trang, qua window.go.main.Khung.
type Khung struct {
	ctx context.Context
	luu *Luu
	cn  *CapNhat
}

// LuuDuLieu ghi ngay xuống đĩa các mục localStorage vừa đổi (cau-noi.js gọi).
func (k *Khung) LuuDuLieu(doi map[string]*string) error { return k.luu.Ghi(doi) }

// KiemTraBanMoi đọc phien-ban.json ở địa chỉ trang đưa (PBM_NGUON trong index.html) rồi so với bản đang chạy.
func (k *Khung) KiemTraBanMoi(nguon string) (*BanMoi, error) { return k.cn.kiemTra(k.ctx, nguon) }

// TaiBanMoi tải bộ cài bản mới, báo phần trăm qua sự kiện "tai-ban-moi".
func (k *Khung) TaiBanMoi() error {
	_, err := k.cn.tai(k.ctx, func(p int) { runtime.EventsEmit(k.ctx, "tai-ban-moi", p) })
	return err
}

// CaiBanMoi chạy bộ cài rồi đóng phần mềm. Bộ cài chờ phần mềm đóng hẳn, thay tệp, mở lại (cai-dat.nsi, /CAPNHAT).
func (k *Khung) CaiBanMoi() error {
	tep, err := k.cn.daTai()
	if err != nil {
		return err
	}
	if err := exec.Command(tep, "/CAPNHAT").Start(); err != nil {
		return errors.New("Windows không cho chạy bộ cài: " + err.Error())
	}
	runtime.Quit(k.ctx)
	return nil
}

// NoiThanhChu mở bảng đọc chính tả của Windows (phím Windows + H).
func (k *Khung) NoiThanhChu() { bamWinH() }

// phucVuTrang trả thẳng trang chính. Wails vốn phân tích rồi ghi lại mọi trang "text/html"
// để chèn mã của nó; với tệp 12 MB việc đó chậm và có thể làm đổi mã, nên chuan-bi.mjs đã chèn sẵn
// và kiểu nội dung được viết hoa để Wails bỏ qua (trình duyệt không phân biệt hoa, thường).
func phucVuTrang(trang []byte, luu *Luu) assetserver.Middleware {
	return func(sau http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet && (r.URL.Path == "/" || r.URL.Path == "/index.html") {
				w.Header().Set("Content-Type", "Text/HTML; charset=utf-8")
				http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(trang))
				return
			}
			if r.URL.Path == "/da-luu.js" {
				w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
				w.Header().Set("Cache-Control", "no-store")
				w.Write(luu.MaJS())
				return
			}
			sau.ServeHTTP(w, r)
		})
	}
}

func main() {
	goc, err := fs.Sub(tep, "giaodien")
	if err != nil {
		baoLoi(err)
	}
	trang, err := fs.ReadFile(goc, "index.html")
	if err != nil {
		baoLoi(err)
	}
	noi, err := os.UserCacheDir() // %LOCALAPPDATA%
	if err != nil {
		baoLoi(err)
	}
	thuMuc := filepath.Join(noi, ten)
	if err := os.MkdirAll(thuMuc, 0o700); err != nil {
		baoLoi(err)
	}
	k := &Khung{luu: moLuu(filepath.Join(thuMuc, "du-lieu.json")), cn: &CapNhat{thuMuc: filepath.Join(thuMuc, "cap-nhat")}}
	err = wails.Run(&options.App{
		Title:                    ten,
		Width:                    1366,
		Height:                   800,
		MinWidth:                 800,
		MinHeight:                560,
		WindowStartState:         options.Maximised,
		BackgroundColour:         options.NewRGB(11, 60, 107),
		AssetServer:              &assetserver.Options{Assets: goc, Middleware: phucVuTrang(trang, k.luu)},
		OnStartup:                func(ctx context.Context) { k.ctx = ctx },
		Bind:                     []interface{}{k},
		EnableDefaultContextMenu: true, // chép, dán bằng chuột phải
		// Dữ liệu lưu theo người dùng Windows: mở hai cửa sổ cùng lúc dễ ghi đè dự án của nhau.
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId: "vn.tunabuilder.allinone",
			OnSecondInstanceLaunch: func(options.SecondInstanceData) {
				if k.ctx != nil {
					runtime.WindowUnminimise(k.ctx)
					runtime.Show(k.ctx)
				}
			},
		},
		Windows: &windows.Options{
			WebviewUserDataPath:  thuMuc,
			WindowClassName:      "TunaBuilderAllInOne", // cai-dat.nsi dò tên này để biết phần mềm đang mở
			IsZoomControlEnabled: true,
			Messages: &windows.Messages{
				InstallationRequired: "Máy này chưa có Microsoft Edge WebView2, thành phần của Windows cần để chạy phần mềm.\n\nBấm OK để tải và cài (cần có mạng, chỉ làm một lần, chờ khoảng vài phút).",
				UpdateRequired:       "Microsoft Edge WebView2 trên máy đã cũ, cần cập nhật.\n\nBấm OK để tải và cài (cần có mạng, chỉ làm một lần, chờ khoảng vài phút).",
				MissingRequirements:  ten,
				Webview2NotInstalled: "Chưa cài được Microsoft Edge WebView2",
				Error:                "Lỗi",
				FailedToInstall:      "Cài Microsoft Edge WebView2 chưa thành công. Hãy kiểm tra mạng rồi mở lại phần mềm.",
				DownloadPage:         "Phần mềm cần Microsoft Edge WebView2. Bấm OK để mở trang tải. Phiên bản tối thiểu: ",
				PressOKToInstall:     "Bấm OK để cài.",
				ContactAdmin:         "Phần mềm cần Microsoft Edge WebView2. Hãy liên hệ người quản trị máy tính.",
				InvalidFixedWebview2: "Microsoft Edge WebView2 được chỉ định không hợp lệ.",
				WebView2ProcessCrash: "Cửa sổ hiển thị vừa bị lỗi. Hãy mở lại phần mềm, dự án đã lưu trên máy vẫn còn.",
			},
		},
	})
	if err != nil {
		baoLoi(err)
	}
}
