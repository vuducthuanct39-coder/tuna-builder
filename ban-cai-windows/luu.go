package main

import (
	"encoding/json"
	"os"
	"sync"
)

// Luu giữ thêm một bản dữ liệu của trang (localStorage) trong tệp riêng. WebView2 gom lại một lúc
// mới ghi localStorage xuống đĩa, nên vẽ xong đóng phần mềm ngay thì mất phần vừa làm.
type Luu struct {
	khoa sync.Mutex
	tep  string
	muc  map[string]*string // nil là mục đã xóa
}

func moLuu(tep string) *Luu {
	l := &Luu{tep: tep, muc: map[string]*string{}}
	if b, err := os.ReadFile(tep); err == nil {
		var m map[string]*string
		if json.Unmarshal(b, &m) == nil && m != nil {
			l.muc = m
		}
	}
	return l
}

// Ghi nhận các mục vừa đổi và ghi xuống đĩa. Ghi ra tệp tạm rồi đổi tên, mất điện giữa chừng vẫn còn bản cũ.
func (l *Luu) Ghi(doi map[string]*string) error {
	l.khoa.Lock()
	defer l.khoa.Unlock()
	for k, v := range doi {
		l.muc[k] = v
	}
	b, err := json.Marshal(l.muc)
	if err != nil {
		return err
	}
	f, err := os.Create(l.tep + ".tam")
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	if err == nil {
		err = f.Sync()
	}
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	return os.Rename(l.tep+".tam", l.tep)
}

// MaJS là đoạn mã chép dữ liệu đã giữ vào trang trước khi phần mềm chạy.
func (l *Luu) MaJS() []byte {
	l.khoa.Lock()
	defer l.khoa.Unlock()
	b, _ := json.Marshal(l.muc)
	return append(append([]byte("window.__daLuu="), b...), ';')
}
