package main

import (
	"encoding/binary"
	"encoding/hex"
	"errors"
	"strings"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

// MaMay trả về dấu nhận biết của máy tính: mã riêng của Windows và mã phần cứng ghi trong BIOS.
// Ghép cả hai vì mã Windows bị trùng khi nhân bản ổ đĩa, còn một số bo mạch rẻ tiền có mã BIOS giống nhau.
// Phần mềm băm giá trị này rồi mới gửi đi (ban-quyen.js).
func (k *Khung) MaMay() (string, error) {
	r, err := registry.OpenKey(registry.LOCAL_MACHINE, `SOFTWARE\Microsoft\Cryptography`, registry.QUERY_VALUE|registry.WOW64_64KEY)
	if err != nil {
		return "", err
	}
	defer r.Close()
	id, _, err := r.GetStringValue("MachineGuid")
	if err != nil {
		return "", err
	}
	if id == "" {
		return "", errors.New("máy không có MachineGuid")
	}
	return strings.ToLower(id) + "|" + maBIOS(docBIOS()), nil
}

var layBangFirmware = windows.NewLazySystemDLL("kernel32.dll").NewProc("GetSystemFirmwareTable")

func docBIOS() []byte {
	const rsmb = 0x52534D42 // 'RSMB'
	n, _, _ := layBangFirmware.Call(rsmb, 0, 0, 0)
	if n == 0 || n > 1<<20 {
		return nil
	}
	b := make([]byte, n)
	m, _, _ := layBangFirmware.Call(rsmb, 0, uintptr(unsafe.Pointer(&b[0])), n)
	if m == 0 || m > n {
		return nil
	}
	return b[:m]
}

// maBIOS lấy UUID của máy trong bảng SMBIOS (mục loại 1); chuỗi rỗng nếu nhà sản xuất không ghi.
func maBIOS(b []byte) string {
	if len(b) < 8 {
		return ""
	}
	dai := int(binary.LittleEndian.Uint32(b[4:]))
	b = b[8:]
	if dai < len(b) {
		b = b[:dai]
	}
	for len(b) >= 4 {
		loai, n := b[0], int(b[1])
		if n < 4 || n > len(b) {
			return ""
		}
		if loai == 1 && n >= 24 {
			u := hex.EncodeToString(b[8:24])
			if strings.Trim(u, "0") == "" || strings.Trim(u, "f") == "" {
				return ""
			}
			return u
		}
		// Sau phần cố định là các chuỗi, kết thúc bằng hai byte 0.
		i := n
		for i+1 < len(b) && (b[i] != 0 || b[i+1] != 0) {
			i++
		}
		if i+2 > len(b) {
			return ""
		}
		b = b[i+2:]
	}
	return ""
}
