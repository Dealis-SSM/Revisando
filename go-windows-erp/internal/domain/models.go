package domain

import "time"

type WorkOrderStatus string

const (
	StatusQueued     WorkOrderStatus = "En Cola"
	StatusInProcess  WorkOrderStatus = "En Proceso"
	StatusPaused     WorkOrderStatus = "Pausada"
	StatusQualityCheck WorkOrderStatus = "Control Calidad"
	StatusCompleted  WorkOrderStatus = "Completada"
)

type WorkOrder struct {
	ID          string          `json:"id"`
	Code        string          `json:"code"`
	ProductSKU  string          `json:"productSku"`
	ProductName string          `json:"productName"`
	ClientName  string          `json:"clientName"`
	MachineID   string          `json:"machineId"`
	MachineName string          `json:"machineName"`
	BatchCode   string          `json:"batchCode"`
	TargetQty   int             `json:"targetQty"`
	ProducedQty int             `json:"producedQty"`
	ScrapQty    int             `json:"scrapQty"`
	Priority    string          `json:"priority"`
	Status      WorkOrderStatus `json:"status"`
	DueDate     string          `json:"dueDate"`
	CreatedAt   time.Time       `json:"createdAt"`
}

type InventoryItem struct {
	SKU          string  `json:"sku"`
	Name         string  `json:"name"`
	Category     string  `json:"category"`
	StockCurrent float64 `json:"stockCurrent"`
	StockMin     float64 `json:"stockMin"`
	Unit         string  `json:"unit"`
	Location     string  `json:"location"`
	UnitCostUSD  float64 `json:"unitCostUsd"`
	Supplier     string  `json:"supplier"`
	UpdatedAt    string  `json:"updatedAt"`
}

type BOMComponent struct {
	ParentProductSKU string  `json:"parentProductSku"`
	ComponentSKU     string  `json:"componentSku"`
	ComponentName    string  `json:"componentName"`
	QtyPerUnit       float64 `json:"qtyPerUnit"`
	Unit             string  `json:"unit"`
	ScrapFactorPct   float64 `json:"scrapFactorPct"`
}

type MachineTelemetry struct {
	ID               string  `json:"id"`
	Code             string  `json:"code"`
	Name             string  `json:"name"`
	LineArea         string  `json:"lineArea"`
	Protocol         string  `json:"protocol"`
	EndpointAddress  string  `json:"endpointAddress"`
	State            string  `json:"state"`
	ActiveOrderCode  string  `json:"activeOrderCode"`
	OEE              float64 `json:"oee"`
	Availability     float64 `json:"availability"`
	Performance      float64 `json:"performance"`
	QualityRate      float64 `json:"qualityRate"`
	TemperatureC     float64 `json:"temperatureC"`
	SpindleRPM       int     `json:"spindleRpm"`
	CyclesPerMin     float64 `json:"cyclesPerMin"`
	PowerKW          float64 `json:"powerKw"`
	LastHeartbeat    string  `json:"lastHeartbeat"`
	AlarmDescription string  `json:"alarmDescription"`
}

// ============================================================================
// MÓDULOS ESTRUMETAL & CELINDI INDUSTRIAL (Migrados desde Grist a Go + SQLite)
// ============================================================================

type EstrumetalProductCost struct {
	ID               int     `json:"id"`
	Nombre           string  `json:"nombre"`
	Etiqueta         string  `json:"etiqueta"`
	Volumen          string  `json:"volumen"`
	Alambre2mm       float64 `json:"alambre2"`
	Alambre3mm       float64 `json:"alambre3"`
	Alambre4mm       float64 `json:"alambre4"`
	Alambre5mm       float64 `json:"alambre5"`
	Varilla6mm       float64 `json:"varilla6"`
	Varilla9mm       float64 `json:"varilla9"`
	Galv8            float64 `json:"galv8"`
	Galv10           float64 `json:"galv10"`
	Galv12           float64 `json:"galv12"`
	CostoMaterialPEN float64 `json:"material"`
	HTCotizar        float64 `json:"htCotizar"`
	DesgasteUso100   float64 `json:"desgasteUso100"`
	CIUnit           float64 `json:"ciUnit"`
	CostoUnitPEN     float64 `json:"costoUnit"`
	PisoVariablePEN  float64 `json:"pisoVariable"`
	PrecioListaPEN   float64 `json:"precioLista"`
	PrecioMarkupJefe float64 `json:"precioMarkupJefe"`
	Estado           string  `json:"estado"`
}

type CelindiOvenQuoteParams struct {
	Clave                 string  `json:"clave"`
	GLPHorneada           float64 `json:"glpHorneada"`
	QuimicosHorneada      float64 `json:"quimicosHorneada"`
	EPPHorneada           float64 `json:"eppHorneada"`
	EnergiaHorneada       float64 `json:"energiaHorneada"`
	ConsumiblesHorneada   float64 `json:"consumiblesHorneada"`
	CostoMarginalHorneada float64 `json:"costoMarginalHorneada"`
	PrecioPisoHorneada    float64 `json:"precioPisoHorneada"`
	MercadoMin            float64 `json:"mercadoMin"`
	MercadoMax            float64 `json:"mercadoMax"`
	RecargoDecapado       float64 `json:"recargoDecapado"`
	ComisionPct           float64 `json:"comisionPct"`
	CapacidadKgHorneada   float64 `json:"capacidadKgHorneada"`
	CapacidadMes          int     `json:"capacidadMes"`
	HorneadasActualesMes  int     `json:"horneadasActualesMes"`
}

type FeriaPeruEvent struct {
	ID              int    `json:"id"`
	Evento          string `json:"evento"`
	FechaInicioUnix int64  `json:"fechaInicio"`
	FechaFinUnix    int64  `json:"fechaFin"`
	FechasDias      string `json:"fechasDias"`
	Periodo         string `json:"periodo"`
	Disponibilidad  string `json:"disponibilidad"`
	Ciudad          string `json:"ciudad"`
	Sede            string `json:"sede"`
	Sector          string `json:"sector"`
	Encaje          string `json:"encaje"`
	Rol             string `json:"rol"`
	Objetivo        string `json:"objetivo"`
	Organizador     string `json:"organizador"`
	CostoAcceso     string `json:"costoAcceso"`
	Estado          string `json:"estado"`
	FechaVerificada string `json:"fechaVerificada"`
	FuenteURL       string `json:"fuente"`
}

type ClienteCobranzaSUNAT struct {
	ID            int     `json:"id"`
	RazonSocial   string  `json:"razonSocial"`
	RUC           string  `json:"ruc"`
	FacturasN     int     `json:"facturasN"`
	FacturadoHist float64 `json:"facturadoHist"`
	SaldoHistPEN  float64 `json:"saldoHist"`
	VencidoHoyPEN float64 `json:"vencidoHoy"`
	DiasPagoReal  int     `json:"diasPagoReal"`
	DiasPagoProm  float64 `json:"diasPagoProm"`
	DiasPagoPeor  int     `json:"diasPagoPeor"`
	Semaforo      string  `json:"semaforo"`
	EstadoCuenta  string  `json:"estadoCuenta"`
	Avisos        string  `json:"avisos"`
}

type FacturaPendienteEmitir struct {
	ID                     string  `json:"id"`
	CodigoOrdenCotiz       string  `json:"codigoOrdenCotiz"`
	ClienteID              int     `json:"clienteId"`
	RazonSocial            string  `json:"razonSocial"`
	RUC                    string  `json:"ruc"`
	ConceptoProducto       string  `json:"conceptoProducto"`
	Origen                 string  `json:"origen"`
	CondicionPago          string  `json:"condicionPago"`
	DiasCredito            int     `json:"diasCredito"`
	TotalFacturarPEN       float64 `json:"totalFacturarPen"`
	DetraccionPct          float64 `json:"detraccionPct"`
	NetoCobrarPEN          float64 `json:"netoCobrarPen"`
	PuedeEmitir            bool    `json:"puedeEmitir"`
	BloqueoMotivo          string  `json:"bloqueoMotivo"`
	DeudaVencidaClientePEN float64 `json:"deudaVencidaClientePen"`
}

type FacturaEmitidaCredito struct {
	ID                 string  `json:"id"`
	SerieNumero        string  `json:"serieNumero"`
	ClienteID          int     `json:"clienteId"`
	RazonSocial        string  `json:"razonSocial"`
	RUC                string  `json:"ruc"`
	Concepto           string  `json:"concepto"`
	FechaEmision       string  `json:"fechaEmision"`
	FechaVencimiento   string  `json:"fechaVencimiento"`
	FechaPagoReal      string  `json:"fechaPagoReal"`
	CondicionCredito   string  `json:"condicionCredito"`
	DiasCreditoPactado int     `json:"diasCreditoPactado"`
	DiasDemoraPago     int     `json:"diasDemoraPago"`
	DiasVencidoHoy     int     `json:"diasVencidoHoy"`
	ImporteTotalPEN    float64 `json:"importeTotalPen"`
	ImporteNetoPEN     float64 `json:"importeNetoPen"`
	MontoPagadoPEN     float64 `json:"montoPagadoPen"`
	SaldoDebePEN       float64 `json:"saldoDebePen"`
	Estado             string  `json:"estado"`
	MedioPago          string  `json:"medioPago"`
	NroOperacion       string  `json:"nroOperacion"`
}

type ImportedZipModule struct {
	Name           string   `json:"name"`
	SourcePath     string   `json:"sourcePath"`
	DetectedType   string   `json:"detectedType"`
	FieldsOrRoutes []string `json:"fieldsOrRoutes"`
	GeneratedGoPkg string   `json:"generatedGoPkg"`
}

