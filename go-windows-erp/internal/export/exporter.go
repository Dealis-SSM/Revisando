package export

import (
	"encoding/csv"
	"fmt"
	"os"
	"strconv"
	"time"

	"forjaerp.local/windows-native/internal/domain"
	"github.com/jung-kurt/gofpdf"
	"github.com/xuri/excelize/v2"
)

// ExportWorkOrdersToExcel genera un libro nativo .XLSX con formato industrial de planta.
func ExportWorkOrdersToExcel(filePath string, orders []domain.WorkOrder) error {
	f := excelize.NewFile()
	sheet := "Ordenes_Produccion"
	f.SetSheetName("Sheet1", sheet)

	headers := []string{"Código Orden", "SKU Producto", "Producto", "Cliente", "Máquina / Celda", "Lote", "Meta", "Producido", "Merma (Scrap)", "Prioridad", "Estado", "Fecha Entrega"}
	for idx, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(idx+1, 1)
		f.SetCellValue(sheet, cell, h)
	}

	for rowIdx, o := range orders {
		r := rowIdx + 2
		f.SetCellValue(sheet, fmt.Sprintf("A%d", r), o.Code)
		f.SetCellValue(sheet, fmt.Sprintf("B%d", r), o.ProductSKU)
		f.SetCellValue(sheet, fmt.Sprintf("C%d", r), o.ProductName)
		f.SetCellValue(sheet, fmt.Sprintf("D%d", r), o.ClientName)
		f.SetCellValue(sheet, fmt.Sprintf("E%d", r), o.MachineName)
		f.SetCellValue(sheet, fmt.Sprintf("F%d", r), o.BatchCode)
		f.SetCellValue(sheet, fmt.Sprintf("G%d", r), o.TargetQty)
		f.SetCellValue(sheet, fmt.Sprintf("H%d", r), o.ProducedQty)
		f.SetCellValue(sheet, fmt.Sprintf("I%d", r), o.ScrapQty)
		f.SetCellValue(sheet, fmt.Sprintf("J%d", r), o.Priority)
		f.SetCellValue(sheet, fmt.Sprintf("K%d", r), string(o.Status))
		f.SetCellValue(sheet, fmt.Sprintf("L%d", r), o.DueDate)
	}

	return f.SaveAs(filePath)
}

// ExportInventoryToCSV exporta el inventario actual y puntos de reorden en formato CSV compatible con Excel.
func ExportInventoryToCSV(filePath string, items []domain.InventoryItem) error {
	file, err := os.Create(filePath)
	if err != nil {
		return err
	}
	defer file.Close()

	// UTF-8 BOM para apertura directa en Microsoft Excel en español
	file.Write([]byte{0xEF, 0xBB, 0xBF})

	w := csv.NewWriter(file)
	defer w.Flush()

	w.Write([]string{"SKU", "Descripción Técnica", "Categoría", "Stock Actual", "Stock Mínimo", "Unidad", "Ubicación Almacén", "Costo Unit. USD", "Proveedor"})
	for _, it := range items {
		w.Write([]string{
			it.SKU,
			it.Name,
			string(it.Category),
			strconv.FormatFloat(it.StockCurrent, 'f', 2, 64),
			strconv.FormatFloat(it.StockMin, 'f', 2, 64),
			it.Unit,
			it.Location,
			strconv.FormatFloat(it.UnitCostUSD, 'f', 2, 64),
			it.Supplier,
		})
	}
	return nil
}

// GenerateWorkOrderPDF construye la Hoja de Ruta Industrial (Viajera de Producción) en PDF lista para imprimir en planta.
func GenerateWorkOrderPDF(filePath string, order domain.WorkOrder, bom []domain.BOMComponent) error {
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.AddPage()
	pdf.SetFont("Arial", "B", 16)
	pdf.Cell(190, 10, "FORJAERP INDUSTRIAL - ORDEN DE FABRICACION (MES)")
	pdf.Ln(12)

	pdf.SetFont("Arial", "", 11)
	pdf.Cell(95, 8, fmt.Sprintf("Orden: %s", order.Code))
	pdf.Cell(95, 8, fmt.Sprintf("Lote Trazabilidad: %s", order.BatchCode))
	pdf.Ln(8)
	pdf.Cell(95, 8, fmt.Sprintf("Producto: %s (%s)", order.ProductName, order.ProductSKU))
	pdf.Cell(95, 8, fmt.Sprintf("Celda / Maquina: %s", order.MachineName))
	pdf.Ln(8)
	pdf.Cell(95, 8, fmt.Sprintf("Cantidad Objetivo: %d unid.", order.TargetQty))
	pdf.Cell(95, 8, fmt.Sprintf("Prioridad: %s | Entrega: %s", order.Priority, order.DueDate))
	pdf.Ln(14)

	pdf.SetFont("Arial", "B", 12)
	pdf.Cell(190, 8, "Explosion de Materiales Requeridos (BOM):")
	pdf.Ln(9)

	pdf.SetFont("Courier", "", 10)
	for _, comp := range bom {
		totalReq := float64(order.TargetQty) * comp.QtyPerUnit * (1.0 + comp.ScrapFactorPct/100.0)
		pdf.Cell(190, 7, fmt.Sprintf("%-14s | %-34s | %.2f %s (Merma %.1f%%)",
			comp.ComponentSKU, comp.ComponentName, totalReq, comp.Unit, comp.ScrapFactorPct))
		pdf.Ln(7)
	}

	return pdf.OutputFileAndClose(filePath)
}

// BuildZPLThermalLabel genera el código nativo Zebra ZPL II para impresoras térmicas de etiquetas de lote en planta.
func BuildZPLThermalLabel(order domain.WorkOrder) string {
	return fmt.Sprintf(`^XA
^CI28
^CF0,36
^FO40,35^FDLOTE INDUSTRIAL FORJAERP^FS
^CF0,26
^FO40,85^FDOrden: %s   Prioridad: %s^FS
^FO40,120^FDProducto: %s^FS
^FO40,155^FDSKU: %s   Cant: %d unid.^FS
^FO40,190^FDCelda: %s   Fecha: %s^FS
^BY3,2,110
^FO40,240^BCN,110,Y,N,N
^FD%s^FS
^FO40,385^CF0,20^FDImpreso: %s | SQLite Local WAL^FS
^XZ`,
		order.Code,
		order.Priority,
		order.ProductName,
		order.ProductSKU,
		order.TargetQty,
		order.MachineName,
		order.DueDate,
		order.BatchCode,
		time.Now().Format("2006-01-02 15:04"),
	)
}
