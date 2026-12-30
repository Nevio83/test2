; Setup für Maios Werkstatt. Braucht keine Administratorrechte, alles liegt im Ordner des Nutzers.
; Aufruf über werkzeug/bauen.mjs, das ORDNER, ZIEL, FASSUNG, GROESSE und SYMBOL mitgibt.

Target amd64-unicode
ManifestDPIAware true
ManifestSupportedOS all
; Mit lzma wäre die Datei ein Drittel kleiner, das Einrichten dauerte aber dreimal so lange.
SetCompressor zlib

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "WinVer.nsh"

!define NAME "Maios Werkstatt"
!define EXE "${NAME}.exe"
!define EINTRAG "Software\Microsoft\Windows\CurrentVersion\Uninstall\MaiosWerkstatt"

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
!define MUI_PAGE_HEADER_TEXT "Maios Werkstatt wird eingerichtet"
!define MUI_PAGE_HEADER_SUBTEXT "Das dauert einen Moment. Danach öffnet sich die App von selbst."
!insertmacro MUI_PAGE_INSTFILES

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

; Eine laufende App hält ihre Dateien fest, dann bliebe eine halbe Fassung zurück.
; Für VS Code läuft sie auch ohne Fenster, deshalb schließt das Setup sie selbst.
; Arbeitet sie gerade an einem Auftrag, bleibt sie offen und zeigt ihr Fenster.
!macro BeendeApp
  ${Do}
    ${IfNot} ${FileExists} "$INSTDIR\${EXE}"
      ${ExitDo}
    ${EndIf}
    nsExec::Exec /TIMEOUT=20000 '"$INSTDIR\${EXE}" --beenden'
    Pop $1
    StrCpy $2 0
    ${Do}
      ClearErrors
      FileOpen $0 "$INSTDIR\${EXE}" a
      ${IfNot} ${Errors}
        FileClose $0
        ${ExitDo}
      ${EndIf}
      Sleep 250
      IntOp $2 $2 + 1
    ${LoopUntil} $2 >= 40
    ${If} $2 < 40
      ${ExitDo}
    ${EndIf}
    MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "Die Werkstatt arbeitet noch. Schließ das Programm und klick dann auf „Wiederholen“." /SD IDCANCEL IDRETRY +2
    Abort
  ${Loop}
!macroend

Function .onInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "Maios Werkstatt braucht Windows 10 oder 11." /SD IDOK
    Abort
  ${EndIf}
  !insertmacro BeendeApp
FunctionEnd

Function .onInstSuccess
  ${IfNot} ${Silent}
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function un.onInit
  !insertmacro BeendeApp
FunctionEnd

Section "Programm"
  ; Reste einer älteren Fassung weg, damit nichts gemischt wird
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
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
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${EINTRAG}"
  ; Ohne diese Datei weiß die Erweiterung in VS Code, dass es die App nicht mehr gibt
  Delete "$APPDATA\${NAME}\verbindung.json"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Sollen auch deine Aufträge, die Schlüssel und die geladenen Modelle weg?$\r$\n$\r$\nDein Projektordner bleibt auf jeden Fall, wie er ist." /SD IDNO IDNO fertig
    RMDir /r "$APPDATA\${NAME}"
  fertig:
SectionEnd
