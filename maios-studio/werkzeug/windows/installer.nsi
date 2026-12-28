; Installer für Maios Studio. Braucht keine Administratorrechte, alles liegt im Ordner des Nutzers.
; Aufruf über werkzeug/bauen.mjs, das ORDNER, ZIEL, FASSUNG, GROESSE und SYMBOL mitgibt.

Target amd64-unicode
ManifestDPIAware true
ManifestSupportedOS all
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "WinVer.nsh"

!define NAME "Maios Studio"
!define EXE "${NAME}.exe"
!define EINTRAG "Software\Microsoft\Windows\CurrentVersion\Uninstall\MaiosStudio"

Name "${NAME}"
OutFile "${ZIEL}"
InstallDir "$LOCALAPPDATA\Programs\${NAME}"
RequestExecutionLevel user
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText "${NAME} ${FASSUNG}"

VIProductVersion "${FASSUNG}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME} einrichten"
VIAddVersionKey "CompanyName" "Maios"
VIAddVersionKey "LegalCopyright" "Maios"
VIAddVersionKey "FileVersion" "${FASSUNG}"
VIAddVersionKey "ProductVersion" "${FASSUNG}"

!define MUI_ICON "${SYMBOL}"
!define MUI_UNICON "${SYMBOL}"

; Ein Doppelklick genügt: Die Einrichtung läuft sofort los und öffnet danach die App
AutoCloseWindow true
!define MUI_PAGE_HEADER_TEXT "Maios Studio wird eingerichtet"
!define MUI_PAGE_HEADER_SUBTEXT "Das dauert etwa eine Minute. Danach öffnet sich die App von selbst."
!insertmacro MUI_PAGE_INSTFILES

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

; Eine laufende App hält ihre Dateien fest, dann bliebe eine halbe Fassung zurück
!macro WarteBisZu
  ${Do}
    ${IfNot} ${FileExists} "$INSTDIR\${EXE}"
      ${ExitDo}
    ${EndIf}
    ClearErrors
    FileOpen $0 "$INSTDIR\${EXE}" a
    ${IfNot} ${Errors}
      FileClose $0
      ${ExitDo}
    ${EndIf}
    MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "Maios Studio läuft noch. Bitte schließ das Programm und klick dann auf „Wiederholen“." /SD IDCANCEL IDRETRY +2
    Abort
  ${Loop}
!macroend

Function .onInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "Maios Studio braucht Windows 10 oder 11." /SD IDOK
    Abort
  ${EndIf}
  !insertmacro WarteBisZu
FunctionEnd

Function .onInstSuccess
  ${IfNot} ${Silent}
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function un.onInit
  !insertmacro WarteBisZu
FunctionEnd

Section "Programm"
  ; Reste einer älteren Fassung weg, damit nichts gemischt wird
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\Lizenzen"
  SetOutPath "$INSTDIR"
  File /r "${ORDNER}/*"
  WriteUninstaller "$INSTDIR\Deinstallieren.exe"
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${EINTRAG}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${EINTRAG}" "DisplayVersion" "${FASSUNG}"
  WriteRegStr HKCU "${EINTRAG}" "Publisher" "Maios"
  WriteRegStr HKCU "${EINTRAG}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${EINTRAG}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${EINTRAG}" "UninstallString" '"$INSTDIR\Deinstallieren.exe"'
  WriteRegDWORD HKCU "${EINTRAG}" "EstimatedSize" ${GROESSE}
  WriteRegDWORD HKCU "${EINTRAG}" "NoModify" 1
  WriteRegDWORD HKCU "${EINTRAG}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${NAME}.lnk"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\Lizenzen"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${EINTRAG}"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Sollen auch deine Einstellungen und die Liste deiner Videos weg?$\r$\n$\r$\nDie Videos selbst bleiben auf jeden Fall." /SD IDNO IDNO fertig
    ; „Videos“ bleibt: Dorthin weicht die App aus, wenn Windows die üblichen Ordner sperrt
    FindFirst $0 $1 "$APPDATA\${NAME}\*.*"
    ${DoWhile} $1 != ""
      ${If} $1 != "."
      ${AndIf} $1 != ".."
      ${AndIf} $1 != "Videos"
        ${If} ${FileExists} "$APPDATA\${NAME}\$1\*.*"
          RMDir /r "$APPDATA\${NAME}\$1"
        ${Else}
          Delete "$APPDATA\${NAME}\$1"
        ${EndIf}
      ${EndIf}
      FindNext $0 $1
    ${Loop}
    FindClose $0
    RMDir "$APPDATA\${NAME}"
  fertig:
SectionEnd
