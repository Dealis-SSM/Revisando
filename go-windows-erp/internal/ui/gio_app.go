package ui

import (
	"fmt"
	"image"
	"image/color"

	"gioui.org/app"
	"gioui.org/io/key"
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

type FluentPalette struct {
	DarkMode      bool
	CanvasBg      color.NRGBA
	SurfaceBg     color.NRGBA
	BorderLine    color.NRGBA
	TextPrimary   color.NRGBA
	TextMuted     color.NRGBA
	AccentPrimary color.NRGBA
}

func NewFluentPalette(dark bool) FluentPalette {
	if dark {
		return FluentPalette{
			DarkMode:      true,
			CanvasBg:      color.NRGBA{R: 15, G: 23, B: 42, A: 255},
			SurfaceBg:     color.NRGBA{R: 30, G: 41, B: 59, A: 255},
			BorderLine:    color.NRGBA{R: 51, G: 65, B: 85, A: 255},
			TextPrimary:   color.NRGBA{R: 248, G: 250, B: 252, A: 255},
			TextMuted:     color.NRGBA{R: 148, G: 163, B: 184, A: 255},
			AccentPrimary: color.NRGBA{R: 2, G: 132, B: 199, A: 255},
		}
	}
	return FluentPalette{
		DarkMode:      false,
		CanvasBg:      color.NRGBA{R: 248, G: 250, B: 252, A: 255},
		SurfaceBg:     color.NRGBA{R: 255, G: 255, B: 255, A: 255},
		BorderLine:    color.NRGBA{R: 226, G: 232, B: 240, A: 255},
		TextPrimary:   color.NRGBA{R: 15, G: 23, B: 42, A: 255},
		TextMuted:     color.NRGBA{R: 100, G: 116, B: 139, A: 255},
		AccentPrimary: color.NRGBA{R: 2, G: 132, B: 199, A: 255},
	}
}

type ERPApplication struct {
	Window          *app.Window
	Theme           *material.Theme
	Palette         FluentPalette
	Repo            *storage.SQLiteRepository
	PLCCollector    *plc.TelemetryCollector
	ActiveTabIndex  int
	NavButtons      [7]widget.Clickable
	FeriaSearchEdit widget.Editor
	SoloEncajeBtn   widget.Clickable
	SoloPuedoIrBtn  widget.Clickable
	SoloEncajeAlto  bool
	SoloPuedoIr     bool
	FeriasList      widget.List
	ProductosList   widget.List
	OrdersList      widget.List
	Ferias          []domain.FeriaPeruEvent
	Productos       []domain.EstrumetalProductCost
	WorkOrders      []domain.WorkOrder
	StatusMessage   string
}

func NewERPApplication(win *app.Window, repo *storage.SQLiteRepository, collector *plc.TelemetryCollector, dark bool) *ERPApplication {
	th := material.NewTheme()
	pal := NewFluentPalette(dark)
	th.Palette.Bg = pal.CanvasBg
	th.Palette.Fg = pal.TextPrimary
	th.Palette.ContrastBg = pal.AccentPrimary
	appInstance := &ERPApplication{
		Window:        win,
		Theme:         th,
		Palette:       pal,
		Repo:          repo,
		PLCCollector:  collector,
		StatusMessage: "SQLite Local (WAL) Activo · Costeo Estrumetal + Celindi Industrial + Agenda Ferial Perú (374 eventos)",
	}
	appInstance.FeriaSearchEdit.SingleLine = true
	return appInstance
}

func (a *ERPApplication) Layout(gtx layout.Context) layout.Dimensions {
	for {
		ev, ok := gtx.Event(
			key.Filter{Name: "N", Required: key.ModCtrl},
			key.Filter{Name: "D", Required: key.ModCtrl},
			key.Filter{Name: "F", Required: key.ModCtrl},
		)
		if !ok {
			break
		}
		if ke, ok := ev.(key.Event); ok && ke.State == key.Press {
			if ke.Name == "D" {
				a.Palette = NewFluentPalette(!a.Palette.DarkMode)
				a.Window.Invalidate()
			}
		}
	}

	paint.Fill(gtx.Ops, a.Palette.CanvasBg)
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return a.layoutTopHeader(gtx)
		}),
		layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
			if a.ActiveTabIndex == 0 {
				return a.layoutBuscadorFeriasPeru(gtx)
			}
			if a.ActiveTabIndex == 1 {
				return a.layoutCosteoEstrumetal(gtx)
			}
			return a.layoutWorkOrdersMES(gtx)
		}),
	)
}

func (a *ERPApplication) layoutTopHeader(gtx layout.Context) layout.Dimensions {
	rect := clip.Rect{Max: image.Pt(gtx.Constraints.Max.X, gtx.Dp(unit.Dp(44)))}.Op()
	paint.FillShape(gtx.Ops, a.Palette.SurfaceBg, rect)
	return layout.UniformInset(unit.Dp(10)).Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		return material.Body1(a.Theme, "ForjaERP Industrial · Cía. Estrumetal S.A.C. & Celindi Industrial · Agenda Ferial Perú (374 Eventos)").Layout(gtx)
	})
}

func (a *ERPApplication) layoutBuscadorFeriasPeru(gtx layout.Context) layout.Dimensions {
	return material.List(a.Theme, &a.FeriasList).Layout(gtx, len(a.Ferias), func(gtx layout.Context, index int) layout.Dimensions {
		f := a.Ferias[index]
		line := fmt.Sprintf("[★ %s] %-42s | %-22s | %-28s | %s", f.Encaje, f.Evento, f.FechasDias, f.Ciudad, f.Disponibilidad)
		return material.Body2(a.Theme, line).Layout(gtx)
	})
}

func (a *ERPApplication) layoutCosteoEstrumetal(gtx layout.Context) layout.Dimensions {
	return material.List(a.Theme, &a.ProductosList).Layout(gtx, len(a.Productos), func(gtx layout.Context, index int) layout.Dimensions {
		p := a.Productos[index]
		line := fmt.Sprintf("%-30s | HT: %5.2f hh | Mat: S/ %6.2f | Costo Unit: S/ %6.2f | Piso: S/ %6.2f | Lista: S/ %6.2f",
			p.Nombre, p.HTCotizar, p.CostoMaterialPEN, p.CostoUnitPEN, p.PisoVariablePEN, p.PrecioListaPEN)
		return material.Body2(a.Theme, line).Layout(gtx)
	})
}

func (a *ERPApplication) layoutWorkOrdersMES(gtx layout.Context) layout.Dimensions {
	return material.List(a.Theme, &a.OrdersList).Layout(gtx, len(a.WorkOrders), func(gtx layout.Context, index int) layout.Dimensions {
		o := a.WorkOrders[index]
		line := fmt.Sprintf("%-13s | %-30s | %-22s | %4d / %4d unid.", o.Code, o.ProductName, o.MachineName, o.ProducedQty, o.TargetQty)
		return material.Body2(a.Theme, line).Layout(gtx)
	})
}
