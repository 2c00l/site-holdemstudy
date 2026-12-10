; Bot lab desktop keys (AutoHotkey v2)
;
; The problem: your poker client has the keyboard while you act at the
; table, so every question to the Bot lab starts with a click on the browser.
;
; This script forwards the lab's keys from the poker client's window to the
; browser tab that has the Bot lab open: press f, x, c, a size, cards or
; Enter while the client is in front, and the browser comes forward with the
; key already in the lab's box. The next keys go there directly; a click on
; the table gives the client the keyboard again.
;
; Set-up, once:
;   1. Install AutoHotkey v2 (free): https://www.autohotkey.com
;   2. Double-click this file. A green H sits in the tray while it runs.
;   3. Open the Bot lab in Chrome, Edge, Firefox or Brave (the tab's title
;      starts with "Bot lab" while it is open).
;   4. Click your poker client, then press Ctrl+Alt+P once: that window is
;      now "the poker client" (remembered in botlab-keys.ini next to this
;      file). Ctrl+Alt+P again in another window changes it.
;
; Keys:
;   ScrollLock     pause / resume the forwarding (to type in the client's
;                  chat or bet box). Paused shows in the tray tip.
;   Ctrl+Alt+P     this window is the poker client
;   Ctrl+Alt+T     keep the lab's browser window on top of the client, or not
;   Ctrl+Alt+Q     quit
;
; Only plain keys are forwarded (letters, digits, . / Enter Backspace Escape
; and the numpad); anything with Ctrl, Alt or Win goes to the client as usual.
; Nothing is read from the client: the script sees only the window's exe
; name and which key you pressed.

#Requires AutoHotkey v2.0
#SingleInstance Force
SetTitleMatchMode 1          ; the lab tab's title starts with "Bot lab"
SendMode "Event"
SetKeyDelay 10, 10
Persistent
A_IconTip := "Bot lab keys"

global ini := A_ScriptDir "\botlab-keys.ini"
global clientExe := IniRead(ini, "client", "exe", "")
global paused := false
global browsers := "chrome.exe msedge.exe firefox.exe brave.exe chromium.exe vivaldi.exe opera.exe"

Tip(s, ms := 1800) {
    ToolTip s
    SetTimer () => ToolTip(), -ms
}

; the browser window whose title starts with "Bot lab", if there is one
LabWindow() {
    for hwnd in WinGetList("Bot lab") {
        try {
            if InStr(browsers, WinGetProcessName(hwnd))
                return hwnd
        }
    }
    return 0
}

ClientActive() {
    global clientExe, paused
    if paused or clientExe = ""
        return false
    try return WinActive("ahk_exe " clientExe) != 0
    return false
}

; bring the lab forward and give it the key that was pressed in the client
Forward(key) {
    lab := LabWindow()
    if !lab {
        Tip "Bot lab keys: no browser tab with the Bot lab open"
        return
    }
    WinActivate lab
    if !WinWaitActive(lab, , 1) {
        Tip "Bot lab keys: could not bring the browser forward"
        return
    }
    Sleep 40
    Send "{" key "}"
}

SetClient(*) {
    global clientExe
    try exe := WinGetProcessName("A")
    catch {
        Tip "Bot lab keys: no window in front"
        return
    }
    if InStr(browsers, exe) {
        Tip "Bot lab keys: that is the browser. Press Ctrl+Alt+P with your poker client in front."
        return
    }
    clientExe := exe
    IniWrite exe, ini, "client", "exe"
    Tip "Bot lab keys: forwarding from " exe " to the Bot lab tab", 2500
}

TogglePause(*) {
    global paused
    paused := !paused
    A_IconTip := paused ? "Bot lab keys: paused (ScrollLock resumes)" : "Bot lab keys"
    Tip paused ? "Bot lab keys: paused" : "Bot lab keys: on"
}

ToggleOnTop(*) {
    lab := LabWindow()
    if !lab {
        Tip "Bot lab keys: no browser tab with the Bot lab open"
        return
    }
    on := (WinGetExStyle(lab) & 0x8) = 0
    WinSetAlwaysOnTop on, lab
    Tip on ? "Bot lab keys: the lab stays on top" : "Bot lab keys: the lab no longer stays on top"
}

^!p::SetClient()
^!t::ToggleOnTop()
^!q::ExitApp()
ScrollLock::TogglePause()

; the lab's keys, forwarded only while the poker client is the active window
; (hotkeys made by the Hotkey function take their condition from HotIf)
HotIf (*) => ClientActive()
keys := "abcdefghijklmnopqrstuvwxyz0123456789"
Loop Parse keys
    Hotkey "$" A_LoopField, (k) => Forward(SubStr(k, 2))
Hotkey "$.", (*) => Forward(".")
Hotkey "$/", (*) => Forward("/")
Hotkey "$Enter", (*) => Forward("Enter")
Hotkey "$Backspace", (*) => Forward("Backspace")
Hotkey "$Escape", (*) => Forward("Escape")
Hotkey "$NumpadEnter", (*) => Forward("Enter")
Hotkey "$NumpadDot", (*) => Forward(".")
Hotkey "$NumpadDiv", (*) => Forward("/")
Loop 10
    Hotkey "$Numpad" (A_Index - 1), (k) => Forward(SubStr(k, 8))
HotIf

if clientExe = ""
    Tip "Bot lab keys is running. Click your poker client, then press Ctrl+Alt+P.", 5000
else
    Tip "Bot lab keys: forwarding from " clientExe " to the Bot lab tab", 2500
