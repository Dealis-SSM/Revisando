package main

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
	// 1. Inicializar base de datos local SQLite en %LOCALAPPDATA%\ForjaERP\forja_factory.sqlite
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

	// 2. Iniciar goroutine de telemetría industrial PLC / SCADA en segundo plano
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	initialMachines := []domain.MachineTelemetry{
		{
			ID: "M-01", Code: "CNC-MAZAK-01", Name: "Centro Maquinado 5 Ejes Mazak",
			LineArea: "Nave A · Mecanizado", Protocol: "Modbus TCP", EndpointAddress: "192.168.10.21:502",
			State: "Operando", ActiveOrderCode: "OP-2026-0841", OEE: 89.4, Availability: 95.0, Performance: 96.2, QualityRate: 97.8,
			TemperatureC: 64.2, SpindleRPM: 8400, CyclesPerMin: 4.2, PowerKW: 18.6, LastHeartbeat: time.Now().Format("15:04:05"),
		},
		{
			ID: "M-02", Code: "INY-ENGEL-04", Name: "Inyectora Hidráulica 350T Engel",
			LineArea: "Nave B · Polímeros", Protocol: "OPC-UA", EndpointAddress: "opc.tcp://192.168.10.34:4840",
			State: "Operando", ActiveOrderCode: "OP-2026-0842", OEE: 86.1, Availability: 92.5, Performance: 94.8, QualityRate: 98.2,
			TemperatureC: 78.5, SpindleRPM: 1450, CyclesPerMin: 6.8, PowerKW: 31.4, LastHeartbeat: time.Now().Format("15:04:05"),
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
			// Cuando hay alarma PLC en segundo plano, dispara notificación nativa en la Bandeja del Sistema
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
			app.Title("ForjaERP Industrial · Windows 11 Native Desktop (Go + Gio UI)"),
			app.Size(unit.Dp(1440), unit.Dp(900)),
			app.MinSize(unit.Dp(1024), unit.Dp(680)),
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
}
