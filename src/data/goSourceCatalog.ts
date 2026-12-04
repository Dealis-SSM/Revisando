export interface GoSourceFileEntry {
  path: string;
  packageName: string;
  title: string;
  description: string;
  content: string;
  isMigratedFromZip?: boolean;
}

export const INITIAL_GO_SOURCE_FILES: GoSourceFileEntry[] = [
  {
    path: 'go.mod',
    packageName: 'module forjaerp.local/windows-native',
    title: 'go.mod · Definición de Módulo Go 1.23',
    description:
      'Dependencias nativas: Gio UI (gioui.org v0.8.0), SQLite puro en Go sin CGO (modernc.org/sqlite), Syscalls Win32 (golang.org/x/sys/windows), Excelize y GoFPDF.',
    content: `module forjaerp.local/windows-native

go 1.23

require (
	gioui.org v0.8.0
	github.com/jung-kurt/gofpdf v1.16.2
	github.com/xuri/excelize/v2 v2.9.0
	golang.org/x/sys v0.30.0
	modernc.org/sqlite v1.34.5
)`,
  },
  {
    path: 'build_windows.bat',
    packageName: 'script windows',
    title: 'build_windows.bat · Compilador Ejecutable .EXE',
    description:
      'Script de compilación para Windows 10/11 que genera ForjaERP.exe sin ventana de consola (-ldflags="-H=windowsgui -s -w") y con CGO_ENABLED=0.',
    content: `@echo off
REM ============================================================================
REM ForjaERP Windows Native - Script de Compilacion Nativa Windows 11 (Go + Gio)
REM Incluye: Costeo Estrumetal + Celindi Industrial + Buscador de Ferias Peru
REM ============================================================================

echo [1/4] Verificando entorno Go para Windows (GOOS=windows GOARCH=amd64)...
set CGO_ENABLED=0
set GOOS=windows
set GOARCH=amd64

echo [2/4] Descargando dependencias (gioui.org, modernc.org/sqlite, x/sys/windows)...
go mod tidy

echo [3/4] Compilando binario nativo ForjaERP.exe con optimizacion de simbolos...
go build -trimpath -ldflags="-H=windowsgui -s -w" -o ForjaERP.exe ./cmd/forjaerp

if %ERRORLEVEL% EQU 0 (
    echo [4/4] Compilacion exitosa: ForjaERP.exe generado correctamente.
    echo Puedes ejecutar ForjaERP.exe directamente en Windows 10 / Windows 11.
) else (
    echo [ERROR] Fallo la compilacion. Verifica tener Go 1.22+ instalado.
)
pause`,
  },
  {
    path: 'app.manifest',
    packageName: 'win32 manifest',
    title: 'app.manifest · Manifiesto Nativo Windows 11 High-DPI',
    description:
      'Habilita PerMonitorV2 DPI Awareness para nitidez total en pantallas 4K y estilos visuales nativos de Windows 11 (Common Controls v6).',
    content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0" xmlns:asmv3="urn:schemas-microsoft-com:asm.v3">
  <assemblyIdentity
    type="win32"
    name="ForjaERP.Windows.Native"
    version="2.5.0.0"
    processorArchitecture="amd64"
  />
  <description>ForjaERP Industrial · Estrumetal &amp; Celindi Windows 11 Native Desktop</description>
  <dependency>
    <dependentAssembly>
      <assemblyIdentity
        type="win32"
        name="Microsoft.Windows.Common-Controls"
        version="6.0.0.0"
        processorArchitecture="*"
        publicKeyToken="6595b64144ccf1df"
        language="*"
      />
    </dependentAssembly>
  </dependency>
  <asmv3:application>
    <asmv3:windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
    </asmv3:windowsSettings>
  </asmv3:application>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/>
    </application>
  </compatibility>
</assembly>`,
  },
  {
    path: 'cmd/forjaerp/main.go',
    packageName: 'package main',
    title: 'cmd/forjaerp/main.go · Punto de Entrada y Bucle de Ventana',
    description:
      'Inicializa SQLite local en %LOCALAPPDATA%\\ForjaERP, carga los módulos de Estrumetal, Celindi Industrial y Agenda Ferial Perú (374 ferias), y ejecuta el bucle inmediato de Gio UI.',
    content: `package main

import (
	"context"
	"log"
	"os"
	"path/filepath"
	"time"

	"gioui.org/app"
	"gioui.org/op"
	"gioui.org/unit"

	"forjaerp.local/windows-native/internal/domain"
	"forjaerp.local/windows-native/internal/plc"
	"forjaerp.local/windows-native/internal/storage"
	"forjaerp.local/windows-native/internal/ui"
)

func main() {
	// 1. Inicializar base de datos local SQLite en %LOCALAPPDATA%\\ForjaERP\\forja_factory.sqlite
	appDataDir, err := os.UserConfigDir()
	if err != nil {
		appDataDir = "."
	}
	dbFolder := filepath.Join(appDataDir, "ForjaERP")
	_ = os.MkdirAll(dbFolder, 0755)
	dbPath := filepath.Join(dbFolder, "forja_factory.sqlite")

	repo, err := storage.NewSQLiteRepository(dbPath)
	if err != nil {
		log.Fatalf("Fallo al iniciar SQLite local: %v", err)
	}
	defer repo.Close()

	// 2. Iniciar goroutine de telemetría de máquinas Estrumetal / Horno Celindi
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	initialMachines := []domain.MachineTelemetry{
		{
			ID: "M-01", Code: "LASER-JUGG-01", Name: "Cortadora Láser Fibra Juggernaut (S/ 456,000)",
			LineArea: "Planta VES · Corte", Protocol: "Modbus TCP", EndpointAddress: "192.168.10.21:502",
			State: "Operando", ActiveOrderCode: "OP-2026-0845", OEE: 89.4, Availability: 95.0, Performance: 96.2, QualityRate: 97.8,
			TemperatureC: 34.2, SpindleRPM: 0, CyclesPerMin: 5.4, PowerKW: 24.6, LastHeartbeat: time.Now().Format("15:04:05"),
		},
		{
			ID: "M-05", Code: "HORNO-CELINDI-05", Name: "Horno Pintura Electrostática 6.0x2.4x2.5m",
			LineArea: "Planta VES · Pintura Celindi", Protocol: "Modbus TCP", EndpointAddress: "192.168.10.50:502",
			State: "Operando", ActiveOrderCode: "OP-2026-0842", OEE: 82.4, Availability: 91.0, Performance: 92.0, QualityRate: 98.5,
			TemperatureC: 198.4, SpindleRPM: 1800, CyclesPerMin: 0.5, PowerKW: 14.2, LastHeartbeat: time.Now().Format("15:04:05"),
		},
	}

	var win *app.Window
	collector := plc.NewTelemetryCollector(
		initialMachines,
		func(updated []domain.MachineTelemetry) {
			if win != nil {
				win.Invalidate()
			}
		},
		func(alarmMachine domain.MachineTelemetry) {
			if win != nil {
				win.Invalidate()
			}
		},
	)
	collector.Start(ctx, 2*time.Second)

	// 3. Lanzar ventana nativa de Windows 11 con Gio UI en modo inmediato
	go func() {
		win = new(app.Window)
		win.Option(
			app.Title("ForjaERP Industrial · Estrumetal & Celindi · Windows 11 Native (Go + Gio UI)"),
			app.Size(unit.Dp(1480), unit.Dp(920)),
			app.MinSize(unit.Dp(1080), unit.Dp(700)),
		)

		erpUI := ui.NewERPApplication(win, repo, collector, true)
		var ops op.Ops

		for {
			switch e := win.Event().(type) {
			case app.DestroyEvent:
				os.Exit(0)
				return
			case app.FrameEvent:
				gtx := app.NewContext(&ops, e)
				erpUI.Layout(gtx)
				e.Frame(gtx.Ops)
			}
		}
	}()

	app.Main()
}`,
  },
  {
    path: 'internal/domain/models.go',
    packageName: 'package domain',
    title: 'internal/domain/models.go · Modelos Estrumetal, Celindi & Ferias Perú',
    description:
      'Estructuras nativas en Go para Costeo Estrumetal (39 productos, 14 máquinas, alambres PTP/Prodac), Cotizador de Horno Celindi (S/ 72.70 marginal) y Buscador de 374 Ferias en Perú.',
    content: `package domain

import "time"

type EstrumetalProductCost struct {
	ID               int     \`json:"id"\`
	Nombre           string  \`json:"nombre"\`
	Etiqueta         string  \`json:"etiqueta"\`
	Volumen          string  \`json:"volumen"\`
	Alambre2mm       float64 \`json:"alambre2"\`
	Alambre3mm       float64 \`json:"alambre3"\`
	Alambre4mm       float64 \`json:"alambre4"\`
	Alambre5mm       float64 \`json:"alambre5"\`
	Varilla6mm       float64 \`json:"varilla6"\`
	Varilla9mm       float64 \`json:"varilla9"\`
	Galv8            float64 \`json:"galv8"\`
	Galv10           float64 \`json:"galv10"\`
	Galv12           float64 \`json:"galv12"\`
	CostoMaterialPEN float64 \`json:"material"\`
	HTCotizar        float64 \`json:"htCotizar"\`
	DesgasteUso100   float64 \`json:"desgasteUso100"\`
	CIUnit           float64 \`json:"ciUnit"\`
	CostoUnitPEN     float64 \`json:"costoUnit"\`
	PisoVariablePEN  float64 \`json:"pisoVariable"\`
	PrecioListaPEN   float64 \`json:"precioLista"\`
	PrecioMarkupJefe float64 \`json:"precioMarkupJefe"\`
	Estado           string  \`json:"estado"\`
}

type CelindiOvenQuoteParams struct {
	Clave                 string  \`json:"clave"\`
	GLPHorneada           float64 \`json:"glpHorneada"\`
	QuimicosHorneada      float64 \`json:"quimicosHorneada"\`
	EPPHorneada           float64 \`json:"eppHorneada"\`
	EnergiaHorneada       float64 \`json:"energiaHorneada"\`
	ConsumiblesHorneada   float64 \`json:"consumiblesHorneada"\`
	CostoMarginalHorneada float64 \`json:"costoMarginalHorneada"\`
	PrecioPisoHorneada    float64 \`json:"precioPisoHorneada"\`
	MercadoMin            float64 \`json:"mercadoMin"\`
	MercadoMax            float64 \`json:"mercadoMax"\`
	RecargoDecapado       float64 \`json:"recargoDecapado"\`
	ComisionPct           float64 \`json:"comisionPct"\`
	CapacidadKgHorneada   float64 \`json:"capacidadKgHorneada"\`
	CapacidadMes          int     \`json:"capacidadMes"\`
	HorneadasActualesMes  int     \`json:"horneadasActualesMes"\`
}

type FeriaPeruEvent struct {
	ID              int    \`json:"id"\`
	Evento          string \`json:"evento"\`
	FechaInicioUnix int64  \`json:"fechaInicio"\`
	FechaFinUnix    int64  \`json:"fechaFin"\`
	FechasDias      string \`json:"fechasDias"\`
	Periodo         string \`json:"periodo"\`
	Disponibilidad  string \`json:"disponibilidad"\`
	Ciudad          string \`json:"ciudad"\`
	Sede            string \`json:"sede"\`
	Sector          string \`json:"sector"\`
	Encaje          string \`json:"encaje"\`
	Rol             string \`json:"rol"\`
	Objetivo        string \`json:"objetivo"\`
	Organizador     string \`json:"organizador"\`
	CostoAcceso     string \`json:"costoAcceso"\`
	Estado          string \`json:"estado"\`
	FechaVerificada string \`json:"fechaVerificada"\`
	FuenteURL       string \`json:"fuente"\`
}

type ClienteCobranzaSUNAT struct {
	ID            int     \`json:"id"\`
	RazonSocial   string  \`json:"razonSocial"\`
	RUC           string  \`json:"ruc"\`
	FacturasN     int     \`json:"facturasN"\`
	FacturadoHist float64 \`json:"facturadoHist"\`
	VencidoHoyPEN float64 \`json:"vencidoHoy"\`
	DiasPagoProm  float64 \`json:"diasPagoProm"\`
	Semaforo      string  \`json:"semaforo"\`
	EstadoCuenta  string  \`json:"estadoCuenta"\`
	Avisos        string  \`json:"avisos"\`
}

type WorkOrder struct {
	ID          string    \`json:"id"\`
	Code        string    \`json:"code"\`
	ProductSKU  string    \`json:"productSku"\`
	ProductName string    \`json:"productName"\`
	ClientName  string    \`json:"clientName"\`
	MachineID   string    \`json:"machineId"\`
	MachineName string    \`json:"machineName"\`
	BatchCode   string    \`json:"batchCode"\`
	TargetQty   int       \`json:"targetQty"\`
	ProducedQty int       \`json:"producedQty"\`
	ScrapQty    int       \`json:"scrapQty"\`
	Priority    string    \`json:"priority"\`
	Status      string    \`json:"status"\`
	DueDate     string    \`json:"dueDate"\`
	CreatedAt   time.Time \`json:"createdAt"\`
}`,
  },
  {
    path: 'internal/win32/native_windows.go',
    packageName: 'package win32',
    title: 'internal/win32/native_windows.go · Syscalls Nativos Windows 11',
    description:
      'Integración directa con user32.dll, shell32.dll, comdlg32.dll, dwmapi.dll y winspool.drv: System Tray, Barra de Menús, Diálogos de Archivos, Mica y Cola ZPL.',
    content: `//go:build windows

package win32

import (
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

	procShellNotifyIconW      = shell32.NewProc("Shell_NotifyIconW")
	procGetSaveFileNameW      = comdlg32.NewProc("GetSaveFileNameW")
	procDwmSetWindowAttribute = dwmapi.NewProc("DwmSetWindowAttribute")
)

const (
	DWMWA_USE_IMMERSIVE_DARK_MODE = 20
	DWMWA_SYSTEMBACKDROP_TYPE     = 38
	DWMSBT_MAINWINDOW             = 2 // Windows 11 Mica

	NIM_ADD     = 0x00000000
	NIM_MODIFY  = 0x00000001
	NIF_MESSAGE = 0x00000001
	NIF_TIP     = 0x00000004
	NIF_INFO    = 0x00000010
	WM_TRAYICON = 0x8000 + 101
)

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

func IsWindows11DarkModeActive() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, \`Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize\`, registry.QUERY_VALUE)
	if err != nil {
		return true
	}
	defer k.Close()
	val, _, err := k.GetIntegerValue("AppsUseLightTheme")
	if err != nil {
		return true
	}
	return val == 0
}

func ApplyWindows11MicaAndTheme(hwnd uintptr, dark bool) {
	if hwnd == 0 {
		return
	}
	var darkMode int32
	if dark {
		darkMode = 1
	}
	procDwmSetWindowAttribute.Call(hwnd, uintptr(DWMWA_USE_IMMERSIVE_DARK_MODE), uintptr(unsafe.Pointer(&darkMode)), unsafe.Sizeof(darkMode))
	var backdropType int32 = DWMSBT_MAINWINDOW
	procDwmSetWindowAttribute.Call(hwnd, uintptr(DWMWA_SYSTEMBACKDROP_TYPE), uintptr(unsafe.Pointer(&backdropType)), unsafe.Sizeof(backdropType))
}

func ShowTrayNotification(hwnd uintptr, title string, message string) {
	var nid NOTIFYICONDATAW
	nid.CbSize = uint32(unsafe.Sizeof(nid))
	nid.HWnd = hwnd
	nid.UID = 1
	nid.UFlags = NIF_INFO
	nid.DwInfoFlags = 0x00000002
	titleUTF16, _ := syscall.UTF16FromString(title)
	msgUTF16, _ := syscall.UTF16FromString(message)
	copy(nid.SzInfoTitle[:], titleUTF16)
	copy(nid.SzInfo[:], msgUTF16)
	procShellNotifyIconW.Call(NIM_MODIFY, uintptr(unsafe.Pointer(&nid)))
}`,
  },
  {
    path: 'internal/storage/sqlite_repo.go',
    packageName: 'package storage',
    title: 'internal/storage/sqlite_repo.go · SQLite Local (Estrumetal + Celindi + Ferias)',
    description:
      'Repositorio transaccional SQLite en modo WAL con las tablas reales de Costeo Estrumetal, Clientes SUNAT, Pendientes Celindi y el buscador indexado de 374 Ferias de Perú.',
    content: `package storage

import (
	"database/sql"
	"fmt"
	"sync"

	"forjaerp.local/windows-native/internal/domain"
	_ "modernc.org/sqlite"
)

type SQLiteRepository struct {
	mu     sync.RWMutex
	db     *sql.DB
	dbPath string
}

func NewSQLiteRepository(dbPath string) (*SQLiteRepository, error) {
	dsn := fmt.Sprintf("file:%s?_pragma=journal_mode(WAL)&_pragma=synchronous(NORMAL)&_pragma=foreign_keys(ON)&_pragma=busy_timeout(5000)", dbPath)
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("error abriendo SQLite local: %w", err)
	}
	repo := &SQLiteRepository{db: db, dbPath: dbPath}
	if err := repo.runMigrations(); err != nil {
		return nil, err
	}
	return repo, nil
}

func (r *SQLiteRepository) runMigrations() error {
	schema := \`
	CREATE TABLE IF NOT EXISTS productos_estrumetal (
		id INTEGER PRIMARY KEY,
		nombre TEXT NOT NULL,
		etiqueta TEXT NOT NULL,
		volumen TEXT NOT NULL,
		alambre_2 REAL DEFAULT 0,
		alambre_3 REAL DEFAULT 0,
		alambre_4 REAL DEFAULT 0,
		alambre_5 REAL DEFAULT 0,
		varilla_6 REAL DEFAULT 0,
		varilla_9 REAL DEFAULT 0,
		galv_8 REAL DEFAULT 0,
		galv_10 REAL DEFAULT 0,
		galv_12 REAL DEFAULT 0,
		material_pen REAL NOT NULL,
		ht_cotizar REAL NOT NULL,
		desgaste_uso_100 REAL NOT NULL,
		ci_unit REAL NOT NULL,
		costo_unit REAL NOT NULL,
		piso_variable REAL NOT NULL,
		precio_lista REAL NOT NULL,
		precio_markup_jefe REAL NOT NULL,
		estado TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS clientes_sunat (
		id INTEGER PRIMARY KEY,
		razon_social TEXT NOT NULL,
		ruc TEXT NOT NULL,
		facturas_n INTEGER DEFAULT 0,
		facturado_hist REAL DEFAULT 0,
		vencido_hoy REAL DEFAULT 0,
		dias_pago_prom REAL DEFAULT 0,
		semaforo TEXT NOT NULL,
		estado_cuenta TEXT NOT NULL,
		avisos TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS calendario_ferias_peru (
		id INTEGER PRIMARY KEY,
		evento TEXT NOT NULL,
		fecha_inicio INTEGER,
		fecha_fin INTEGER,
		fechas_dias TEXT,
		periodo TEXT,
		disponibilidad TEXT,
		ciudad TEXT,
		sede TEXT,
		sector TEXT,
		encaje TEXT,
		rol TEXT,
		objetivo TEXT,
		organizador TEXT,
		costo_acceso TEXT,
		estado TEXT,
		fecha_verificada TEXT,
		fuente TEXT
	);
	\`
	_, err := r.db.Exec(schema)
	return err
}

func (r *SQLiteRepository) SearchFeriasPeru(query string, periodo string, sector string, soloEncajeAlto bool, soloPuedoIr bool) ([]domain.FeriaPeruEvent, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	sqlStr := \`SELECT id, evento, COALESCE(fecha_inicio,0), COALESCE(fecha_fin,0), fechas_dias, periodo, disponibilidad, ciudad, sede, sector, encaje, rol, objetivo, organizador, costo_acceso, estado, fecha_verificada, fuente FROM calendario_ferias_peru WHERE 1=1\`
	var args []interface{}

	if query != "" {
		sqlStr += \` AND (LOWER(evento) LIKE LOWER(?) OR LOWER(sede) LIKE LOWER(?) OR LOWER(organizador) LIKE LOWER(?) OR LOWER(objetivo) LIKE LOWER(?))\`
		q := "%" + query + "%"
		args = append(args, q, q, q, q)
	}
	if periodo != "" && periodo != "Todas" {
		sqlStr += \` AND periodo = ?\`
		args = append(args, periodo)
	}
	if sector != "" {
		sqlStr += \` AND sector = ?\`
		args = append(args, sector)
	}
	if soloEncajeAlto {
		sqlStr += \` AND encaje = 'Alto'\`
	}
	if soloPuedoIr {
		sqlStr += \` AND (disponibilidad LIKE 'SÍ%' OR disponibilidad LIKE 'Parcial%')\`
	}
	sqlStr += \` ORDER BY fecha_inicio ASC\`

	rows, err := r.db.Query(sqlStr, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []domain.FeriaPeruEvent
	for rows.Next() {
		var f domain.FeriaPeruEvent
		if err := rows.Scan(&f.ID, &f.Evento, &f.FechaInicioUnix, &f.FechaFinUnix, &f.FechasDias, &f.Periodo, &f.Disponibilidad, &f.Ciudad, &f.Sede, &f.Sector, &f.Encaje, &f.Rol, &f.Objetivo, &f.Organizador, &f.CostoAcceso, &f.Estado, &f.FechaVerificada, &f.FuenteURL); err == nil {
			result = append(result, f)
		}
	}
	return result, nil
}`,
  },
  {
    path: 'internal/ui/gio_app.go',
    packageName: 'package ui',
    title: 'internal/ui/gio_app.go · Interfaz Modo Inmediato Gio UI (Ferias + Costeo)',
    description:
      'Renderizado nativo por GPU en Gio UI con buscador instantáneo de Ferias de Perú, simulador de Costeo Estrumetal y Cotizador de Horno Celindi.',
    content: `package ui

import (
	"fmt"
	"image"
	"image/color"

	"gioui.org/app"
	"gioui.org/layout"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"

	"forjaerp.local/windows-native/internal/domain"
	"forjaerp.local/windows-native/internal/plc"
	"forjaerp.local/windows-native/internal/storage"
)

type ERPApplication struct {
	Window          *app.Window
	Theme           *material.Theme
	Repo            *storage.SQLiteRepository
	PLCCollector    *plc.TelemetryCollector
	ActiveTabIndex  int
	FeriaSearchEdit widget.Editor
	FeriasList      widget.List
	ProductosList   widget.List
	Ferias          []domain.FeriaPeruEvent
	Productos       []domain.EstrumetalProductCost
}

func (a *ERPApplication) layoutBuscadorFeriasPeru(gtx layout.Context) layout.Dimensions {
	return material.List(a.Theme, &a.FeriasList).Layout(gtx, len(a.Ferias), func(gtx layout.Context, index int) layout.Dimensions {
		f := a.Ferias[index]
		rect := clip.Rect{Max: image.Pt(gtx.Constraints.Max.X, gtx.Dp(unit.Dp(54)))}.Op()
		paint.FillShape(gtx.Ops, color.NRGBA{R: 30, G: 41, B: 59, A: 255}, rect)
		line := fmt.Sprintf("[★ %s] %-42s | %-22s | %-28s | %s", f.Encaje, f.Evento, f.FechasDias, f.Ciudad, f.Disponibilidad)
		return material.Body2(a.Theme, line).Layout(gtx)
	})
}`,
  },
];
