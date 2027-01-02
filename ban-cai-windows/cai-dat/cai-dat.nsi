; Tệp cài TUNA BUILDER ALL IN ONE, dựng bằng ../dung.sh (tệp này lưu UTF-8 có BOM).
; Cài cho riêng người dùng Windows đang mở máy, không cần quyền quản trị.
Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!include "FileFunc.nsh"

!define TEN "TUNA BUILDER ALL IN ONE"
!define KHOA_GO "Software\Microsoft\Windows\CurrentVersion\Uninstall\${TEN}"
!define LOP_CUA_SO "TunaBuilderAllInOne"

Name "${TEN}"
OutFile "${RA}"
InstallDir "$LOCALAPPDATA\Programs\${TEN}"
InstallDirRegKey HKCU "${KHOA_GO}" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ManifestDPIAware true
BrandingText "${TEN} ${BAN}"

VIProductVersion "${BAN}"
VIAddVersionKey /LANG=1066 "ProductName" "${TEN}"
VIAddVersionKey /LANG=1066 "FileDescription" "Bộ cài ${TEN}"
VIAddVersionKey /LANG=1066 "FileVersion" "${BAN}"
VIAddVersionKey /LANG=1066 "ProductVersion" "${BAN}"
VIAddVersionKey /LANG=1066 "LegalCopyright" "${TEN}"

!define MUI_ICON "tuna.ico"
!define MUI_UNICON "tuna.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\TUNA_BUILDER.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở ${TEN}"

; /CAPNHAT: phần mềm tự gọi khi cập nhật. Chỉ hiện trang chạy cài đặt, xong thì mở lại phần mềm.
Var CapNhat
!define MUI_PAGE_CUSTOMFUNCTION_PRE BoQua
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_PRE BoQua
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_PAGE_CUSTOMFUNCTION_PRE BoQua
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"

; Không ghi đè được tệp .exe đang chạy, nên chờ người dùng đóng phần mềm.
!macro CHO_DONG un
Function ${un}ChoDong
  StrCpy $1 0
  lap:
    FindWindow $0 "${LOP_CUA_SO}"
    StrCmp $0 0 xong
    ${If} $CapNhat == 1
    ${AndIf} $1 < 60 ; phần mềm đang tự đóng, chờ tối đa 30 giây
      IntOp $1 $1 + 1
      Sleep 500
      Goto lap
    ${EndIf}
    MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "${TEN} đang mở. Hãy lưu dự án, đóng phần mềm rồi bấm OK để tiếp tục." /SD IDCANCEL IDOK lap
    Abort
  xong:
FunctionEnd
!macroend
!insertmacro CHO_DONG ""
!insertmacro CHO_DONG "un."

Function BoQua
  StrCmp $CapNhat 1 0 +2
    Abort
FunctionEnd

Function .onInit
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/CAPNHAT" $1
  ${IfNot} ${Errors}
    StrCpy $CapNhat 1
    SetAutoClose true
  ${EndIf}
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "${TEN} cần Windows 10 hoặc 11, bản 64 bit." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

Section
  Call ChoDong
  SetOutPath "$INSTDIR"
  ; Chép ra tên tạm rồi mới thay, để mất điện giữa chừng vẫn còn bản cũ. Cửa sổ đóng rồi nhưng tệp còn bị giữ thêm một lúc.
  File "/oname=TUNA_BUILDER.moi" "..\ra\TUNA_BUILDER.exe"
  StrCpy $1 0
  thay:
    ClearErrors
    Delete "$INSTDIR\TUNA_BUILDER.exe"
    ${IfNot} ${Errors}
      Rename "$INSTDIR\TUNA_BUILDER.moi" "$INSTDIR\TUNA_BUILDER.exe"
    ${EndIf}
    ${If} ${Errors}
      IntOp $1 $1 + 1
      ${If} $1 < 40
        Sleep 500
        Goto thay
      ${EndIf}
      StrCpy $1 0
      MessageBox MB_RETRYCANCEL|MB_ICONSTOP "Không thay được tệp của ${TEN}. Hãy đóng phần mềm rồi bấm Retry." /SD IDCANCEL IDRETRY thay
      Delete "$INSTDIR\TUNA_BUILDER.moi"
      SetErrorLevel 2
      Abort "Chưa cài được bản mới, bản cũ vẫn dùng được."
    ${EndIf}
  WriteUninstaller "$INSTDIR\Go_cai_dat.exe"
  CreateShortcut "$DESKTOP\${TEN}.lnk" "$INSTDIR\TUNA_BUILDER.exe"
  CreateShortcut "$SMPROGRAMS\${TEN}.lnk" "$INSTDIR\TUNA_BUILDER.exe"
  WriteRegStr HKCU "${KHOA_GO}" "DisplayName" "${TEN}"
  WriteRegStr HKCU "${KHOA_GO}" "DisplayVersion" "${BAN}"
  WriteRegStr HKCU "${KHOA_GO}" "DisplayIcon" "$INSTDIR\TUNA_BUILDER.exe"
  WriteRegStr HKCU "${KHOA_GO}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KHOA_GO}" "UninstallString" '"$INSTDIR\Go_cai_dat.exe"'
  WriteRegStr HKCU "${KHOA_GO}" "QuietUninstallString" '"$INSTDIR\Go_cai_dat.exe" /S'
  WriteRegDWORD HKCU "${KHOA_GO}" "NoModify" 1
  WriteRegDWORD HKCU "${KHOA_GO}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${KHOA_GO}" "EstimatedSize" $0
  ${If} $CapNhat == 1
    Exec '"$INSTDIR\TUNA_BUILDER.exe"'
  ${EndIf}
SectionEnd

; Giữ lại dự án trong %LOCALAPPDATA%\TUNA BUILDER ALL IN ONE để cài lại vẫn còn.
Section "Uninstall"
  Call un.ChoDong
  Delete "$INSTDIR\TUNA_BUILDER.exe"
  Delete "$INSTDIR\Go_cai_dat.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\${TEN}.lnk"
  Delete "$SMPROGRAMS\${TEN}.lnk"
  DeleteRegKey HKCU "${KHOA_GO}"
SectionEnd
