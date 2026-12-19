; Zahi School LAN — Windows installer (built with makensis, no electron-builder needed)
Unicode true
!include "MUI2.nsh"
!ifndef VERSION
  !define VERSION "1.2.0"
!endif
!define APP "Zahi School LAN"
!define EXE "Zahi School LAN.exe"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ZahiSchoolLAN"
Name "${APP} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$PROGRAMFILES64\${APP}"
InstallDirRegKey HKLM "Software\ZahiSchoolLAN" "InstallDir"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
!define MUI_ICON "${SRC}\icon.ico"
!define MUI_UNICON "${SRC}\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Open Zahi School LAN now"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "CompanyName" "Zahi Apps"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "${APP} installer"

Section "Install"
  ; close a running copy so its files can be replaced (data and license are kept elsewhere)
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 1500
  SetOutPath "$INSTDIR"
  File /r "${SRC}\win-unpacked\*.*"
  File "${SRC}\icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico"
  CreateDirectory "$SMPROGRAMS\${APP}"
  CreateShortcut "$SMPROGRAMS\${APP}\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico"
  ; phones on the school WiFi reach this computer on port 8787
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Zahi School LAN"'
  nsExec::Exec 'netsh advfirewall firewall add rule name="Zahi School LAN" dir=in action=allow protocol=TCP localport=8787 profile=any'
  nsExec::Exec 'netsh advfirewall firewall add rule name="Zahi School LAN" dir=in action=allow program="$INSTDIR\${EXE}" profile=any'
  ; double-click an update file (.zsu) to install it
  WriteRegStr HKCR ".zsu" "" "ZahiSchoolLAN.Update"
  WriteRegStr HKCR "ZahiSchoolLAN.Update" "" "Zahi School Update"
  WriteRegStr HKCR "ZahiSchoolLAN.Update\DefaultIcon" "" "$INSTDIR\icon.ico"
  WriteRegStr HKCR "ZahiSchoolLAN.Update\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\ZahiSchoolLAN" "InstallDir" "$INSTDIR"
  WriteRegStr HKLM "${UNKEY}" "DisplayName" "${APP}"
  WriteRegStr HKLM "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNKEY}" "Publisher" "Zahi Apps"
  WriteRegStr HKLM "${UNKEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKLM "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKLM "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 1000
  Delete "$DESKTOP\${APP}.lnk"
  RMDir /r "$SMPROGRAMS\${APP}"
  RMDir /r "$INSTDIR"
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Zahi School LAN"'
  DeleteRegKey HKCR ".zsu"
  DeleteRegKey HKCR "ZahiSchoolLAN.Update"
  DeleteRegKey HKLM "Software\ZahiSchoolLAN"
  DeleteRegKey HKLM "${UNKEY}"
  ; the school's data and license (AppData) are NOT removed
SectionEnd
