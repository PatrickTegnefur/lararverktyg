; Styr namnplockaren medan PowerPoint ligger framme.
; Kräver AutoHotkey version 2: https://www.autohotkey.com
;
; 1. Öppna namnplockaren i Edge eller Chrome och tryck på "Öppna litet fönster".
; 2. Dubbelklicka på den här filen.
; 3. Tryck på någon av tangenterna nedan.
;
; Skriptet skickar bara en knapptryckning till webbläsaren. Det läser inga namn.

#Requires AutoHotkey v2.0
#SingleInstance Force

; ---------- Inställningar ----------

; 1 = skicka tangenten i bakgrunden, PowerPoint förblir aktivt.
; 2 = hoppa till fönstret, tryck och hoppa tillbaka. Prova den om 1 inte fungerar.
METOD := 1

; Till vänster: tangenten på Tartarus, 8BitDo Micro eller tangentbordet.  ^ = Ctrl  ! = Alt  + = Shift
; Två rader över samma kommando betyder att båda tangenterna fungerar.

F13::
^!F9::Skicka("{F13}")       ; Dra ett namn

F14::
^!F10::Skicka("{F14}")      ; Eleven är borta i dag

F15::
^!F11::Skicka("{F15}")      ; Börja om omgången

^!F8::VaxlaRam()            ; Dölj eller visa webbläsarens ram runt det lilla fönstret

^!F12::Felsok()             ; Visar vilka fönster skriptet hittar

; Håll Ctrl+Alt och dra med musen för att flytta det lilla fönstret, även när ramen är dold.
#HotIf MusenArOverFonstret()
^!LButton::FlyttaMedMusen()
#HotIf

; ---------- Härifrån behöver du inte ändra något ----------

Skicka(tangent) {
    fonster := HittaFonster()
    if !fonster {
        Tips("Hittar inte namnplockaren. Öppna det lilla fönstret först.")
        return
    }
    if (METOD = 1) {
        ; Webbläsaren tar bara emot tangenter om den tror att fönstret är aktivt (WM_ACTIVATE)
        PostMessage(0x0006, 1, fonster, , "ahk_id " fonster)
        ControlSend(tangent, , "ahk_id " fonster)
    } else {
        forra := WinExist("A")
        WinActivate("ahk_id " fonster)
        if WinWaitActive("ahk_id " fonster, , 1)
            Send(tangent)
        Sleep(50)
        if forra
            WinActivate("ahk_id " forra)
    }
}

; Tangenterna går till det lilla fönstret. Finns det inte används fliken Namnplockare, om den är framme i sitt fönster.
HittaFonster() {
    if fonster := LitetFonster()
        return fonster
    for id in Webblasarfonster()
        if InStr(WinGetTitle("ahk_id " id), "Namnplockare")
            return id
    return 0
}

; Det lilla fönstret heter bara "Namnplockare". Vanliga fönster har webbläsarens namn efter, till exempel "Namnplockare - Google Chrome".
; Som reserv duger ett litet webbläsarfönster som heter något med Namnplockare eller ligger överst.
LitetFonster() {
    reserv := 0
    for id in Webblasarfonster() {
        titel := WinGetTitle("ahk_id " id)
        if (Trim(titel) = "Namnplockare")
            return id
        WinGetPos(, , &b, &h, "ahk_id " id)
        if ((LiggerOverst(id) || InStr(titel, "Namnplockare")) && b < A_ScreenWidth / 2 && h < A_ScreenHeight / 2)
            reserv := id
    }
    return reserv
}

; Klipper bort allt utom själva sidan. Ramen finns kvar men syns inte, och kommer tillbaka när man trycker igen.
; Vill du ändra storlek: visa ramen, dra i kanten och dölj den igen.
VaxlaRam() {
    static dolda := Map()
    fonster := LitetFonster()       ; klipp aldrig i ett vanligt webbläsarfönster
    if !fonster {
        Felsok()
        return
    }
    WinSetAlwaysOnTop(true, "ahk_id " fonster)  ; PowerToys kan ha tagit bort det
    if dolda.Has(fonster) {
        WinSetRegion(, "ahk_id " fonster)
        dolda.Delete(fonster)
        return
    }
    try {
        WinGetPos(&fx, &fy, , , "ahk_id " fonster)
        sida := ControlGetHwnd("Chrome_RenderWidgetHostHWND1", "ahk_id " fonster)
        WinGetPos(&x, &y, &b, &h, "ahk_id " sida)
        WinSetRegion(Max(0, x - fx) "-" Max(0, y - fy) " W" b " H" h " R20-20", "ahk_id " fonster)
        dolda[fonster] := true
    } catch as fel {
        Tips("Det gick inte att dölja ramen: " fel.Message)
    }
}

MusenArOverFonstret() {
    MouseGetPos(, , &under)
    return under && under = LitetFonster()
}

FlyttaMedMusen() {
    CoordMode("Mouse", "Screen")
    MouseGetPos(&mx, &my, &fonster)
    WinGetPos(&fx, &fy, , , "ahk_id " fonster)
    SetWinDelay(-1)
    while GetKeyState("LButton", "P") {
        MouseGetPos(&x, &y)
        WinMove(fx + x - mx, fy + y - my, , , "ahk_id " fonster)
        Sleep(10)
    }
}

Webblasarfonster() {
    lista := []
    for id in WinGetList("ahk_class Chrome_WidgetWin_1") {
        try {
            if InStr("|msedge.exe|chrome.exe|brave.exe|vivaldi.exe|opera.exe|", "|" WinGetProcessName("ahk_id " id) "|")
                lista.Push(id)
        }
    }
    return lista
}

LiggerOverst(id) => WinGetExStyle("ahk_id " id) & 0x8

; Visar inte vad andra flikar heter, så att rutan går bra att skicka vidare.
Felsok() {
    text := ""
    for id in Webblasarfonster() {
        titel := WinGetTitle("ahk_id " id)
        WinGetPos(, , &b, &h, "ahk_id " id)
        text .= WinGetProcessName("ahk_id " id) ", " b " x " h ", " (LiggerOverst(id) ? "överst, " : "") (InStr(titel, "Namnplockare") ? titel : "annan sida") "`n"
    }
    MsgBox("Det lilla fönstret: " (LitetFonster() ? "hittat" : "hittas inte. Tryck på Öppna litet fönster på sidan, i Edge eller Chrome.")
        . "`n`nWebbläsarfönster:`n" (text ? text : "inga"), "Namnplockaren")
}

Tips(text) {
    ToolTip(text)
    SetTimer(() => ToolTip(), -2500)
}
