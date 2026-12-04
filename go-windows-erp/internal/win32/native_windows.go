//go:build windows

package win32

import (
	"fmt"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	shell32  = windows.NewLazySystemDLL("shell32.dll")
	comdlg32 = windows.NewLazySystemDLL("comdlg32.dll")
	dwmapi   = windows.NewLazySystemDLL("dwmapi.dll")
	winspool = windows.NewLazySystemDLL("winspool.drv")

	procCreateMenu             = user32.NewProc("CreateMenu")
	procCreatePopupMenu        = user32.NewProc("CreatePopupMenu")
	procAppendMenuW            = user32.NewProc("AppendMenuW")
	procSetMenu                = user32.NewProc("SetMenu")
	procDrawMenuBar            = user32.NewProc("DrawMenuBar")
	procShowWindow             = user32.NewProc("ShowWindow")
	procSetForegroundWindow    = user32.NewProc("SetForegroundWindow")
	procRegisterHotKey         = user32.NewProc("RegisterHotKey")
	procShellNotifyIconW       = shell32.NewProc("Shell_NotifyIconW")
	procGetSaveFileNameW       = comdlg32.NewProc("GetSaveFileNameW")
	procGetOpenFileNameW       = comdlg32.NewProc("GetOpenFileNameW")
	procDwmSetWindowAttribute  = dwmapi.NewProc("DwmSetWindowAttribute")
	procOpenPrinterW           = winspool.NewProc("OpenPrinterW")
	procStartDocPrinterW       = winspool.NewProc("StartDocPrinterW")
	procWritePrinter           = winspool.NewProc("WritePrinter")
	procEndDocPrinter          = winspool.NewProc("EndDocPrinter")
	procClosePrinter           = winspool.NewProc("ClosePrinter")
)

const (
	// Constantes de Menú Nativo Win32
	MF_STRING    = 0x00000000
	MF_POPUP     = 0x00000010
	MF_SEPARATOR = 0x00000800

	// Identificadores de Comandos de la Barra de Menús
	IDM_FILE_NEW_ORDER   = 1001
	IDM_FILE_IMPORT_ZIP  = 1002
	IDM_FILE_EXPORT_XLSX = 1003
	IDM_FILE_PRINT_ZPL   = 1004
	IDM_FILE_BACKUP_DB   = 1005
	IDM_FILE_EXIT        = 1006
	IDM_VIEW_PRODUCTION  = 2001
	IDM_VIEW_INVENTORY   = 2002
	IDM_VIEW_PLC_SCADA   = 2003
	IDM_VIEW_QUALITY     = 2004
	IDM_VIEW_GO_SOURCE   = 2005
	IDM_WIN_TOGGLE_THEME = 3001
	IDM_WIN_MIN_TO_TRAY  = 3002

	// Constantes DWM de Windows 11 para Mica y Modo Oscuro
	DWMWA_USE_IMMERSIVE_DARK_MODE = 20
	DWMWA_SYSTEMBACKDROP_TYPE     = 38
	DWMSBT_MAINWINDOW             = 2 // Efecto Mica de Windows 11

	// Constantes System Tray (Shell_NotifyIconW)
	NIM_ADD     = 0x00000000
	NIM_MODIFY  = 0x00000001
	NIM_DELETE  = 0x00000002
	NIF_MESSAGE = 0x00000001
	NIF_ICON    = 0x00000002
	NIF_TIP     = 0x00000004
	NIF_INFO    = 0x00000010
	WM_TRAYICON = 0x8000 + 101

	SW_HIDE    = 0
	SW_RESTORE = 9
)

// NOTIFYICONDATAW estructura oficial Win32 para icono en Bandeja del Sistema y notificaciones globo/toast.
type NOTIFYICONDATAW struct {
	CbSize           uint32
	HWnd             uintptr
	UID              uint32
	UFlags           uint32
	UCallbackMessage uint32
	HIcon            uintptr
	SzTip            [128]uint16
	DwState          uint32
	DwStateMask      uint32
	SzInfo           [256]uint16
	UVersion         uint32
	SzInfoTitle      [64]uint16
	DwInfoFlags      uint32
}

// OPENFILENAMEW estructura para diálogos nativos Abrir / Guardar de Windows.
type OPENFILENAMEW struct {
	LStructSize       uint32
	HwndOwner         uintptr
	HInstance         uintptr
	LpstrFilter       *uint16
	LpstrCustomFilter *uint16
	NMaxCustFilter    uint32
	NFilterIndex      uint32
	LpstrFile         *uint16
	NMaxFile          uint32
	LpstrFileTitle    *uint16
	NMaxFileTitle     uint32
	LpstrInitialDir   *uint16
	LpstrTitle        *uint16
	Flags             uint32
	NFileOffset       uint16
	NFileExtension    uint16
	LpstrDefExt       *uint16
	LCustData         uintptr
	LpfnHook          uintptr
	LpTemplateName    *uint16
	PvReserved        uintptr
	DwReserved        uint32
	FlagsEx           uint32
}

// IsWindows11DarkModeActive consulta el Registro de Windows para sincronizar automáticamente el modo oscuro/claro.
func IsWindows11DarkModeActive() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`, registry.QUERY_VALUE)
	if err != nil {
		return true // Por defecto tema oscuro industrial en planta
	}
	defer k.Close()

	val, _, err := k.GetIntegerValue("AppsUseLightTheme")
	if err != nil {
		return true
	}
	return val == 0
}

// ApplyWindows11MicaAndTheme configura el título nativo en modo oscuro/claro y activa la superficie Mica de Windows 11.
func ApplyWindows11MicaAndTheme(hwnd uintptr, dark bool) {
	if hwnd == 0 {
		return
	}
	var darkMode int32
	if dark {
		darkMode = 1
	}
	procDwmSetWindowAttribute.Call(
		hwnd,
		uintptr(DWMWA_USE_IMMERSIVE_DARK_MODE),
		uintptr(unsafe.Pointer(&darkMode)),
		unsafe.Sizeof(darkMode),
	)

	var backdropType int32 = DWMSBT_MAINWINDOW
	procDwmSetWindowAttribute.Call(
		hwnd,
		uintptr(DWMWA_SYSTEMBACKDROP_TYPE),
		uintptr(unsafe.Pointer(&backdropType)),
		unsafe.Sizeof(backdropType),
	)
}

// AttachNativeMenuBar construye y acopla la barra de menús nativa de Windows a la ventana de Gio UI.
func AttachNativeMenuBar(hwnd uintptr) error {
	if hwnd == 0 {
		return fmt.Errorf("HWND inválido")
	}

	hMenuBar, _, _ := procCreateMenu.Call()
	hFileMenu, _, _ := procCreatePopupMenu.Call()
	hModulesMenu, _, _ := procCreatePopupMenu.Call()
	hWindowMenu, _, _ := procCreatePopupMenu.Call()

	// Menú Archivo
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_NEW_ORDER, "&Nueva Orden de Producción\tCtrl+N")
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_IMPORT_ZIP, "&Importar Estructura .ZIP Existente...\tCtrl+I")
	procAppendMenuW.Call(hFileMenu, MF_SEPARATOR, 0, 0)
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_EXPORT_XLSX, "&Exportar Vista a Excel / CSV...\tCtrl+E")
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_PRINT_ZPL, "I&mprimir Orden / Etiqueta ZPL...\tCtrl+P")
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_BACKUP_DB, "&Respaldar Base de Datos SQLite...\tCtrl+B")
	procAppendMenuW.Call(hFileMenu, MF_SEPARATOR, 0, 0)
	appendMenuStr(hFileMenu, MF_STRING, IDM_FILE_EXIT, "&Salir\tAlt+F4")

	// Menú Módulos de Fábrica
	appendMenuStr(hModulesMenu, MF_STRING, IDM_VIEW_PRODUCTION, "&1. Órdenes de Producción (MES)\tF1")
	appendMenuStr(hModulesMenu, MF_STRING, IDM_VIEW_INVENTORY, "&2. Inventario Industrial & BOM\tF2")
	appendMenuStr(hModulesMenu, MF_STRING, IDM_VIEW_PLC_SCADA, "&3. Telemetría Planta / PLC Modbus\tF3")
	appendMenuStr(hModulesMenu, MF_STRING, IDM_VIEW_QUALITY, "&4. Control de Calidad & Lotes\tF4")
	appendMenuStr(hModulesMenu, MF_STRING, IDM_VIEW_GO_SOURCE, "&5. Estudio Código Fuente Go\tF12")

	// Menú Ventana y Sistema
	appendMenuStr(hWindowMenu, MF_STRING, IDM_WIN_TOGGLE_THEME, "Alternar Tema &Oscuro/Claro (Fluent Mica)\tCtrl+D")
	appendMenuStr(hWindowMenu, MF_STRING, IDM_WIN_MIN_TO_TRAY, "&Minimizar a Bandeja del Sistema (2º Plano)\tCtrl+M")

	// Acoplar submenús a la barra principal
	appendMenuStr(hMenuBar, MF_POPUP, hFileMenu, "&Archivo")
	appendMenuStr(hMenuBar, MF_POPUP, hModulesMenu, "&Módulos de Fábrica")
	appendMenuStr(hMenuBar, MF_POPUP, hWindowMenu, "&Ventana")

	procSetMenu.Call(hwnd, hMenuBar)
	procDrawMenuBar.Call(hwnd)
	return nil
}

func appendMenuStr(hMenu uintptr, flags uintptr, id uintptr, label string) {
	ptr, _ := syscall.UTF16PtrFromString(label)
	procAppendMenuW.Call(hMenu, flags, id, uintptr(unsafe.Pointer(ptr)))
}

// InitSystemTray registra el icono de ForjaERP en la Bandeja del Sistema (System Tray) de Windows 11.
func InitSystemTray(hwnd uintptr, tooltip string) {
	var nid NOTIFYICONDATAW
	nid.CbSize = uint32(unsafe.Sizeof(nid))
	nid.HWnd = hwnd
	nid.UID = 1
	nid.UFlags = NIF_MESSAGE | NIF_TIP
	nid.UCallbackMessage = WM_TRAYICON

	tipUTF16, _ := syscall.UTF16FromString(tooltip)
	copy(nid.SzTip[:], tipUTF16)

	procShellNotifyIconW.Call(NIM_ADD, uintptr(unsafe.Pointer(&nid)))
}

// ShowTrayNotification despliega una notificación nativa de Windows desde la bandeja del sistema (ej. alarma de parada PLC).
func ShowTrayNotification(hwnd uintptr, title string, message string) {
	var nid NOTIFYICONDATAW
	nid.CbSize = uint32(unsafe.Sizeof(nid))
	nid.HWnd = hwnd
	nid.UID = 1
	nid.UFlags = NIF_INFO
	nid.DwInfoFlags = 0x00000002 // NIIF_WARNING

	titleUTF16, _ := syscall.UTF16FromString(title)
	msgUTF16, _ := syscall.UTF16FromString(message)
	copy(nid.SzInfoTitle[:], titleUTF16)
	copy(nid.SzInfo[:], msgUTF16)

	procShellNotifyIconW.Call(NIM_MODIFY, uintptr(unsafe.Pointer(&nid)))
}

// MinimizeToSystemTray oculta la ventana de la barra de tareas y mantiene el proceso Go recolectando datos PLC en segundo plano.
func MinimizeToSystemTray(hwnd uintptr) {
	procShowWindow.Call(hwnd, SW_HIDE)
}

// RestoreFromSystemTray restaura la ventana principal y le otorga foco en el escritorio Windows.
func RestoreFromSystemTray(hwnd uintptr) {
	procShowWindow.Call(hwnd, SW_RESTORE)
	procSetForegroundWindow.Call(hwnd)
}

// ShowSaveFileDialog abre el diálogo nativo Guardar Como de Windows (comdlg32.dll).
func ShowSaveFileDialog(hwnd uintptr, title string, defaultExt string) (string, bool) {
	buf := make([]uint16, 260)
	titlePtr, _ := syscall.UTF16PtrFromString(title)
	defExtPtr, _ := syscall.UTF16PtrFromString(defaultExt)
	filter := "Archivos soportados\x00*.xlsx;*.csv;*.pdf;*.sqlite;*.zpl\x00Todos los archivos (*.*)\x00*.*\x00\x00"
	filterUTF16 := syscall.StringToUTF16(filter)

	var ofn OPENFILENAMEW
	ofn.LStructSize = uint32(unsafe.Sizeof(ofn))
	ofn.HwndOwner = hwnd
	ofn.LpstrFilter = &filterUTF16[0]
	ofn.LpstrFile = &buf[0]
	ofn.NMaxFile = uint32(len(buf))
	ofn.LpstrTitle = titlePtr
	ofn.LpstrDefExt = defExtPtr
	ofn.Flags = 0x00000002 | 0x00000800 // OFN_OVERWRITEPROMPT | OFN_PATHMUSTEXIST

	ret, _, _ := procGetSaveFileNameW.Call(uintptr(unsafe.Pointer(&ofn)))
	if ret == 0 {
		return "", false
	}
	return syscall.UTF16ToString(buf), true
}

// SendRawZPLToWindowsPrinter envía comandos ZPL II directamente a la cola de impresión nativa de Windows (winspool.drv).
func SendRawZPLToWindowsPrinter(printerName string, zplPayload []byte) error {
	pName, _ := syscall.UTF16PtrFromString(printerName)
	var hPrinter uintptr
	ret, _, err := procOpenPrinterW.Call(uintptr(unsafe.Pointer(pName)), uintptr(unsafe.Pointer(&hPrinter)), 0)
	if ret == 0 {
		return fmt.Errorf("no se pudo abrir la impresora %s: %v", printerName, err)
	}
	defer procClosePrinter.Call(hPrinter)

	var written uint32
	procWritePrinter.Call(hPrinter, uintptr(unsafe.Pointer(&zplPayload[0])), uintptr(len(zplPayload)), uintptr(unsafe.Pointer(&written)))
	return nil
}
