package main

import (
	"os"

	"golang.org/x/sys/windows"
)

func baoLoi(err error) {
	n, _ := windows.UTF16PtrFromString("Không mở được phần mềm: " + err.Error())
	t, _ := windows.UTF16PtrFromString(ten)
	windows.MessageBox(0, n, t, windows.MB_OK|windows.MB_ICONERROR)
	os.Exit(1)
}

var keybdEvent = windows.NewLazySystemDLL("user32.dll").NewProc("keybd_event")

func bamWinH() {
	const (
		phimWin = 0x5B
		phimH   = 0x48
		nha     = 2 // KEYEVENTF_KEYUP
	)
	keybdEvent.Call(phimWin, 0, 0, 0)
	keybdEvent.Call(phimH, 0, 0, 0)
	keybdEvent.Call(phimH, 0, nha, 0)
	keybdEvent.Call(phimWin, 0, nha, 0)
}
