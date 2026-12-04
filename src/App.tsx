import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Copy,
  Cpu,
  Database,
  Download,
  FileSpreadsheet,
  FolderArchive,
  FolderOpen,
  HardDrive,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Package,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Square,
  Sun,
  Terminal,
  Upload,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import ClientesYPlanificacionPanel from './components/ClientesYPlanificacionPanel';
import CosteoEstrumetalPanel from './components/CosteoEstrumetalPanel';
import FacturacionYCreditoPanel from './components/FacturacionYCreditoPanel';
import FeriasPeruFinder from './components/FeriasPeruFinder';
import GentleShellDebugModal from './components/GentleShellDebugModal';
import OrdenesProduccionYPlanillaPanel from './components/OrdenesProduccionYPlanillaPanel';
import {
  OpActualRecord,
  OpLibroMeta,
  OpLibroPayload,
  normalizeOpLibroPayload,
} from './utils/currentOpsEngine';
import {
  BOMComponent,
  ImportedZipModule,
  INITIAL_BOM,
  INITIAL_INVENTORY,
  INITIAL_KARDEX,
  INITIAL_MACHINES,
  INITIAL_QUALITY_BATCHES,
  INITIAL_WORK_ORDERS,
  InventoryItem,
  KardexMovement,
  MachineTelemetry,
  QualityBatch,
  WorkOrder,
  WorkOrderStatus,
} from './data/factoryInitialData';
import { GoSourceFileEntry, INITIAL_GO_SOURCE_FILES } from './data/goSourceCatalog';
import {
  CelindiParamPintura,
  CelindiPendiente,
  CelindiProspectoMineria,
  CondicionPagoRecord,
  DEFAULT_PARAM_PINTURA,
  DEFAULT_PARAMETROS_ESTRUMETAL,
  EstrumetalCliente,
  EstrumetalContacto,
  EstrumetalEtapa,
  EstrumetalHoraMaquina,
  EstrumetalMaquina,
  EstrumetalMaterial,
  EstrumetalParametros,
  EstrumetalProducto,
  FacturaEmitidaRecord,
  FacturaPendienteEmitirRecord,
  FeriaPeruRecord,
  loadGristWorkspaceData,
} from './utils/gristDataLoader';
import {
  buildInventoryCsvBlob,
  buildSQLiteDumpBlob,
  buildWorkOrdersCsvBlob,
  buildZPLLabelString,
  downloadCompleteGoProjectZip,
  parseUploadedZipStructure,
  triggerBrowserDownload,
} from './utils/zipAndExport';
import {
  ForjaQuotationRecord,
  GentleShellAgentInstance,
  INITIAL_FORJA_QUOTATIONS,
  INITIAL_GENTLE_SHELL_AGENTS,
  QuotationCommercialStatus,
  SkillErrorType,
  buildSkillErrorContract,
  calculateQuotationTotals,
  computeTableGeometryAndDetailWarnings,
  createOrReuseAgentForQuotation,
  killAgentByUid,
  killAllAgents,
  resolveAvailableCorrelativo,
  splitItemsByFamilyForHeadless,
} from './utils/quotationSkillEngine';

type ModuleTab =
  | 'ferias'
  | 'costeo'
  | 'facturacion'
  | 'clientes'
  | 'production'
  | 'inventory'
  | 'plc'
  | 'quality'
  | 'zip_migrator'
  | 'go_source';

interface NativeFileDialogState {
  isOpen: boolean;
  title: string;
  defaultFilename: string;
  folderPath: string;
  fileTypeLabel: string;
  onConfirmSave: (finalFilename: string) => void;
}

interface TrayToastNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  severity: 'warning' | 'info' | 'critical';
  machineId?: string;
}

export default function App() {
  // Windows 11 Native Theme State (Synced with document.documentElement)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [isMaximized, setIsMaximized] = useState<boolean>(true);
  const [isMinimizedToTray, setIsMinimizedToTray] = useState<boolean>(false);
  const [isTrayPopupOpen, setIsTrayPopupOpen] = useState<boolean>(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Active ERP Module (Defaults to 'ferias' or 'costeo' with full access to all 9 modules)
  const [activeTab, setActiveTab] = useState<ModuleTab>('ferias');
  const [inventorySubTab, setInventorySubTab] = useState<'stock' | 'bom' | 'kardex'>('stock');

  // Loaded Grist Workspace Data (Estrumetal + Celindi Industrial + 374 Ferias Perú)
  const [feriasList, setFeriasList] = useState<FeriaPeruRecord[]>([]);
  const [parametrosPlanta, setParametrosPlanta] = useState<EstrumetalParametros>(DEFAULT_PARAMETROS_ESTRUMETAL);
  const [maquinasEstrumetal, setMaquinasEstrumetal] = useState<EstrumetalMaquina[]>([]);
  const [productosEstrumetal, setProductosEstrumetal] = useState<EstrumetalProducto[]>([]);
  const [etapasEstrumetal, setEtapasEstrumetal] = useState<EstrumetalEtapa[]>([]);
  const [horasMaquinaEstrumetal, setHorasMaquinaEstrumetal] = useState<EstrumetalHoraMaquina[]>([]);
  const [materialesEstrumetal, setMaterialesEstrumetal] = useState<EstrumetalMaterial[]>([]);
  const [clientesSunat, setClientesSunat] = useState<EstrumetalCliente[]>([]);
  const [contactosSunat, setContactosSunat] = useState<EstrumetalContacto[]>([]);
  const [condicionesPago, setCondicionesPago] = useState<CondicionPagoRecord[]>([]);
  const [facturasPendientesEmitir, setFacturasPendientesEmitir] = useState<FacturaPendienteEmitirRecord[]>([]);
  const [facturasEmitidas, setFacturasEmitidas] = useState<FacturaEmitidaRecord[]>([]);
  const [pendientesCelindi, setPendientesCelindi] = useState<CelindiPendiente[]>([]);
  const [prospectosMineria, setProspectosMineria] = useState<CelindiProspectoMineria[]>([]);
  const [paramPintura, setParamPintura] = useState<CelindiParamPintura>(DEFAULT_PARAM_PINTURA);

  // Core ERP State (Backed by localStorage + SQLite WAL model)
  const [currentOpsLibro, setCurrentOpsLibro] = useState<OpActualRecord[]>([]);
  const [currentOpsMeta, setCurrentOpsMeta] = useState<OpLibroMeta>({
    archivo_origen: 'OP.xlsx',
    generado: '2026-11-12',
    hojas: [],
    cantidad_ops: 25,
    cantidad_items_total: 90,
    numeracion_faltante: ['099', '104'],
    criterio: 'ORIGINAL · ADMINISTRACIÓN',
  });
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => {
    const saved = localStorage.getItem('forjaerp_work_orders_v2');
    return saved ? JSON.parse(saved) : INITIAL_WORK_ORDERS;
  });
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('forjaerp_inventory_v2');
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY;
  });
  const [bomList] = useState<BOMComponent[]>(() => {
    const saved = localStorage.getItem('forjaerp_bom_v2');
    return saved ? JSON.parse(saved) : INITIAL_BOM;
  });
  const [machines, setMachines] = useState<MachineTelemetry[]>(INITIAL_MACHINES);
  const [qualityBatches, setQualityBatches] = useState<QualityBatch[]>(() => {
    const saved = localStorage.getItem('forjaerp_quality_v2');
    return saved ? JSON.parse(saved) : INITIAL_QUALITY_BATCHES;
  });
  const [kardex, setKardex] = useState<KardexMovement[]>(() => {
    const saved = localStorage.getItem('forjaerp_kardex_v2');
    return saved ? JSON.parse(saved) : INITIAL_KARDEX;
  });

  // Imported .ZIP Structure & Go Source Files
  const [importedZipModules, setImportedZipModules] = useState<ImportedZipModule[]>([]);
  const [uploadedZipName, setUploadedZipName] = useState<string>('');
  const [uploadedZipFileTree, setUploadedZipFileTree] = useState<string[]>([]);
  const [goSourceFiles, setGoSourceFiles] = useState<GoSourceFileEntry[]>(INITIAL_GO_SOURCE_FILES);
  const [selectedGoFilePath, setSelectedGoFilePath] = useState<string>('internal/storage/sqlite_repo.go');
  const [copiedFilePath, setCopiedFilePath] = useState<string | null>(null);

  // Search & Filter Controls
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('Todos');
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>('Todas');
  const [bomCalculatorProductSku, setBomCalculatorProductSku] = useState<string>('PT-BAR-300');
  const [bomCalculatorQty, setBomCalculatorQty] = useState<number>(100);

  // Modals & Native Dialogs
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState<boolean>(false);
  const [isStockReceiveModalOpen, setIsStockReceiveModalOpen] = useState<boolean>(false);
  const [isNewQualityModalOpen, setIsNewQualityModalOpen] = useState<boolean>(false);
  const [printPreviewOrder, setPrintPreviewOrder] = useState<WorkOrder | null>(null);
  const [nativeFileDialog, setNativeFileDialog] = useState<NativeFileDialogState | null>(null);
  const [dialogFilenameInput, setDialogFilenameInput] = useState<string>('');
  const [isAgentDebugModalOpen, setIsAgentDebugModalOpen] = useState<boolean>(false);

  // Quotations History & Background gentle-shell Agents State
  const [forjaQuotations, setForjaQuotations] = useState<ForjaQuotationRecord[]>(() => {
    const saved = localStorage.getItem('forjaerp_quotations_v1');
    return saved ? JSON.parse(saved) : INITIAL_FORJA_QUOTATIONS;
  });
  const [gentleShellAgents, setGentleShellAgents] = useState<GentleShellAgentInstance[]>(() => {
    const saved = localStorage.getItem('forjaerp_gentle_shell_agents_v1');
    return saved ? JSON.parse(saved) : INITIAL_GENTLE_SHELL_AGENTS;
  });

  // Status Bar & System Tray Notifications
  const [statusMessage, setStatusMessage] = useState<string>(
    'SQLite Local (WAL) sincronizado · Costeo Estrumetal (39 prod) + Celindi Industrial + Agenda Ferial Perú (374 eventos)'
  );
  const [trayNotifications, setTrayNotifications] = useState<TrayToastNotification[]>([]);
  const [clockString, setClockString] = useState<string>('18:59');

  // New Work Order Form State
  const [newOrderForm, setNewOrderForm] = useState({
    productSku: 'PT-BAR-300',
    clientName: 'MOBILIA INDUSTRIAL S.A.C.',
    machineId: 'M-02',
    targetQty: 200,
    priority: 'Alta' as 'Urgente' | 'Alta' | 'Normal',
    dueDate: '2026-11-18',
  });

  // Stock Receive Form State
  const [stockReceiveForm, setStockReceiveForm] = useState({
    sku: 'MP-ALAM-3MM',
    quantity: 500,
    reference: 'OC-PTP-2026-480',
  });

  // New Quality Inspection Form State
  const [newQualityForm, setNewQualityForm] = useState({
    orderCode: 'OP-2026-0842',
    inspector: 'Jorge / Control Planta VES',
    sampleSize: 20,
    toleranceMeasured: 0.45,
    hardnessHrc: 42.0,
    pressureBar: 185,
    result: 'Aprobado' as 'Aprobado' | 'Cuarentena' | 'Rechazado',
    notes: 'Inspección dimensional y adherencia de recubrimiento en polvo conforme a plano.',
  });

  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Load real Grist JSON data on mount
  useEffect(() => {
    let active = true;
    loadGristWorkspaceData().then((data) => {
      if (!active || !data) return;
      setFeriasList(data.ferias);
      setParametrosPlanta(data.parametros);
      setMaquinasEstrumetal(data.maquinasEstrumetal);
      setProductosEstrumetal(data.productos);
      setEtapasEstrumetal(data.etapas);
      setHorasMaquinaEstrumetal(data.horasMaquina);
      setMaterialesEstrumetal(data.materiales);
      setClientesSunat(data.clientes);
      setContactosSunat(data.contactos);
      setCondicionesPago(data.condicionesPago);
      setFacturasPendientesEmitir(data.facturasPendientesEmitir);
      setFacturasEmitidas(data.facturasEmitidas);
      setPendientesCelindi(data.pendientes);
      setProspectosMineria(data.prospectosMineria);
      setParamPintura(data.paramPintura);
      setStatusMessage(
        `SQLite Local (Modo WAL): ${data.facturasPendientesEmitir.length} Facturas por Emitir · ${data.facturasEmitidas.filter((f) => f.estado !== 'Pagada').length} Facturas a Crédito · ${data.ferias.length} Ferias Perú`
      );
    });

    // Load current Production Orders from /assets/aistudio/OP_dfa6f221.json (OP.xlsx: OP 097 - OP 123)
    fetch('/assets/aistudio/OP_dfa6f221.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((rawJson: OpLibroPayload | null) => {
        if (!active || !rawJson) return;
        const normalizedOps = normalizeOpLibroPayload(rawJson);
        setCurrentOpsLibro(normalizedOps);
        if (rawJson.meta) {
          setCurrentOpsMeta(rawJson.meta);
        }
      })
      .catch(() => {
        // Ignore fetch errors in offline fallback
      });

    return () => {
      active = false;
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Persist SQLite mirror state
  useEffect(() => {
    localStorage.setItem('forjaerp_work_orders_v2', JSON.stringify(workOrders));
  }, [workOrders]);
  useEffect(() => {
    localStorage.setItem('forjaerp_inventory_v2', JSON.stringify(inventory));
  }, [inventory]);
  useEffect(() => {
    localStorage.setItem('forjaerp_quality_v2', JSON.stringify(qualityBatches));
  }, [qualityBatches]);
  useEffect(() => {
    localStorage.setItem('forjaerp_kardex_v2', JSON.stringify(kardex));
  }, [kardex]);
  useEffect(() => {
    localStorage.setItem('forjaerp_quotations_v1', JSON.stringify(forjaQuotations));
  }, [forjaQuotations]);
  useEffect(() => {
    localStorage.setItem('forjaerp_gentle_shell_agents_v1', JSON.stringify(gentleShellAgents));
  }, [gentleShellAgents]);

  // Push Notification helper (Win32 Shell_NotifyIconW NIF_INFO equivalent)
  const pushTrayNotification = (
    title: string,
    message: string,
    severity: 'warning' | 'info' | 'critical' = 'info',
    machineId?: string
  ) => {
    const now = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const item: TrayToastNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      message,
      timestamp: now,
      severity,
      machineId,
    };
    setTrayNotifications((prev) => [item, ...prev.slice(0, 4)]);
  };

  // Background PLC / SCADA Modbus TCP Goroutine Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      const nowTime = new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setClockString(nowTime.slice(0, 5));

      setMachines((prevMachines) =>
        prevMachines.map((m) => {
          if (m.state !== 'Operando') return m;
          const tempDelta = (Math.random() - 0.48) * 0.8;
          const nextTemp = Math.round((m.temperatureC + tempDelta) * 10) / 10;
          const nextPower = Math.round((m.powerKw + (Math.random() - 0.5) * 0.5) * 10) / 10;
          const nextPerf = Math.min(
            99.4,
            Math.max(82.0, Math.round((m.performance + (Math.random() - 0.49) * 0.4) * 10) / 10)
          );
          const nextOee = Math.round(((m.availability * nextPerf * m.qualityRate) / 10000) * 10) / 10;

          const updatedRegs = m.holdingRegisters.map((reg) => {
            if (reg.label.includes('Temp')) {
              return { ...reg, value: `${nextTemp.toFixed(1)} °C` };
            }
            return reg;
          });

          return {
            ...m,
            temperatureC: nextTemp,
            powerKw: nextPower,
            performance: nextPerf,
            oee: nextOee,
            lastHeartbeat: nowTime,
            holdingRegisters: updatedRegs,
          };
        })
      );
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Open Native Windows Save Dialog (comdlg32.dll GetSaveFileNameW)
  const openWindowsSaveDialog = (
    title: string,
    defaultFilename: string,
    fileTypeLabel: string,
    onConfirmSave: (finalFilename: string) => void
  ) => {
    setDialogFilenameInput(defaultFilename);
    setNativeFileDialog({
      isOpen: true,
      title,
      defaultFilename,
      folderPath: 'C:\\Users\\PlantaVES\\Documents\\ForjaERP\\Exportaciones',
      fileTypeLabel,
      onConfirmSave,
    });
  };

  // Export Filtered Ferias Peru to CSV via Windows Save Dialog
  const handleExportFeriasCsv = (filteredFerias: FeriaPeruRecord[]) => {
    openWindowsSaveDialog(
      'Exportar Agenda Ferial Perú a CSV / Excel (GetSaveFileNameW)',
      `Agenda_Ferial_Peru_${new Date().toISOString().slice(0, 10)}.csv`,
      'Archivo CSV compatible con Microsoft Excel (*.csv)',
      (filename) => {
        const headers = [
          'ID',
          'Evento',
          'Fechas_Dias',
          'Periodo',
          'Disponibilidad',
          'Ciudad',
          'Sede',
          'Sector',
          'Encaje',
          'Rol',
          'Estado',
          'Fecha_Verificada',
          'Organizador',
          'Objetivo',
          'Fuente',
        ];
        const rows = filteredFerias.map((f) =>
          [
            f.id,
            `"${(f.Evento || '').replace(/"/g, '""')}"`,
            `"${(f.Fechas_Dias || '').replace(/"/g, '""')}"`,
            `"${(f.Periodo || '').replace(/"/g, '""')}"`,
            `"${(f.Disponibilidad || '').replace(/"/g, '""')}"`,
            `"${(f.Ciudad || '').replace(/"/g, '""')}"`,
            `"${(f.Sede || '').replace(/"/g, '""')}"`,
            `"${(f.Sector || '').replace(/"/g, '""')}"`,
            f.Encaje,
            `"${(f.Rol || '').replace(/"/g, '""')}"`,
            `"${(f.Estado || '').replace(/"/g, '""')}"`,
            f.Fecha_Verificada,
            `"${(f.Organizador || '').replace(/"/g, '""')}"`,
            `"${(f.Objetivo || '').replace(/"/g, '""')}"`,
            `"${(f.Fuente || '').replace(/"/g, '""')}"`,
          ].join(',')
        );
        const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        triggerBrowserDownload(blob, filename);
        setStatusMessage(
          `Agenda Ferial Perú (${filteredFerias.length} eventos) exportada nativamente: ${filename}`
        );
      }
    );
  };

  // Export Facturación, Crédito & Cobranzas to CSV via Native Windows Save Dialog
  const handleExportFacturacionCsv = () => {
    openWindowsSaveDialog(
      'Guardar Reporte de Facturación, Crédito y Cobranzas SUNAT (GetSaveFileNameW)',
      `Facturacion_Y_Credito_Estrumetal_${new Date().toISOString().slice(0, 10)}.csv`,
      'Archivo CSV compatible con Microsoft Excel (*.csv)',
      (filename) => {
        const headers = [
          'Serie_Numero',
          'Cliente',
          'RUC',
          'Fecha_Emision',
          'Fecha_Vencimiento',
          'Fecha_Pago_Real',
          'Condicion_Credito',
          'Dias_Vencido_Hoy',
          'Dias_Demora_Pago',
          'Importe_Neto_PEN',
          'Monto_Pagado_PEN',
          'Saldo_Debe_PEN',
          'Estado',
          'Medio_Pago',
        ];
        const rows = facturasEmitidas.map((f) =>
          [
            f.serieNumero,
            `"${(f.razonSocial || '').replace(/"/g, '""')}"`,
            f.ruc || '',
            f.fechaEmision,
            f.fechaVencimiento,
            f.fechaPagoReal || '',
            `"${f.condicionCredito}"`,
            f.diasVencidoHoy,
            f.diasDemoraPago ?? '',
            f.importeNetoPEN.toFixed(2),
            f.montoPagadoPEN.toFixed(2),
            f.saldoDebePEN.toFixed(2),
            f.estado,
            `"${f.medioPago}"`,
          ].join(',')
        );
        const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        triggerBrowserDownload(blob, filename);
        setStatusMessage(
          `Reporte de Facturación y Cobranzas (${facturasEmitidas.length} comprobantes) exportado: ${filename}`
        );
      }
    );
  };

  // Emitir Factura Electrónica desde Cola de Pendientes
  const handleEmitirFacturaElectronica = (
    pendienteId: string,
    nuevaFactura: FacturaEmitidaRecord,
    condicionSeleccionada: string,
    diasCredito: number
  ) => {
    setFacturasPendientesEmitir((prev) => prev.filter((item) => item.id !== pendienteId));
    setFacturasEmitidas((prev) => [nuevaFactura, ...prev]);
    setClientesSunat((prev) =>
      prev.map((c) => {
        if (c.id !== nuevaFactura.clienteId) return c;
        const nuevoSaldo = c.Saldo_hist + nuevaFactura.saldoDebePEN;
        return {
          ...c,
          Facturas_n: c.Facturas_n + 1,
          Facturado_hist: c.Facturado_hist + nuevaFactura.importeNetoPEN,
          Facturado_anio: c.Facturado_anio + nuevaFactura.importeNetoPEN,
          Saldo_hist: nuevoSaldo,
          Saldo_anio: c.Saldo_anio + nuevaFactura.saldoDebePEN,
          Ultima_factura: Math.floor(Date.now() / 1000),
          Dias_sin_facturar: 0,
        };
      })
    );
    setStatusMessage(
      `Factura Electrónica ${nuevaFactura.serieNumero} emitida a ${nuevaFactura.razonSocial} (${condicionSeleccionada}, ${diasCredito}d) y guardada en SQLite local`
    );
    pushTrayNotification(
      `CPE Emitido: ${nuevaFactura.serieNumero}`,
      `${nuevaFactura.razonSocial} · Neto S/ ${nuevaFactura.importeNetoPEN.toLocaleString('es-PE', { minimumFractionDigits: 2 })} (${condicionSeleccionada}).`,
      'info'
    );
  };

  // Desbloquear RUC de Cliente para permitir Emisión Electrónica
  const handleDesbloquearRucCliente = (
    pendienteId: string,
    clienteId: number,
    nuevoRuc: string,
    nuevaRazonSocial: string,
    nuevaDireccion: string
  ) => {
    setFacturasPendientesEmitir((prev) =>
      prev.map((item) =>
        item.id === pendienteId || item.clienteId === clienteId
          ? {
              ...item,
              ruc: nuevoRuc,
              razonSocial: nuevaRazonSocial,
              puedeEmitir: true,
              bloqueoMotivo: '',
              alertaCredito: 'RUC y Domicilio Fiscal validados en SUNAT · Listo para emitir CPE.',
            }
          : item
      )
    );
    setClientesSunat((prev) =>
      prev.map((c) =>
        c.id === clienteId
          ? {
              ...c,
              RUC: nuevoRuc,
              Razon_social: nuevaRazonSocial,
              Direccion: nuevaDireccion,
              Avisos: c.Avisos.replace('sin RUC: no se le puede emitir', 'RUC validado'),
            }
          : c
      )
    );
    setStatusMessage(
      `RUC ${nuevoRuc} (${nuevaRazonSocial}) registrado en SQLite local · Facturación electrónica desbloqueada`
    );
  };

  // Emit or Re-emit Quotation via Background gentle-shell Agent + skill-forjaERP-EmitirCotizacion-v1
  const handleEmitQuotation = (
    draft: Omit<
      ForjaQuotationRecord,
      | 'id'
      | 'agentUid'
      | 'subtotalPEN'
      | 'igvPEN'
      | 'totalConIgvPEN'
      | 'estadoEmision'
      | 'partesGeneradas'
      | 'advertenciasSkill'
      | 'createdAt'
    >,
    reemitTargetQuoteId?: string,
    simulateErrorType?: SkillErrorType
  ) => {
    const isReemission = Boolean(reemitTargetQuoteId);
    const existingQuote = reemitTargetQuoteId
      ? forjaQuotations.find((q) => q.id === reemitTargetQuoteId)
      : undefined;

    const existingNums = forjaQuotations
      .filter((q) => q.id !== reemitTargetQuoteId)
      .map((q) => q.numero);

    const corrRes = resolveAvailableCorrelativo(draft.numero, existingNums, isReemission);
    const totals = calculateQuotationTotals(
      draft.modo,
      draft.items,
      draft.totalDescriptivo,
      draft.mostrar_igv
    );

    const geomDiag =
      draft.modo === 'tabla'
        ? computeTableGeometryAndDetailWarnings(draft.items)
        : { requiresFamilySplit: false, warnings: [] };

    const splitParts =
      draft.modo === 'tabla'
        ? splitItemsByFamilyForHeadless(
            draft.items,
            draft.concepto,
            corrRes.finalNumero,
            draft.cliente.nombre
          )
        : [
            {
              partIndex: 1,
              totalParts: 1,
              familyLabel: 'Descriptivo',
              concepto: draft.concepto,
              pdfFilename: `Cotizacion ${corrRes.finalNumero} - ${draft.cliente.nombre}${
                corrRes.versionSuffix ? ` ${corrRes.versionSuffix}` : ''
              }.pdf`,
              items: [],
              subtotalPEN: totals.subtotalPEN,
            },
          ];

    const warnings = [...geomDiag.warnings];
    if (corrRes.note) warnings.unshift(corrRes.note);

    const quoteId = existingQuote ? existingQuote.id : `cot-${Date.now()}`;
    const nowFormatted = new Date().toLocaleString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const provisionalQuote: ForjaQuotationRecord = {
      ...draft,
      id: quoteId,
      agentUid: existingQuote ? existingQuote.agentUid : '',
      numero: corrRes.finalNumero,
      numeroSolicitado: corrRes.wasChanged ? draft.numero : undefined,
      subtotalPEN: totals.subtotalPEN,
      igvPEN: totals.igvPEN,
      totalConIgvPEN: totals.totalConIgvPEN,
      estadoEmision: 'EN_PROCESO_AGENTE',
      partesGeneradas: splitParts.map((p) => p.pdfFilename),
      advertenciasSkill: warnings,
      versionSuffix: corrRes.versionSuffix,
      createdAt: existingQuote ? existingQuote.createdAt : nowFormatted,
    };

    const { updatedAgents, targetAgent } = createOrReuseAgentForQuotation(
      gentleShellAgents,
      provisionalQuote,
      isReemission
    );

    const finalEnqueuedQuote: ForjaQuotationRecord = {
      ...provisionalQuote,
      agentUid: targetAgent.uid,
    };

    setGentleShellAgents(updatedAgents);
    setForjaQuotations((prev) => {
      if (isReemission) {
        return prev.map((q) => (q.id === quoteId ? finalEnqueuedQuote : q));
      }
      return [finalEnqueuedQuote, ...prev];
    });

    setStatusMessage(
      isReemission
        ? `gentle-shell: Reemitiendo COT-${corrRes.finalNumero} sobre el mismo agente ${targetAgent.uid} (Ejecución #${targetAgent.runCount})`
        : `gentle-shell: Nuevo agente ${targetAgent.uid} creado para COT-${corrRes.finalNumero} (${draft.cliente.nombre})`
    );

    // Background execution completion (unless killed before finishing)
    window.setTimeout(() => {
      const doneTime = new Date().toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setGentleShellAgents((prevAgents) => {
        const currentAgent = prevAgents.find((a) => a.uid === targetAgent.uid);
        if (!currentAgent || currentAgent.status === 'MATADO') return prevAgents;

        if (simulateErrorType) {
          const errContract = buildSkillErrorContract(
            simulateErrorType,
            `PermissionError: No se pudo escribir el archivo PDF ni la alternativa v2 en disco.`,
            '5',
            corrRes.finalNumero,
            draft.cliente.nombre
          );
          return prevAgents.map((a) =>
            a.uid === targetAgent.uid
              ? {
                  ...a,
                  status: 'ERROR',
                  currentStep: 5,
                  stepLabel: `Error Tipo ${errContract.tipo} (${errContract.tipo_nombre}): dejó error-${corrRes.finalNumero}.json`,
                  lastActivityAt: doneTime,
                  errorContract: errContract,
                }
              : a
          );
        }

        return prevAgents.map((a) =>
          a.uid === targetAgent.uid
            ? {
                ...a,
                status: 'DORMIDO_IDLE',
                currentStep: 5,
                stepLabel: `Dormido (Idle) · PDF emitido OK (${splitParts.length} parte(s)) · Listo por si se reemite`,
                lastActivityAt: doneTime,
              }
            : a
        );
      });

      setForjaQuotations((prevQuotes) =>
        prevQuotes.map((q) => {
          if (q.id !== quoteId || q.estadoEmision === 'CANCELADA_KILL') return q;
          if (simulateErrorType) {
            const errContract = buildSkillErrorContract(
              simulateErrorType,
              `PermissionError: No se pudo escribir el archivo PDF ni la alternativa v2 en disco.`,
              '5',
              corrRes.finalNumero,
              draft.cliente.nombre
            );
            return {
              ...q,
              estadoEmision: 'ERROR_SKILL',
              errorContrato: errContract,
            };
          }
          return {
            ...q,
            estadoEmision:
              splitParts.length > 1
                ? 'EMITIDA_DIVIDIDA'
                : isReemission
                ? 'EMITIDA_V2'
                : 'EMITIDA_OK',
            errorContrato: undefined,
          };
        })
      );
    }, 900);
  };

  // Re-emit an existing quotation reusing the exact same gentle-shell agent UID
  const handleReemitExistingQuotation = (quotationId: string) => {
    const target = forjaQuotations.find((q) => q.id === quotationId);
    if (!target) return;
    handleEmitQuotation(
      {
        numero: target.numero,
        fecha: target.fecha,
        lugar: target.lugar,
        cliente: target.cliente,
        concepto: target.concepto,
        modo: target.modo,
        items: target.items,
        cuerpo: target.cuerpo,
        resumen: target.resumen,
        totalDescriptivo: target.totalDescriptivo,
        totalLabel: target.totalLabel,
        forma_pago: target.forma_pago,
        texto_pago: target.texto_pago,
        validez_dias: target.validez_dias,
        mostrar_igv: target.mostrar_igv,
        condiciones_extra: target.condiciones_extra,
        cierre: target.cierre,
        origen: target.origen,
        estadoComercial: target.estadoComercial,
        enviadaAFacturacion: target.enviadaAFacturacion,
      },
      target.id
    );
  };

  // Kill a single gentle-shell agent by UID
  const handleKillAgentByUid = (uid: string) => {
    const res = killAgentByUid(gentleShellAgents, forjaQuotations, uid);
    setGentleShellAgents(res.agents);
    setForjaQuotations(res.quotations);
    setStatusMessage(`Agente gentle-shell ${uid} terminado manualmente (Kill UID)`);
  };

  // Kill all gentle-shell agents
  const handleKillAllAgents = () => {
    const res = killAllAgents(gentleShellAgents, forjaQuotations);
    setGentleShellAgents(res.agents);
    setForjaQuotations(res.quotations);
    setStatusMessage(
      `Comando Kill All ejecutado: ${res.killedCount} agente(s) gentle-shell terminados y contexto liberado`
    );
  };

  // Send Accepted Quotation to Pre-Invoicing (Facturas Pendientes de Emitir SUNAT)
  const handleSendQuotationToPreInvoice = (cot: ForjaQuotationRecord) => {
    const matchedClient =
      clientesSunat.find(
        (c) =>
          c.id === cot.cliente.clienteId ||
          (cot.cliente.ruc && c.RUC === cot.cliente.ruc) ||
          c.Razon_social.toLowerCase() === cot.cliente.nombre.toLowerCase()
      ) || clientesSunat[0];

    const rucFinal = cot.cliente.ruc || matchedClient?.RUC || '';
    const tieneRuc = Boolean(rucFinal && rucFinal.trim().length >= 8);
    const total = cot.totalConIgvPEN;
    const detraccionPct = total >= 700 ? 10 : 0;
    const detraccionMonto = Math.round(total * (detraccionPct / 100) * 100) / 100;
    const neto = Math.round((total - detraccionMonto) * 100) / 100;

    const diasCredito = cot.forma_pago === 'credito30' ? 30 : 0;
    const condLabel =
      cot.forma_pago === 'credito30'
        ? 'Crédito a 30 días'
        : cot.forma_pago === '50_50'
        ? '50% adelanto / 50% contraentrega'
        : 'Contado contraentrega';

    const nuevaPendiente: FacturaPendienteEmitirRecord = {
      id: `pend-cot-${Date.now()}`,
      codigoOrdenCotiz: `COT-${cot.numero}`,
      clienteId: matchedClient ? matchedClient.id : 1,
      razonSocial: cot.cliente.nombre,
      ruc: rucFinal,
      conceptoProducto: cot.concepto,
      origen:
        cot.origen === 'Directa (Sin Costear)'
          ? 'Orden Entregada (Sin Cotizar)'
          : cot.origen === 'Horno Celindi'
          ? 'Servicio Horno Celindi'
          : 'Cotización Ganada',
      condicionPago: condLabel,
      diasCredito,
      porcentajeAdelanto: cot.forma_pago === '50_50' ? 50 : 0,
      adelantoRecibidoPEN: 0,
      subtotalPEN: cot.subtotalPEN,
      igvPEN: cot.igvPEN,
      totalFacturarPEN: total,
      detraccionPct,
      netoCobrarPEN: neto,
      fechacompromisoEntrega: cot.fecha,
      bloqueoMotivo: tieneRuc
        ? ''
        : 'SIN RUC VALIDADO EN SUNAT: Completa el RUC y dirección fiscal antes de emitir.',
      puedeEmitir: tieneRuc,
      alertaCredito:
        matchedClient && matchedClient.Vencido_hoy > 0
          ? `ALERTA CRÉDITO: Cliente debe S/ ${matchedClient.Vencido_hoy.toLocaleString('es-PE')} vencidos.`
          : 'Cliente sin deuda vencida registrada.',
      deudaVencidaClientePEN: matchedClient?.Vencido_hoy || 0,
    };

    setFacturasPendientesEmitir((prev) => [nuevaPendiente, ...prev]);
    setForjaQuotations((prev) =>
      prev.map((q) =>
        q.id === cot.id
          ? { ...q, estadoComercial: 'Aceptada', enviadaAFacturacion: true }
          : q
      )
    );
    setStatusMessage(
      `Cotización COT-${cot.numero} (${cot.cliente.nombre}) enviada a Facturas Pendientes de Emitir SUNAT`
    );
    pushTrayNotification(
      `Cotización Lista para Facturar: COT-${cot.numero}`,
      `${cot.cliente.nombre} · Total c/IGV S/ ${total.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`,
      'info'
    );
  };

  // Registrar Cobro / Pago de Factura a Crédito
  const handleRegistrarPagoFactura = (
    facturaId: string,
    montoPagado: number,
    fechaPago: string,
    medioPago: string,
    nroOperacion: string
  ) => {
    const target = facturasEmitidas.find((f) => f.id === facturaId);
    if (!target) return;

    const emisionMs = new Date(`${target.fechaEmision}T12:00:00Z`).getTime();
    const pagoMs = new Date(`${fechaPago}T12:00:00Z`).getTime();
    const diasDemora =
      !isNaN(emisionMs) && !isNaN(pagoMs)
        ? Math.max(0, Math.round((pagoMs - emisionMs) / (86400 * 1000)))
        : target.diasCreditoPactado + target.diasVencidoHoy;

    const nuevoSaldo = Math.max(0, Math.round((target.saldoDebePEN - montoPagado) * 100) / 100);
    const nuevoEstado: FacturaEmitidaRecord['estado'] =
      nuevoSaldo <= 0.05 ? 'Pagada' : 'Pago Parcial';

    setFacturasEmitidas((prev) =>
      prev.map((f) =>
        f.id === facturaId
          ? {
              ...f,
              montoPagadoPEN: Math.round((f.montoPagadoPEN + montoPagado) * 100) / 100,
              saldoDebePEN: nuevoSaldo,
              estado: nuevoEstado,
              fechaPagoReal: fechaPago,
              diasDemoraPago: diasDemora,
              diasVencidoHoy: nuevoSaldo <= 0.05 ? 0 : f.diasVencidoHoy,
              medioPago,
              nroOperacion,
            }
          : f
      )
    );

    setClientesSunat((prev) =>
      prev.map((c) => {
        if (c.id !== target.clienteId) return c;
        const nextVencido = Math.max(0, Math.round((c.Vencido_hoy - montoPagado) * 100) / 100);
        const nextSaldoHist = Math.max(0, Math.round((c.Saldo_hist - montoPagado) * 100) / 100);
        return {
          ...c,
          Vencido_hoy: nextVencido,
          Saldo_hist: nextSaldoHist,
          Ultimo_cobro: Math.floor(Date.now() / 1000),
          Semaforo: nextVencido <= 0.05 ? 'AL DIA' : 'VENCIDO',
          Estado_cuenta:
            nextVencido <= 0.05
              ? '🟢 al día S/ 0'
              : `🔴 vencido S/ ${nextVencido.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`,
        };
      })
    );

    setStatusMessage(
      `Cobro registrado en SQLite: ${target.serieNumero} (${target.razonSocial}) por S/ ${montoPagado.toLocaleString('es-PE', { minimumFractionDigits: 2 })} vía ${medioPago} (${nroOperacion})`
    );
    pushTrayNotification(
      `Pago Registrado: ${target.serieNumero}`,
      `S/ ${montoPagado.toLocaleString('es-PE', { minimumFractionDigits: 2 })} abonado por ${target.razonSocial} (Pagó en ${diasDemora} días).`,
      'info'
    );
  };

  // Trigger Export Active View to Excel / CSV
  const handleExportActiveViewExcel = () => {
    if (activeTab === 'ferias') {
      handleExportFeriasCsv(feriasList);
    } else if (activeTab === 'facturacion') {
      handleExportFacturacionCsv();
    } else if (activeTab === 'inventory') {
      openWindowsSaveDialog(
        'Guardar Reporte de Inventario Industrial (GetSaveFileNameW)',
        `Inventario_Estrumetal_${new Date().toISOString().slice(0, 10)}.csv`,
        'Archivo CSV compatible con Microsoft Excel (*.csv)',
        (filename) => {
          const blob = buildInventoryCsvBlob(inventory);
          triggerBrowserDownload(blob, filename);
          setStatusMessage(
            `Archivo exportado nativamente: C:\\Users\\PlantaVES\\Documents\\ForjaERP\\Exportaciones\\${filename}`
          );
        }
      );
    } else {
      openWindowsSaveDialog(
        'Guardar Órdenes de Producción MES (GetSaveFileNameW)',
        `Ordenes_Produccion_MES_${new Date().toISOString().slice(0, 10)}.csv`,
        'Libro de Datos Industrial CSV / Excel (*.csv)',
        (filename) => {
          const blob = buildWorkOrdersCsvBlob(workOrders);
          triggerBrowserDownload(blob, filename);
          setStatusMessage(
            `Órdenes exportadas nativamente: C:\\Users\\PlantaVES\\Documents\\ForjaERP\\Exportaciones\\${filename}`
          );
        }
      );
    }
  };

  // Trigger Local SQLite Backup
  const handleBackupSQLiteDatabase = () => {
    openWindowsSaveDialog(
      'Respaldar Base de Datos Local SQLite en Caliente (WAL Checkpoint)',
      `forja_factory_backup_${new Date().toISOString().slice(0, 10)}.sql`,
      'Volcado Transaccional SQLite (*.sql; *.sqlite)',
      (filename) => {
        const blob = buildSQLiteDumpBlob(workOrders, inventory, bomList, qualityBatches, kardex);
        triggerBrowserDownload(blob, filename);
        setStatusMessage(`Respaldo SQLite completado sin detener planta: ${filename}`);
        pushTrayNotification(
          'Respaldo SQLite Local Completado',
          `PRAGMA wal_checkpoint(FULL) ejecutado y guardado en ${filename}.`,
          'info'
        );
      }
    );
  };

  // Global Windows Keyboard Accelerators
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsMinimizedToTray(false);
        setIsNewOrderModalOpen(true);
        setStatusMessage('Atajo global Windows Ctrl+N: Crear Nueva Orden de Producción');
      } else if (e.ctrlKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsMinimizedToTray(false);
        handleExportActiveViewExcel();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsMinimizedToTray(false);
        const firstOrder = workOrders[0];
        if (firstOrder) {
          setPrintPreviewOrder(firstOrder);
          setStatusMessage(
            `Atajo global Windows Ctrl+P: Cola de Impresión / Etiqueta ZPL para ${firstOrder.code}`
          );
        }
      } else if (e.ctrlKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setIsMinimizedToTray(false);
        setActiveTab('zip_migrator');
        setStatusMessage('Atajo global Windows Ctrl+I: Importador de estructura .ZIP activado');
      } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setIsDarkMode((prev) => !prev);
        setStatusMessage(
          'Atajo global Windows Ctrl+D: Sincronización de tema Fluent Dark/Light conmutada'
        );
      } else if (e.ctrlKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleBackupSQLiteDatabase();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F5') {
        e.preventDefault();
        setStatusMessage(
          `Sondeo manual Modbus TCP / OPC-UA completado a las ${new Date().toLocaleTimeString('es-ES')}`
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Advance Production Lot (+10 units) with Automatic BOM Explosion & SQLite Kardex Transaction
  const handleAdvanceOrderProgress = (order: WorkOrder, deltaGood: number, deltaScrap: number = 0) => {
    const newProduced = Math.min(order.targetQty, order.producedQty + deltaGood);
    const actualDelta = newProduced - order.producedQty;
    if (actualDelta <= 0 && deltaScrap <= 0) return;

    const nextStatus: WorkOrderStatus =
      newProduced >= order.targetQty ? 'Control Calidad' : 'En Proceso';

    setWorkOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              producedQty: newProduced,
              scrapQty: o.scrapQty + deltaScrap,
              status: nextStatus,
            }
          : o
      )
    );

    const matchingBom = bomList.filter((b) => b.parentProductSku === order.productSku);
    const nowTimestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const totalProcessed = actualDelta + deltaScrap;

    if (matchingBom.length > 0) {
      const newMovements: KardexMovement[] = [];
      setInventory((prevInv) =>
        prevInv.map((item) => {
          const bomComp = matchingBom.find((b) => b.componentSku === item.sku);
          if (!bomComp) return item;
          const consumedQty =
            Math.round(
              totalProcessed * bomComp.qtyPerUnit * (1 + bomComp.scrapFactorPct / 100) * 100
            ) / 100;
          newMovements.push({
            id: `KDX-${Date.now().toString().slice(-4)}-${item.sku.slice(-2)}`,
            timestamp: nowTimestamp,
            sku: item.sku,
            itemName: item.name,
            type: 'SALIDA_PRODUCCION',
            quantity: -consumedQty,
            reference: order.code,
            operator: `Celda ${order.machineName}`,
          });
          return {
            ...item,
            stockCurrent: Math.max(0, Math.round((item.stockCurrent - consumedQty) * 100) / 100),
            updatedAt: nowTimestamp.slice(0, 16),
          };
        })
      );
      setKardex((prevK) => [...newMovements, ...prevK]);
    }

    setStatusMessage(
      `Transacción SQLite ACID: Orden ${order.code} avanzó +${actualDelta} pzs (${newProduced}/${order.targetQty}) · Materiales BOM descontados en Kardex`
    );
  };

  // Create New Work Order
  const handleCreateNewWorkOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const productObj = inventory.find((i) => i.sku === newOrderForm.productSku);
    const machineObj = machines.find((m) => m.id === newOrderForm.machineId);
    const nextNumber = 846 + workOrders.length;
    const code = `OP-2026-0${nextNumber}`;
    const batchCode = `LT-2611-E${workOrders.length + 12}`;

    const created: WorkOrder = {
      id: `wo-${Date.now()}`,
      code,
      productSku: newOrderForm.productSku,
      productName: productObj ? productObj.name : 'Producto Metálico Estrumetal',
      clientName: newOrderForm.clientName.trim() || 'Cliente Industrial Directo',
      machineId: newOrderForm.machineId,
      machineName: machineObj ? machineObj.code : 'SOLD-PUNTO-02',
      batchCode,
      targetQty: Number(newOrderForm.targetQty) || 100,
      producedQty: 0,
      scrapQty: 0,
      priority: newOrderForm.priority,
      status: 'En Proceso',
      dueDate: newOrderForm.dueDate,
    };

    setWorkOrders((prev) => [created, ...prev]);
    setIsNewOrderModalOpen(false);
    setStatusMessage(`Orden de Producción ${code} registrada en SQLite local (Lote ${batchCode})`);
    pushTrayNotification(
      `Nueva Orden Liberada: ${code}`,
      `Asignada a ${created.machineName} por ${created.targetQty} unid. (${created.productName}).`,
      'info'
    );
  };

  // Receive Stock Purchase
  const handleReceiveInventoryStock = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(stockReceiveForm.quantity) || 0;
    if (qty <= 0) return;
    const nowTimestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
    let targetName = stockReceiveForm.sku;

    setInventory((prev) =>
      prev.map((item) => {
        if (item.sku !== stockReceiveForm.sku) return item;
        targetName = item.name;
        return {
          ...item,
          stockCurrent: Math.round((item.stockCurrent + qty) * 100) / 100,
          updatedAt: nowTimestamp.slice(0, 16),
        };
      })
    );

    const kdx: KardexMovement = {
      id: `KDX-${Date.now().toString().slice(-4)}`,
      timestamp: nowTimestamp,
      sku: stockReceiveForm.sku,
      itemName: targetName,
      type: 'ENTRADA_COMPRA',
      quantity: qty,
      reference: stockReceiveForm.reference || 'OC-PLANTA-VES',
      operator: 'Almacén Recepción VES',
    };
    setKardex((prev) => [kdx, ...prev]);
    setIsStockReceiveModalOpen(false);
    setStatusMessage(`Entrada de almacén registrada en SQLite: +${qty} en ${stockReceiveForm.sku}`);
  };

  // Create Quality Batch Inspection
  const handleCreateQualityInspection = (e: React.FormEvent) => {
    e.preventDefault();
    const targetOrder = workOrders.find((o) => o.code === newQualityForm.orderCode) || workOrders[0];
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const batch: QualityBatch = {
      batchCode: targetOrder ? targetOrder.batchCode : `LT-2611-Q${qualityBatches.length + 1}`,
      orderCode: newQualityForm.orderCode,
      productName: targetOrder ? targetOrder.productName : 'Componente Metálico',
      inspector: newQualityForm.inspector,
      sampleSize: Number(newQualityForm.sampleSize) || 15,
      toleranceMeasured: Number(newQualityForm.toleranceMeasured) || 0.4,
      hardnessHrc: Number(newQualityForm.hardnessHrc) || 42.0,
      pressureBar: Number(newQualityForm.pressureBar) || 180,
      result: newQualityForm.result,
      notes: newQualityForm.notes,
      inspectedAt: nowStr,
    };

    setQualityBatches((prev) => [batch, ...prev]);
    if (newQualityForm.result === 'Aprobado' && targetOrder) {
      setWorkOrders((prev) =>
        prev.map((o) => (o.code === targetOrder.code ? { ...o, status: 'Completada' } : o))
      );
    }
    setIsNewQualityModalOpen(false);
    setStatusMessage(`Dictamen de Calidad registrado para lote ${batch.batchCode}: ${batch.result}`);
  };

  // Simulate PLC Alarm or Reset Machine State
  const handleSimulateMachineAlarm = (machineId: string) => {
    const target = machines.find((m) => m.id === machineId);
    if (!target) return;

    if (target.state === 'Alarma Parada') {
      setMachines((prev) =>
        prev.map((m) =>
          m.id === machineId
            ? {
                ...m,
                state: 'Operando',
                temperatureC: 58.0,
                alarmDescription: '',
              }
            : m
        )
      );
      setStatusMessage(`Alarma PLC rearmada en ${target.code} · Celda en operación normal`);
    } else {
      const alarmMsg =
        'Sobretemperatura en circuito de potencia (87.4 °C > límite 84.0 °C) · Parada de protección Modbus';
      setMachines((prev) =>
        prev.map((m) =>
          m.id === machineId
            ? {
                ...m,
                state: 'Alarma Parada',
                temperatureC: 87.4,
                cyclesPerMin: 0,
                alarmDescription: alarmMsg,
              }
            : m
        )
      );
      setStatusMessage(`ALARMA PLC ACTIVA en ${target.code}: ${alarmMsg}`);
      pushTrayNotification(
        `Alarma PLC: ${target.code}`,
        `${alarmMsg}. Haz clic para abrir la consola de telemetría.`,
        'critical',
        machineId
      );
    }
  };

  // Handle User .ZIP Upload
  const handleZipFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadedZipName(file.name);
      const { modules, generatedGoEntries, fileTreePaths } = await parseUploadedZipStructure(file);
      setImportedZipModules(modules);
      setUploadedZipFileTree(fileTreePaths);

      if (generatedGoEntries.length > 0) {
        setGoSourceFiles((prev) => {
          const baseOnly = prev.filter((f) => !f.isMigratedFromZip);
          return [...baseOnly, ...generatedGoEntries];
        });
        setSelectedGoFilePath(generatedGoEntries[0].path);
      }

      setStatusMessage(
        `Archivo ${file.name} analizado: ${fileTreePaths.length} archivos leídos y ${generatedGoEntries.length} paquetes Go + Gio UI generados`
      );
      pushTrayNotification(
        `Estructura .ZIP Integrada (${file.name})`,
        `Se detectaron ${modules.length} módulos/tablas y se agregaron al proyecto nativo en Go.`,
        'info'
      );
    } catch {
      setStatusMessage(`No se pudo descomprimir ${file.name}. Asegúrate de subir un archivo .ZIP válido.`);
    }
  };

  // Load Real Grist Structure into the .ZIP / Schema Migrator View
  const handleLoadSampleLegacyZipStructure = () => {
    const sampleModules: ImportedZipModule[] = [
      {
        id: 'grist-1',
        name: 'Costeo_Estrumetal.grist.sql',
        sourcePath: 'grist/Costeo_Estrumetal.sql',
        detectedType: 'Tabla SQL',
        symbols: [
          'Parametros',
          'Maquinas (14)',
          'Productos (39)',
          'Etapas',
          'Horas_maquina',
          'Materiales (9)',
          'Precios_material',
          'Clientes (38)',
          'Contactos',
        ],
        generatedGoFile: 'internal/storage/sqlite_repo.go',
        lineCount: 412,
        generatedGoCode: '',
      },
      {
        id: 'grist-2',
        name: 'Celindi_Industrial.grist.json',
        sourcePath: 'grist/Celindi_Industrial.json',
        detectedType: 'Módulo / Controlador',
        symbols: [
          'Calendario_Ferias (374)',
          'Pendientes (61)',
          'Prospectos_Mineria (30)',
          'Referencia_Modelo_Mercantil (33)',
        ],
        generatedGoFile: 'internal/ui/gio_app.go',
        lineCount: 385,
        generatedGoCode: '',
      },
      {
        id: 'grist-3',
        name: 'Cotizador_Horno_Pintura.json',
        sourcePath: 'grist/Celindi_Cotizador_Pintura.json',
        detectedType: 'Vista / UI',
        symbols: [
          'Param_pintura',
          'Costo_marginal_horneada (S/ 72.70)',
          'Precio_piso_horneada (S/ 320)',
          'Capacidad_libre_mes (81 horn.)',
        ],
        generatedGoFile: 'internal/domain/models.go',
        lineCount: 240,
        generatedGoCode: '',
      },
    ];

    setUploadedZipName('grist-exported-data.json + Calendario_Ferias.csv');
    setUploadedZipFileTree([
      'Costeo Estrumetal / Parametros (1 fila)',
      'Costeo Estrumetal / Maquinas (14 máquinas)',
      'Costeo Estrumetal / Productos (39 productos)',
      'Costeo Estrumetal / Etapas (118 registros HH)',
      'Costeo Estrumetal / Horas_maquina (98 registros)',
      'Costeo Estrumetal / Materiales & Precios_material (9 materiales PTP/Prodac)',
      'Costeo Estrumetal / Clientes & Contactos (38 clientes SUNAT)',
      'Celindi Industrial / Calendario_Ferias (374 eventos Perú)',
      'Celindi Industrial / Pendientes (61 tareas estratégicas)',
      'Celindi Industrial / Prospectos_Mineria (30 empresas)',
      'Celindi Industrial - Cotizador / Param_pintura (Horno 6.0x2.4x2.5m)',
    ]);
    setImportedZipModules(sampleModules);
    setStatusMessage(
      'Estructura completa de Grist (Costeo Estrumetal + Celindi Industrial + 374 Ferias) mapeada 1:1 a Go + SQLite'
    );
  };

  // Filtered Lists
  const filteredWorkOrders = useMemo(() => {
    return workOrders.filter((o) => {
      const matchesStatus = orderStatusFilter === 'Todos' || o.status === orderStatusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        o.code.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.productSku.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        o.batchCode.toLowerCase().includes(q) ||
        o.machineName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [workOrders, orderStatusFilter, searchQuery]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesCat =
        inventoryCategoryFilter === 'Todas' || item.category === inventoryCategoryFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        item.sku.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [inventory, inventoryCategoryFilter, searchQuery]);

  // Summary KPIs
  const kpiSummary = useMemo(() => {
    const activeOrders = workOrders.filter((o) => o.status === 'En Proceso').length;
    const lowStockCount = inventory.filter((i) => i.stockCurrent <= i.stockMin).length;
    const avgOee =
      Math.round(
        (machines.reduce((acc, m) => acc + m.oee, 0) / Math.max(1, machines.length)) * 10
      ) / 10;
    const alarmsCount = machines.filter((m) => m.state === 'Alarma Parada').length;
    return { activeOrders, lowStockCount, avgOee, alarmsCount };
  }, [workOrders, inventory, machines]);

  const activeGoFile = useMemo(() => {
    return goSourceFiles.find((f) => f.path === selectedGoFilePath) || goSourceFiles[0];
  }, [goSourceFiles, selectedGoFilePath]);

  const handleCopyGoCode = (file: GoSourceFileEntry) => {
    navigator.clipboard.writeText(file.content);
    setCopiedFilePath(file.path);
    setStatusMessage(`Código fuente Go copiado al portapapeles de Windows: ${file.path}`);
    setTimeout(() => setCopiedFilePath(null), 2000);
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col select-none bg-slate-200 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150"
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      {/* =====================================================================
          DESKTOP WORKSPACE AREA (Holds Native Window or Minimized Tray State)
         ===================================================================== */}
      <div
        className={`flex-1 flex flex-col overflow-hidden ${
          isMaximized
            ? 'p-0'
            : 'p-4 bg-gradient-to-br from-slate-300 via-slate-200 to-sky-100 dark:from-slate-950 dark:via-slate-900 dark:to-sky-950/40'
        }`}
      >
        {isMinimizedToTray ? (
          /* MINIMIZED TO WINDOWS 11 SYSTEM TRAY STATE (2ND PLANE EXECUTION) */
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-xl w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-sky-600 flex items-center justify-center text-white font-display font-bold">
                    FE
                  </div>
                  <div>
                    <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                      ForjaERP.exe ejecutándose en 2º Plano (System Tray)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Win32 Shell_NotifyIconW activo · Goroutines PLC Modbus TCP y SQLite WAL operando sin interfaz
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMinimizedToTray(false)}
                  className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0"
                >
                  Restaurar Ventana (SW_RESTORE)
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 rounded">
                  <div className="text-slate-500 dark:text-slate-400">OEE Planta VES</div>
                  <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {kpiSummary.avgOee.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 rounded">
                  <div className="text-slate-500 dark:text-slate-400">Agenda Ferial Perú</div>
                  <div className="text-lg font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {feriasList.length || 374} eventos
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 rounded">
                  <div className="text-slate-500 dark:text-slate-400">Último Sondeo PLC</div>
                  <div className="text-lg font-mono font-semibold tabular-nums text-sky-600 dark:text-sky-400 mt-0.5">
                    {machines[0]?.lastHeartbeat || 'Activo'}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span>Puedes probar disparar una alarma PLC para ver la notificación nativa del System Tray:</span>
                <button
                  onClick={() => handleSimulateMachineAlarm('M-01')}
                  className="px-3 py-1.5 bg-amber-600/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded hover:bg-amber-600/25 transition-colors font-medium whitespace-nowrap shrink-0"
                >
                  Simular Alarma PLC en 2º Plano
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ===================================================================
              NATIVE WINDOWS 11 APPLICATION WINDOW (Gio UI + Win32 Chrome)
             =================================================================== */
          <div
            className={`flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 ${
              isMaximized ? '' : 'rounded-lg shadow-2xl'
            }`}
          >
            {/* 1. WINDOWS 11 NATIVE TITLEBAR (DWM MICA) */}
            <div className="h-9 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between px-3 text-xs select-none shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-5 h-5 rounded bg-sky-600 flex items-center justify-center text-[11px] font-display font-bold text-white shrink-0">
                  FE
                </div>
                <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                  ForjaERP Industrial · Cía. Estrumetal S.A.C. & Celindi Industrial — Windows 11 Native
                </span>
                <span className="hidden md:inline text-slate-400 dark:text-slate-600">·</span>
                <span className="hidden md:inline font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Gio UI v0.8 Direct3D11 · %LOCALAPPDATA%\ForjaERP\forja_factory.sqlite (WAL)
                </span>
              </div>

              {/* Native Window Controls (Minimize to Tray, Maximize, Close to Tray) */}
              <div className="flex items-center shrink-0">
                <button
                  onClick={() => {
                    setIsMinimizedToTray(true);
                    pushTrayNotification(
                      'ForjaERP en Bandeja del Sistema',
                      'La aplicación sigue ejecutándose en segundo plano y recolectando telemetría PLC.',
                      'info'
                    );
                  }}
                  title="Minimizar a la Bandeja del Sistema (System Tray)"
                  className="h-8 px-3 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center gap-1.5 transition-colors"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Bandeja</span>
                </button>
                <button
                  onClick={() => setIsMaximized((prev) => !prev)}
                  title={isMaximized ? 'Restaurar tamaño de ventana' : 'Maximizar ventana'}
                  className="h-8 w-9 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center transition-colors"
                >
                  {isMaximized ? <Maximize2 className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => {
                    setIsMinimizedToTray(true);
                    pushTrayNotification(
                      'Protección de Planta Activa',
                      'Ventana oculta en System Tray para no interrumpir la captura Modbus TCP.',
                      'info'
                    );
                  }}
                  title="Ocultar en Bandeja del Sistema"
                  className="h-8 w-9 hover:bg-red-600 hover:text-white text-slate-600 dark:text-slate-400 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2. WIN32 NATIVE MENU BAR (user32.dll CreateMenu / AppendMenuW) */}
            <div
              className="h-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-2 text-xs shrink-0 relative z-30"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-0.5">
                {/* MENU: ARCHIVO */}
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === 'archivo' ? null : 'archivo')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      openMenuId === 'archivo'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="underline">A</span>rchivo
                  </button>
                  {openMenuId === 'archivo' && (
                    <div className="absolute left-0 top-full mt-0.5 w-72 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded shadow-xl py-1 z-50">
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setIsNewOrderModalOpen(true);
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Nueva Orden de Producción...</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+N</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('zip_migrator');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Importar Estructura .ZIP / Grist...</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+I</span>
                      </button>
                      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          handleExportActiveViewExcel();
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Exportar Vista a Excel / CSV...</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+E</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          if (workOrders[0]) setPrintPreviewOrder(workOrders[0]);
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Imprimir Hoja PDF / Etiqueta ZPL...</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+P</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          handleBackupSQLiteDatabase();
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Respaldar Base SQLite (WAL)...</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+B</span>
                      </button>
                      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          downloadCompleteGoProjectZip(goSourceFiles);
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between font-medium text-sky-600 dark:text-sky-400"
                      >
                        <span>Descargar Todo el Código Fuente Go (.ZIP)</span>
                        <span className="font-mono text-[11px]">.EXE</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* MENU: MODULOS */}
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === 'modulos' ? null : 'modulos')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      openMenuId === 'modulos'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="underline">M</span>ódulos ERP & Planta
                  </button>
                  {openMenuId === 'modulos' && (
                    <div className="absolute left-0 top-full mt-0.5 w-72 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded shadow-xl py-1 z-50">
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('ferias');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>01. Buscador de Ferias Perú (374)</span>
                        <span className="font-mono text-[11px] opacity-75">F1</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('costeo');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>02. Costeo Estrumetal & Horno Celindi</span>
                        <span className="font-mono text-[11px] opacity-75">F2</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('facturacion');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>03. Facturas por Emitir, Pagadas & Crédito</span>
                        <span className="font-mono text-[11px] opacity-75">F3</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('clientes');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>04. Clientes SUNAT & Planificación</span>
                        <span className="font-mono text-[11px] opacity-75">F4</span>
                      </button>
                      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('production');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>04. Órdenes de Producción (MES)</span>
                        <span className="font-mono text-[11px] opacity-75">F4</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('inventory');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>05. Almacén Alambres PTP/Prodac & BOM</span>
                        <span className="font-mono text-[11px] opacity-75">F6</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('plc');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>06. Telemetría Planta / PLC Modbus</span>
                        <span className="font-mono text-[11px] opacity-75">F7</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('quality');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>07. Control de Calidad & Lotes</span>
                        <span className="font-mono text-[11px] opacity-75">F8</span>
                      </button>
                      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('zip_migrator');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>08. Migrador Estructura .ZIP / Grist</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+I</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('go_source');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>09. Estudio Código Fuente Go</span>
                        <span className="font-mono text-[11px] opacity-75">F12</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* MENU: PLANTA / PLC */}
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === 'planta' ? null : 'planta')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      openMenuId === 'planta'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="underline">P</span>lanta VES
                  </button>
                  {openMenuId === 'planta' && (
                    <div className="absolute left-0 top-full mt-0.5 w-64 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded shadow-xl py-1 z-50">
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setActiveTab('plc');
                          setStatusMessage(
                            'Sondeo forzado de registros Holding Registers 40001-40035 completado'
                          );
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Forzar Sondeo Modbus TCP</span>
                        <span className="font-mono text-[11px] opacity-75">F5</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          handleSimulateMachineAlarm('M-01');
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Conmutar Alarma Láser Juggernaut</span>
                        <span className="font-mono text-[11px] opacity-75">Test</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* MENU: VENTANA */}
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === 'ventana' ? null : 'ventana')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      openMenuId === 'ventana'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="underline">V</span>entana
                  </button>
                  {openMenuId === 'ventana' && (
                    <div className="absolute left-0 top-full mt-0.5 w-72 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded shadow-xl py-1 z-50">
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setIsDarkMode((prev) => !prev);
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Alternar Tema Windows 11 Oscuro/Claro</span>
                        <span className="font-mono text-[11px] opacity-75">Ctrl+D</span>
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuId(null);
                          setIsMinimizedToTray(true);
                          pushTrayNotification(
                            'Ejecución en 2º Plano Activa',
                            'ForjaERP.exe minimizado a la Bandeja del Sistema de Windows 11.',
                            'info'
                          );
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-600 hover:text-white flex items-center justify-between"
                      >
                        <span>Minimizar a Bandeja del Sistema (Tray)</span>
                        <span className="font-mono text-[11px] opacity-75">Win32</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Native Action Strip on Right of Menu Bar */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAgentDebugModalOpen(true)}
                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 font-mono text-[11px]"
                  title="Abrir Vista de Debug independiente de Agentes gentle-shell (Vivos, Dormidos, Matar por UID o Matar Todos)"
                >
                  <Terminal className="w-3.5 h-3.5 text-sky-500" />
                  <span>
                    Debug gentle-shell (
                    {
                      gentleShellAgents.filter(
                        (a) => a.status === 'PROCESANDO' || a.status === 'DORMIDO_IDLE'
                      ).length
                    }{' '}
                    vivos)
                  </span>
                </button>
                <button
                  onClick={() => setIsDarkMode((prev) => !prev)}
                  className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  title="Sincronizar Tema Oscuro / Claro de Windows 11 (Ctrl+D)"
                >
                  {isDarkMode ? (
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-slate-700" />
                  )}
                  <span className="hidden sm:inline">{isDarkMode ? 'Fluent Dark' : 'Fluent Light'}</span>
                </button>
                <button
                  onClick={() => downloadCompleteGoProjectZip(goSourceFiles)}
                  className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Proyecto Go (.ZIP)</span>
                </button>
              </div>
            </div>

            {/* 3. TOP COMMAND TOOLBAR (Contextual Breadcrumb + Search + Primary Actions) */}
            <header className="h-12 bg-slate-100/80 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                  {activeTab === 'ferias' && '01. Buscador de Ferias — Agenda Ferial Perú (374 Eventos)'}
                  {activeTab === 'costeo' &&
                    '02. Costeo Cía. Estrumetal S.A.C. (39 Prod) & Cotizador Horno Celindi'}
                  {activeTab === 'facturacion' &&
                    '03. Facturas Pendientes de Emitir, Facturas Pagadas y Control de Crédito SUNAT'}
                  {activeTab === 'clientes' &&
                    '04. Clientes SUNAT (38), Planificación Celindi (61) & Minería (30)'}
                  {activeTab === 'production' && '05. Órdenes de Producción (MES Planta VES)'}
                  {activeTab === 'inventory' && '06. Almacén de Alambres PTP / Prodac & Explosión BOM'}
                  {activeTab === 'plc' && '07. Telemetría de Planta & PLC (Modbus TCP)'}
                  {activeTab === 'quality' && '08. Control de Calidad & Trazabilidad por Lote'}
                  {activeTab === 'zip_migrator' && '09. Importador y Adaptador 1:1 de Estructura .ZIP / Grist'}
                  {activeTab === 'go_source' && '10. Código Fuente 100% Go Puro (Gio UI + Win32 + SQLite)'}
                </span>
                <span className="hidden xl:inline text-slate-400 dark:text-slate-600">·</span>
                <div className="hidden xl:flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  <span>Pozo Planta: S/ 46,093/mes</span>
                  <span>·</span>
                  <span>Horno Celindi: S/ 72.70/horn.</span>
                  <span>·</span>
                  <span>Ferias Perú: {feriasList.length || 374}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(activeTab === 'production' || activeTab === 'inventory') && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar código, lote, SKU (Ctrl+F)..."
                      className="w-56 lg:w-64 pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}

                <button
                  onClick={handleExportActiveViewExcel}
                  className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Exportar Excel/CSV (Ctrl+E)</span>
                </button>

                <button
                  onClick={() => setIsNewOrderModalOpen(true)}
                  className="px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva Orden (Ctrl+N)</span>
                </button>
              </div>
            </header>

            {/* 4. MAIN WORKSPACE: LEFT SIDEBAR (256px) + HIGH-DENSITY VIEWPORT */}
            <div className="flex-1 flex overflow-hidden">
              {/* Left Navigation Sidebar */}
              <aside className="w-64 bg-slate-100/60 dark:bg-slate-950/60 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between p-2.5 shrink-0 overflow-y-auto">
                <div className="space-y-1">
                  <div className="px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Planificación, Costeo & Cobranza
                  </div>
                  {[
                    {
                      id: 'ferias',
                      label: '01. Buscador de Ferias Perú',
                      icon: Calendar,
                      count: feriasList.length || 374,
                    },
                    {
                      id: 'costeo',
                      label: '02. Costeo & Horno Celindi',
                      icon: Calculator,
                      count: productosEstrumetal.length || 39,
                    },
                    {
                      id: 'facturacion',
                      label: '03. Facturas, Crédito & Pagos',
                      icon: Receipt,
                      count:
                        (facturasPendientesEmitir.length || 12) +
                        (facturasEmitidas.filter((f) => f.estado !== 'Pagada').length || 88),
                    },
                    {
                      id: 'clientes',
                      label: '04. Clientes SUNAT & Tareas',
                      icon: Building2,
                      count: (clientesSunat.length || 38) + (pendientesCelindi.length || 61),
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as ModuleTab)}
                        className={`w-full px-3 py-2 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                          isActive
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}

                  <div className="pt-2 pb-1 px-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Ejecución de Planta (MES & Go)
                  </div>
                  {[
                    {
                      id: 'production',
                      label: '05. Órdenes Producción',
                      icon: Layers,
                      count: currentOpsLibro.length || 25,
                    },
                    {
                      id: 'inventory',
                      label: '06. Almacén & BOM',
                      icon: Package,
                      count: inventory.length,
                    },
                    {
                      id: 'plc',
                      label: '07. Planta / PLC Modbus',
                      icon: Cpu,
                      count: machines.length,
                      alert: kpiSummary.alarmsCount > 0,
                    },
                    {
                      id: 'quality',
                      label: '08. Calidad & Lotes',
                      icon: ClipboardCheck,
                      count: qualityBatches.length,
                    },
                    {
                      id: 'zip_migrator',
                      label: '09. Estructura .ZIP / Grist',
                      icon: FolderArchive,
                      count: importedZipModules.length || 11,
                    },
                    {
                      id: 'go_source',
                      label: '10. Código Fuente Go',
                      icon: Code2,
                      count: goSourceFiles.length,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as ModuleTab)}
                        className={`w-full px-3 py-2 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                          isActive
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive
                              ? 'text-sky-100'
                              : item.alert
                              ? 'text-red-600 dark:text-red-400 font-bold'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Native Windows Architecture Card in Sidebar Bottom */}
                <div className="mt-3 p-3 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-200 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-sky-500" />
                      <span>SQLite Local WAL</span>
                    </span>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      Sin Servidor
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Estrumetal + Celindi + 374 Ferias integrados en <span className="font-mono">forja_factory.sqlite</span>.
                  </p>
                  <button
                    onClick={handleBackupSQLiteDatabase}
                    className="w-full py-1.5 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Crear Respaldo SQLite (Ctrl+B)</span>
                  </button>
                </div>
              </aside>

              {/* Main Module Viewport */}
              <main className="flex-1 overflow-y-auto p-4 bg-white dark:bg-slate-900">
                {/* ===============================================================
                    MODULE 01: BUSCADOR DE FERIAS — AGENDA FERIAL PERU (374 EVENTOS)
                   =============================================================== */}
                {activeTab === 'ferias' && (
                  <FeriasPeruFinder
                    ferias={feriasList}
                    onUpdateFeria={(updated) => {
                      setFeriasList((prev) =>
                        prev.map((item) => (item.id === updated.id ? updated : item))
                      );
                      setStatusMessage(
                        `Feria #${updated.id} (${updated.Evento}) actualizada en SQLite local: Rol=${updated.Rol || 'Sin rol'} · Encaje=${updated.Encaje}`
                      );
                    }}
                    onAddFeria={(created) => {
                      setFeriasList((prev) => [created, ...prev]);
                      setStatusMessage(
                        `Nueva feria "${created.Evento}" agregada a Calendario_Ferias en SQLite local`
                      );
                    }}
                    onExportCsv={handleExportFeriasCsv}
                  />
                )}

                {/* ===============================================================
                    MODULE 02: COSTEO ESTRUMETAL (39 PROD) & COTIZADOR HORNO CELINDI
                   =============================================================== */}
                {activeTab === 'costeo' && (
                  <CosteoEstrumetalPanel
                    parametros={parametrosPlanta}
                    onUpdateParametros={setParametrosPlanta}
                    productos={productosEstrumetal}
                    maquinas={maquinasEstrumetal}
                    onUpdateMaquinas={setMaquinasEstrumetal}
                    etapas={etapasEstrumetal}
                    horasMaquina={horasMaquinaEstrumetal}
                    materiales={materialesEstrumetal}
                    paramPintura={paramPintura}
                    clientes={clientesSunat}
                    quotations={forjaQuotations}
                    onEmitQuotation={handleEmitQuotation}
                    onReemitExistingQuotation={handleReemitExistingQuotation}
                    onUpdateCommercialStatus={(quoteId, newStatus) =>
                      setForjaQuotations((prev) =>
                        prev.map((q) =>
                          q.id === quoteId ? { ...q, estadoComercial: newStatus } : q
                        )
                      )
                    }
                    onSendQuotationToPreInvoice={handleSendQuotationToPreInvoice}
                  />
                )}

                {/* ===============================================================
                    MODULE 03: FACTURAS PENDIENTES DE EMITIR, PAGADAS & CREDITO SUNAT
                   =============================================================== */}
                {activeTab === 'facturacion' && (
                  <FacturacionYCreditoPanel
                    clientes={clientesSunat}
                    condicionesPago={condicionesPago}
                    facturasPendientes={facturasPendientesEmitir}
                    facturasEmitidas={facturasEmitidas}
                    onEmitirFactura={handleEmitirFacturaElectronica}
                    onCrearPreFactura={(nueva) => {
                      setFacturasPendientesEmitir((prev) => [nueva, ...prev]);
                      setStatusMessage(
                        `Orden ${nueva.codigoOrdenCotiz} (${nueva.razonSocial}) agregada a la cola de facturas pendientes de emitir`
                      );
                    }}
                    onDesbloquearRucCliente={handleDesbloquearRucCliente}
                    onRegistrarPagoFactura={handleRegistrarPagoFactura}
                    onExportCsv={handleExportFacturacionCsv}
                  />
                )}

                {/* ===============================================================
                    MODULE 04: CLIENTES SUNAT (38), PENDIENTES CELINDI (61) & MINERIA
                   =============================================================== */}
                {activeTab === 'clientes' && (
                  <ClientesYPlanificacionPanel
                    clientes={clientesSunat}
                    contactos={contactosSunat}
                    pendientes={pendientesCelindi}
                    prospectos={prospectosMineria}
                    onOpenFacturacion={() => setActiveTab('facturacion')}
                    onUpdatePendiente={(updated) => {
                      setPendientesCelindi((prev) =>
                        prev.map((p) => (p.id === updated.id ? updated : p))
                      );
                      setStatusMessage(
                        `Tarea #${updated.id} actualizada en SQLite local: Estado = ${updated.Estado}`
                      );
                    }}
                  />
                )}

                {/* ===============================================================
                    MODULE 05: ORDENES DE PRODUCCION ACTUALES (OP 097 - OP 123) + TAREO HH + PLANILLA 15 OPERARIOS REMYPE
                   =============================================================== */}
                {activeTab === 'production' && (
                  <OrdenesProduccionYPlanillaPanel
                    currentOps={currentOpsLibro}
                    numeracionFaltante={currentOpsMeta.numeracion_faltante}
                    onChangeCurrentOps={setCurrentOpsLibro}
                  />
                )}

                {/* ===============================================================
                    MODULE 05: INVENTARIO INDUSTRIAL, ALMACEN & EXPLOSION BOM
                   =============================================================== */}
                {activeTab === 'inventory' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded">
                        <button
                          onClick={() => setInventorySubTab('stock')}
                          className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                            inventorySubTab === 'stock'
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Existencias de Almacén ({inventory.length})
                        </button>
                        <button
                          onClick={() => setInventorySubTab('bom')}
                          className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                            inventorySubTab === 'bom'
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Explosión de Materiales (BOM)
                        </button>
                        <button
                          onClick={() => setInventorySubTab('kardex')}
                          className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                            inventorySubTab === 'kardex'
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Kardex Transaccional SQLite ({kardex.length})
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {inventorySubTab === 'stock' && (
                          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded">
                            {['Todas', 'Materia Prima', 'Subensamble', 'Producto Terminado'].map(
                              (cat) => (
                                <button
                                  key={cat}
                                  onClick={() => setInventoryCategoryFilter(cat)}
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                                    inventoryCategoryFilter === cat
                                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                                      : 'text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  {cat}
                                </button>
                              )
                            )}
                          </div>
                        )}
                        <button
                          onClick={() => setIsStockReceiveModalOpen(true)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Registrar Recepción de Almacén</span>
                        </button>
                      </div>
                    </div>

                    {inventorySubTab === 'stock' && (
                      <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                              <th className="py-2.5 px-3 font-semibold">SKU</th>
                              <th className="py-2.5 px-3 font-semibold">Descripción Técnica</th>
                              <th className="py-2.5 px-3 font-semibold">Categoría · Ubicación</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Stock Actual</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Punto Reorden</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Precio / Costo (S/)</th>
                              <th className="py-2.5 px-3 font-semibold">Estado Almacén</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {filteredInventory.map((item) => {
                              const isLow = item.stockCurrent <= item.stockMin;
                              return (
                                <tr
                                  key={item.sku}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                >
                                  <td className="py-2.5 px-3 font-mono font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                                    {item.sku}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <div className="font-medium text-slate-900 dark:text-slate-100">
                                      {item.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      Proveedor: {item.supplier} · Actualizado: {item.updatedAt}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {item.category} · <span className="font-mono">{item.location}</span>
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                                    {item.stockCurrent.toFixed(2)} {item.unit}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                                    {item.stockMin.toFixed(2)} {item.unit}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                    S/ {item.unitCostUsd.toFixed(2)}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    {isLow ? (
                                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                        <AlertTriangle className="w-3.5 h-3.5" />
                                        <span>Stock Bajo (Reordenar)</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Nivel Óptimo</span>
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {inventorySubTab === 'bom' && (
                      <div className="space-y-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                              Simulador de Explosión de Materiales (MRP / BOM Estrumetal)
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Calcula la necesidad neta de alambre/varilla y verifica disponibilidad inmediata en el almacén SQLite local.
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <select
                              value={bomCalculatorProductSku}
                              onChange={(e) => setBomCalculatorProductSku(e.target.value)}
                              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-medium"
                            >
                              <option value="PT-BAR-300">PT-BAR-300 · BARANDILLA 300 (Defensa GD)</option>
                              <option value="PT-CAN-CHK">PT-CAN-CHK · CANASTILLA DE CHECKOUT</option>
                              <option value="PT-MAQ-PRODAC">PT-MAQ-PRODAC · JAULAS AVÍCOLAS BC GD3</option>
                            </select>
                            <div className="flex items-center gap-1.5 text-xs">
                              <span>Lote a fabricar:</span>
                              <input
                                type="number"
                                min={1}
                                value={bomCalculatorQty}
                                onChange={(e) =>
                                  setBomCalculatorQty(Math.max(1, Number(e.target.value)))
                                }
                                className="w-24 px-2.5 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                              />
                              <span>unid.</span>
                            </div>
                          </div>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                                <th className="py-2.5 px-3 font-semibold">Producto Padre</th>
                                <th className="py-2.5 px-3 font-semibold">Componente / Materia Prima</th>
                                <th className="py-2.5 px-3 font-semibold text-right">Cant. por Unidad</th>
                                <th className="py-2.5 px-3 font-semibold text-right">Factor Merma</th>
                                <th className="py-2.5 px-3 font-semibold text-right">
                                  Requerido ({bomCalculatorQty} pzs)
                                </th>
                                <th className="py-2.5 px-3 font-semibold text-right">
                                  Disponible en Almacén
                                </th>
                                <th className="py-2.5 px-3 font-semibold">Factibilidad</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {bomList
                                .filter((b) => b.parentProductSku === bomCalculatorProductSku)
                                .map((b) => {
                                  const stockItem = inventory.find((i) => i.sku === b.componentSku);
                                  const available = stockItem ? stockItem.stockCurrent : 0;
                                  const requiredTotal =
                                    bomCalculatorQty * b.qtyPerUnit * (1 + b.scrapFactorPct / 100);
                                  const enough = available >= requiredTotal;
                                  return (
                                    <tr key={`${b.parentProductSku}-${b.componentSku}`}>
                                      <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">
                                        {b.parentProductSku}
                                      </td>
                                      <td className="py-2.5 px-3">
                                        <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                                          {b.componentSku}
                                        </span>{' '}
                                        · {b.componentName}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                        {b.qtyPerUnit.toFixed(3)} {b.unit}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                        {b.scrapFactorPct.toFixed(1)}%
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                                        {requiredTotal.toFixed(2)} {b.unit}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                        {available.toFixed(2)} {b.unit}
                                      </td>
                                      <td className="py-2.5 px-3">
                                        {enough ? (
                                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                            Stock Suficiente
                                          </span>
                                        ) : (
                                          <span className="text-red-600 dark:text-red-400 font-medium">
                                            Faltan {(requiredTotal - available).toFixed(2)} {b.unit}
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {inventorySubTab === 'kardex' && (
                      <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                              <th className="py-2.5 px-3 font-semibold">ID Movimiento</th>
                              <th className="py-2.5 px-3 font-semibold">Fecha / Hora</th>
                              <th className="py-2.5 px-3 font-semibold">SKU · Artículo</th>
                              <th className="py-2.5 px-3 font-semibold">Tipo Operación</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Cantidad</th>
                              <th className="py-2.5 px-3 font-semibold">Documento Referencia</th>
                              <th className="py-2.5 px-3 font-semibold">Operador / Celda</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {kardex.map((k) => (
                              <tr key={k.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">
                                  {k.id}
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                  {k.timestamp}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                                    {k.sku}
                                  </span>{' '}
                                  · {k.itemName}
                                </td>
                                <td className="py-2.5 px-3 font-mono">{k.type}</td>
                                <td
                                  className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                                    k.quantity >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {k.quantity > 0 ? `+${k.quantity.toFixed(2)}` : k.quantity.toFixed(2)}
                                </td>
                                <td className="py-2.5 px-3 font-mono">{k.reference}</td>
                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                  {k.operator}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* ===============================================================
                    MODULE 06: TELEMETRIA DE PLANTA & PLC (MODBUS TCP / OPC-UA)
                   =============================================================== */}
                {activeTab === 'plc' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                          Adquisición de Datos en Tiempo Real (Goroutines Go · Planta Estrumetal & Horno Celindi)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Sondeo continuo cada 2.0 segundos. Cuando la aplicación se minimiza a la Bandeja del Sistema, el colector dispara notificaciones nativas de Windows ante paradas.
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          setStatusMessage(
                            `Sondeo manual de registros PLC completado (${new Date().toLocaleTimeString('es-ES')})`
                          )
                        }
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium rounded flex items-center gap-1.5 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Sondear Registros Ahora (F5)</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {machines.map((m) => {
                        const isAlarm = m.state === 'Alarma Parada';
                        const isSetup = m.state === 'Cambio de Molde';
                        return (
                          <div
                            key={m.id}
                            className={`p-4 rounded border transition-colors ${
                              isAlarm
                                ? 'bg-red-950/10 dark:bg-red-950/20 border-red-500/60'
                                : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                                    {m.code}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span
                                    className={`text-xs font-semibold ${
                                      isAlarm
                                        ? 'text-red-600 dark:text-red-400'
                                        : isSetup
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    {m.state}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                  {m.name}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                  {m.lineArea} · {m.protocol} ({m.endpointAddress}) · Heartbeat:{' '}
                                  {m.lastHeartbeat}
                                </div>
                              </div>

                              <button
                                onClick={() => handleSimulateMachineAlarm(m.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                                  isAlarm
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                    : 'bg-red-600/15 hover:bg-red-600/25 text-red-700 dark:text-red-300 border border-red-500/30'
                                }`}
                              >
                                {isAlarm ? 'Rearmar PLC (Reset)' : 'Simular Alarma Parada'}
                              </button>
                            </div>

                            {m.alarmDescription && (
                              <div className="mt-3 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{m.alarmDescription}</span>
                              </div>
                            )}

                            <div className="grid grid-cols-4 gap-2 mt-3 text-xs font-mono tabular-nums">
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                                <div className="text-[10px] font-sans text-slate-500">OEE Global</div>
                                <div className="text-sm font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                                  {m.oee.toFixed(1)}%
                                </div>
                              </div>
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                                <div className="text-[10px] font-sans text-slate-500">Temperatura</div>
                                <div
                                  className={`text-sm font-bold mt-0.5 ${
                                    m.temperatureC > 220
                                      ? 'text-red-600 dark:text-red-400'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {m.temperatureC.toFixed(1)} °C
                                </div>
                              </div>
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                                <div className="text-[10px] font-sans text-slate-500">Cadencia</div>
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                                  {m.cyclesPerMin.toFixed(1)} c/min
                                </div>
                              </div>
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                                <div className="text-[10px] font-sans text-slate-500">Potencia Activa</div>
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                                  {m.powerKw.toFixed(1)} kW
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                                Parámetros Operativos y Costeo Hora-Máquina (Orden Activa: {m.activeOrderCode})
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono tabular-nums">
                                {m.holdingRegisters.map((reg) => (
                                  <div
                                    key={reg.address}
                                    className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between"
                                  >
                                    <span className="text-slate-500">
                                      [{reg.address}] {reg.label}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                                      {reg.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ===============================================================
                    MODULE 07: CONTROL DE CALIDAD & TRAZABILIDAD DE LOTES
                   =============================================================== */}
                {activeTab === 'quality' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                          Inspección Metrológica, Soldadura y Adherencia de Pintura por Lote
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Liberación de lotes vinculada a las órdenes de fabricación de Estrumetal y al horno electrostático de Celindi.
                        </p>
                      </div>
                      <button
                        onClick={() => setIsNewQualityModalOpen(true)}
                        className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Registrar Inspección de Lote</span>
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                            <th className="py-2.5 px-3 font-semibold">Código Lote</th>
                            <th className="py-2.5 px-3 font-semibold">Orden · Producto</th>
                            <th className="py-2.5 px-3 font-semibold">Inspector</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Muestra</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Desviación</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Dureza / Temp</th>
                            <th className="py-2.5 px-3 font-semibold">Dictamen</th>
                            <th className="py-2.5 px-3 font-semibold">Observaciones Técnicas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {qualityBatches.map((qb) => (
                            <tr key={qb.batchCode} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 px-3 font-mono font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                                {qb.batchCode}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="font-mono font-medium">{qb.orderCode}</span> ·{' '}
                                {qb.productName}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">{qb.inspector}</td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                {qb.sampleSize} pzs
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                ±{qb.toleranceMeasured.toFixed(2)} mm
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                {qb.hardnessHrc.toFixed(1)} HRC · {qb.pressureBar} °C
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    qb.result === 'Aprobado'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : qb.result === 'Cuarentena'
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-red-600 dark:text-red-400'
                                  }`}
                                >
                                  {qb.result}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{qb.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ===============================================================
                    MODULE 08: IMPORTADOR Y ADAPTADOR 1:1 DE ESTRUCTURA .ZIP / GRIST
                   =============================================================== */}
                {activeTab === 'zip_migrator' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded flex flex-wrap items-center justify-between gap-4">
                      <div className="max-w-2xl">
                        <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                          Ingesta y Adaptación 1:1 de tus Datos de Grist y Estructura de Fábrica (.ZIP / .JSON / .CSV)
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Tus documentos de Grist (<span className="font-mono">Costeo Estrumetal</span>,{' '}
                          <span className="font-mono">Celindi Industrial</span>,{' '}
                          <span className="font-mono">Cotizador de Pintura</span> y{' '}
                          <span className="font-mono">Calendario_Ferias.csv</span>) ya están integrados nativamente en los módulos 01, 02 y 03 y en el código Go + SQLite. También puedes subir cualquier <span className="font-mono">.zip</span> adicional aquí.
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <input
                          ref={zipInputRef}
                          type="file"
                          accept=".zip"
                          onChange={handleZipFileUpload}
                          className="hidden"
                        />
                        <button
                          onClick={handleLoadSampleLegacyZipStructure}
                          className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
                          <span>Ver Mapeo Grist → Go + SQLite</span>
                        </button>
                        <button
                          onClick={() => zipInputRef.current?.click()}
                          className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Subir otro Archivo .ZIP...</span>
                        </button>
                      </div>
                    </div>

                    {importedZipModules.length === 0 ? (
                      <div
                        onClick={handleLoadSampleLegacyZipStructure}
                        className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-500 rounded-lg p-10 text-center cursor-pointer transition-colors"
                      >
                        <FolderArchive className="w-10 h-10 text-sky-500 mx-auto mb-3" />
                        <div className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                          Haz clic aquí para inspeccionar el mapeo 1:1 de tus tablas de Grist a Go + SQLite o subir un archivo .ZIP
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
                          Incluye las 11 tablas reales: <span className="font-mono">Parametros</span>,{' '}
                          <span className="font-mono">Maquinas</span>,{' '}
                          <span className="font-mono">Productos</span>,{' '}
                          <span className="font-mono">Etapas</span>,{' '}
                          <span className="font-mono">Horas_maquina</span>,{' '}
                          <span className="font-mono">Materiales</span>,{' '}
                          <span className="font-mono">Clientes</span>,{' '}
                          <span className="font-mono">Calendario_Ferias</span>,{' '}
                          <span className="font-mono">Pendientes</span>,{' '}
                          <span className="font-mono">Prospectos_Mineria</span> y{' '}
                          <span className="font-mono">Param_pintura</span>.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-1 border border-slate-200 dark:border-slate-800 rounded p-3 bg-slate-50/50 dark:bg-slate-950/40">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <span>Tablas Leídas: {uploadedZipName}</span>
                            <span className="font-mono text-[11px] text-sky-500">
                              {uploadedZipFileTree.length} tablas
                            </span>
                          </div>
                          <div className="mt-2 space-y-1 max-h-96 overflow-y-auto font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            {uploadedZipFileTree.map((path) => (
                              <div
                                key={path}
                                className="py-1 px-2 rounded hover:bg-slate-200/60 dark:hover:bg-slate-800/60 truncate"
                              >
                                {path}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="lg:col-span-2 border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
                          <div className="bg-slate-100 dark:bg-slate-800/80 px-3 py-2 text-xs font-semibold flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                            <span>Módulos y Tablas Convertidos a Paquetes Go + Gio UI</span>
                            <button
                              onClick={() => setActiveTab('go_source')}
                              className="text-sky-600 dark:text-sky-400 hover:underline font-medium"
                            >
                              Ver en Estudio de Código Go →
                            </button>
                          </div>
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                                <th className="py-2 px-3">Documento Origen</th>
                                <th className="py-2 px-3">Tipo</th>
                                <th className="py-2 px-3">Entidades / Tablas Detectadas</th>
                                <th className="py-2 px-3">Paquete Go Generado</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {importedZipModules.map((mod) => (
                                <tr key={mod.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                  <td className="py-2.5 px-3 font-mono text-[11px]">{mod.sourcePath}</td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">{mod.detectedType}</td>
                                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                                    {mod.symbols.join(' · ')}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <button
                                      onClick={() => {
                                        setSelectedGoFilePath(mod.generatedGoFile);
                                        setActiveTab('go_source');
                                      }}
                                      className="font-mono text-[11px] text-sky-600 dark:text-sky-400 hover:underline"
                                    >
                                      {mod.generatedGoFile}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ===============================================================
                    MODULE 09: ESTUDIO DE CODIGO FUENTE 100% GO PURO (GIO UI + WIN32)
                   =============================================================== */}
                {activeTab === 'go_source' && (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                          Repositorio Completo en Go Puro (`forjaerp.local/windows-native`)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Incluye todos los paquetes `.go` (con `Costeo Estrumetal`, `Cotizador Horno Celindi` y `Buscador de Ferias Perú`), `go.mod`, manifiesto High-DPI de Windows 11 y `build_windows.bat` para compilar `ForjaERP.exe`.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCopyGoCode(activeGoFile)}
                          className="px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>
                            {copiedFilePath === activeGoFile.path
                              ? '¡Archivo Copiado!'
                              : 'Copiar Archivo Actual'}
                          </span>
                        </button>
                        <button
                          onClick={() => downloadCompleteGoProjectZip(goSourceFiles)}
                          className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descargar Todo el Proyecto Go (.ZIP)</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      <div className="lg:col-span-1 border border-slate-200 dark:border-slate-800 rounded bg-slate-50/50 dark:bg-slate-950/40 p-2 space-y-1">
                        <div className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                          Archivos del Proyecto ({goSourceFiles.length})
                        </div>
                        {goSourceFiles.map((file) => {
                          const isSelected = file.path === activeGoFile.path;
                          return (
                            <button
                              key={file.path}
                              onClick={() => setSelectedGoFilePath(file.path)}
                              className={`w-full text-left px-2.5 py-2 rounded text-xs font-mono transition-colors flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-sky-600 text-white'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                              }`}
                            >
                              <span className="truncate">{file.path}</span>
                              {file.isMigratedFromZip && (
                                <span className="text-[10px] font-sans opacity-80 shrink-0">.ZIP</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="lg:col-span-3 border border-slate-200 dark:border-slate-800 rounded overflow-hidden flex flex-col">
                        <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {activeGoFile.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {activeGoFile.description}
                            </div>
                          </div>
                          <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400 shrink-0">
                            {activeGoFile.packageName}
                          </span>
                        </div>
                        <pre className="p-4 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-[520px] select-text">
                          <code>{activeGoFile.content}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </main>
            </div>

            {/* 5. BOTTOM INDUSTRIAL STATUS BAR (Inside Window) */}
            <footer className="h-7 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
              <div className="flex items-center gap-2 truncate">
                <Terminal className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span className="truncate">{statusMessage}</span>
              </div>
              <div className="hidden md:flex items-center gap-3 font-mono tabular-nums shrink-0">
                <span>Motor: Go 1.23 + Gio UI Direct3D11</span>
                <span>·</span>
                <span>DB: SQLite 3.47 (WAL)</span>
                <span>·</span>
                <span>Atajos: Ctrl+N / Ctrl+E / Ctrl+P / Ctrl+D</span>
              </div>
            </footer>
          </div>
        )}
      </div>

      {/* =====================================================================
          WINDOWS 11 TASKBAR & SYSTEM TRAY (Shell_NotifyIconW Interactive Bar)
         ===================================================================== */}
      <div className="h-11 bg-slate-900/95 dark:bg-slate-950/95 border-t border-slate-800 text-slate-200 px-4 flex items-center justify-between text-xs shrink-0 relative z-40">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMinimizedToTray(false)}
            className={`px-3 py-1.5 rounded flex items-center gap-2 transition-colors ${
              !isMinimizedToTray
                ? 'bg-sky-600/25 border border-sky-500/40 text-white'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
            }`}
          >
            <div className="w-4 h-4 rounded-xs bg-sky-500 flex items-center justify-center text-[10px] font-bold text-white">
              FE
            </div>
            <span className="font-medium">ForjaERP.exe</span>
            <span className="text-[10px] text-slate-400 font-mono">
              {isMinimizedToTray ? '(En System Tray)' : '(Estrumetal & Celindi Activo)'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsTrayPopupOpen((prev) => !prev)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-2 transition-colors"
            title="Abrir Bandeja del Sistema de Windows 11 (System Tray)"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-mono text-[11px] tabular-nums">
              System Tray · OEE {kpiSummary.avgOee.toFixed(1)}%
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          <div className="hidden sm:flex items-center gap-2 text-slate-400">
            <Wifi className="w-3.5 h-3.5" />
            <Volume2 className="w-3.5 h-3.5" />
          </div>

          <div className="text-right font-mono text-[11px] tabular-nums leading-tight">
            <div>{clockString}</div>
            <div className="text-[10px] text-slate-400">09/11/2026</div>
          </div>
        </div>

        {isTrayPopupOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-4 bottom-12 w-80 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl p-4 text-xs text-slate-100 z-50"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
              <div className="font-display font-semibold">ForjaERP System Tray (Shell32)</div>
              <button
                onClick={() => setIsTrayPopupOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-2.5 space-y-2 text-[11px] text-slate-300">
              <div className="flex justify-between">
                <span>Estado Colector Modbus TCP:</span>
                <span className="font-mono text-emerald-400">ACTIVO (2.0s)</span>
              </div>
              <div className="flex justify-between">
                <span>Base de Datos SQLite WAL:</span>
                <span className="font-mono text-sky-400">SINCRONIZADA</span>
              </div>
              <div className="flex justify-between">
                <span>Agenda Ferial Perú:</span>
                <span className="font-mono">{feriasList.length || 374} eventos</span>
              </div>
              <div className="flex justify-between">
                <span>Productos Costeo Estrumetal:</span>
                <span className="font-mono">{productosEstrumetal.length || 39} productos</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800 flex flex-col gap-1.5">
              <button
                onClick={() => {
                  setIsMinimizedToTray(false);
                  setIsTrayPopupOpen(false);
                }}
                className="w-full py-1.5 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium text-center"
              >
                Restaurar Ventana Principal
              </button>
              <button
                onClick={() => {
                  setIsTrayPopupOpen(false);
                  handleBackupSQLiteDatabase();
                }}
                className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-center"
              >
                Respaldar SQLite en Caliente
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          WINDOWS 11 SYSTEM TRAY TOAST NOTIFICATIONS (Bottom-Right Stack)
         ===================================================================== */}
      {trayNotifications.length > 0 && (
        <div className="fixed right-4 bottom-14 w-88 space-y-2 z-50 pointer-events-auto">
          {trayNotifications.slice(0, 2).map((notif) => (
            <div
              key={notif.id}
              className="bg-slate-900/95 border border-slate-700 text-slate-100 rounded-lg p-3.5 shadow-2xl text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-display font-semibold flex items-center gap-1.5">
                  {notif.severity === 'critical' ? (
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  )}
                  <span>{notif.title}</span>
                </div>
                <button
                  onClick={() =>
                    setTrayNotifications((prev) => prev.filter((item) => item.id !== notif.id))
                  }
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{notif.message}</p>
              <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>Win32 Shell_NotifyIconW · {notif.timestamp}</span>
                {notif.machineId && (
                  <button
                    onClick={() => {
                      setIsMinimizedToTray(false);
                      setActiveTab('plc');
                      setTrayNotifications((prev) => prev.filter((item) => item.id !== notif.id));
                    }}
                    className="text-sky-400 hover:underline font-sans font-medium"
                  >
                    Abrir Consola PLC →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* =====================================================================
          MODAL 1: NATIVE WINDOWS SAVE FILE DIALOG (comdlg32.dll GetSaveFileNameW)
         ===================================================================== */}
      {nativeFileDialog && nativeFileDialog.isOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-lg w-full shadow-2xl overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {nativeFileDialog.title}
              </span>
              <button
                onClick={() => setNativeFileDialog(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Directorio de destino en Windows (comdlg32.dll):
                </label>
                <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {nativeFileDialog.folderPath}
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Nombre de archivo:
                </label>
                <input
                  type="text"
                  value={dialogFilenameInput}
                  onChange={(e) => setDialogFilenameInput(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Tipo de archivo:
                </label>
                <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300">
                  {nativeFileDialog.fileTypeLabel}
                </div>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                onClick={() => setNativeFileDialog(null)}
                className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const finalName = dialogFilenameInput.trim() || nativeFileDialog.defaultFilename;
                  nativeFileDialog.onConfirmSave(finalName);
                  setNativeFileDialog(null);
                }}
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar en Equipo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: NUEVA ORDEN DE PRODUCCION (MES)
         ===================================================================== */}
      {isNewOrderModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateNewWorkOrder}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-md w-full shadow-2xl overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-sm">
                Nueva Orden de Producción Industrial (Planta VES)
              </span>
              <button
                type="button"
                onClick={() => setIsNewOrderModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block font-medium mb-1">Producto Terminado (Estrumetal)</label>
                <select
                  value={newOrderForm.productSku}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, productSku: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                >
                  <option value="PT-BAR-300">PT-BAR-300 · BARANDILLA 300 (Defensa GD)</option>
                  <option value="PT-CAN-CHK">PT-CAN-CHK · CANASTILLA DE CHECKOUT</option>
                  <option value="PT-MAQ-PRODAC">PT-MAQ-PRODAC · JAULAS AVÍCOLAS BC GD3</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Cliente / Destino</label>
                <input
                  type="text"
                  required
                  value={newOrderForm.clientName}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, clientName: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Celda / Máquina Planta</label>
                  <select
                    value={newOrderForm.machineId}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, machineId: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Cantidad Objetivo (Unid.)</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={newOrderForm.targetQty}
                    onChange={(e) =>
                      setNewOrderForm({ ...newOrderForm, targetQty: Number(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Prioridad en Planta</label>
                  <select
                    value={newOrderForm.priority}
                    onChange={(e) =>
                      setNewOrderForm({
                        ...newOrderForm,
                        priority: e.target.value as 'Urgente' | 'Alta' | 'Normal',
                      })
                    }
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Urgente">Urgente</option>
                    <option value="Alta">Alta</option>
                    <option value="Normal">Normal</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Fecha Compromiso</label>
                  <input
                    type="date"
                    value={newOrderForm.dueDate}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, dueDate: e.target.value })}
                    className="w-full px-3 py-1.5 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewOrderModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-800 rounded font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium"
              >
                Liberar Orden a Planta
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          MODAL 3: RECEPCION DE COMPRA ALMACEN
         ===================================================================== */}
      {isStockReceiveModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleReceiveInventoryStock}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-md w-full shadow-2xl overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-sm">
                Recepción de Alambres / Varillas / Químicos (SQLite Kardex)
              </span>
              <button
                type="button"
                onClick={() => setIsStockReceiveModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block font-medium mb-1">Artículo / SKU</label>
                <select
                  value={stockReceiveForm.sku}
                  onChange={(e) => setStockReceiveForm({ ...stockReceiveForm, sku: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                >
                  {inventory.map((i) => (
                    <option key={i.sku} value={i.sku}>
                      {i.sku} · {i.name} (Actual: {i.stockCurrent} {i.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Cantidad a Ingresar</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    required
                    value={stockReceiveForm.quantity}
                    onChange={(e) =>
                      setStockReceiveForm({ ...stockReceiveForm, quantity: Number(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Guía / Orden de Compra</label>
                  <input
                    type="text"
                    required
                    value={stockReceiveForm.reference}
                    onChange={(e) =>
                      setStockReceiveForm({ ...stockReceiveForm, reference: e.target.value })
                    }
                    className="w-full px-3 py-1.5 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsStockReceiveModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-800 rounded font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium"
              >
                Confirmar Entrada Almacén
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          MODAL 4: NUEVA INSPECCION DE CALIDAD POR LOTE
         ===================================================================== */}
      {isNewQualityModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateQualityInspection}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-md w-full shadow-2xl overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-sm">
                Registrar Inspección de Calidad de Lote
              </span>
              <button
                type="button"
                onClick={() => setIsNewQualityModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block font-medium mb-1">Orden de Producción Vinculada</label>
                <select
                  value={newQualityForm.orderCode}
                  onChange={(e) => setNewQualityForm({ ...newQualityForm, orderCode: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                >
                  {workOrders.map((o) => (
                    <option key={o.id} value={o.code}>
                      {o.code} · Lote {o.batchCode} ({o.productName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Responsable Control</label>
                  <input
                    type="text"
                    required
                    value={newQualityForm.inspector}
                    onChange={(e) =>
                      setNewQualityForm({ ...newQualityForm, inspector: e.target.value })
                    }
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Dictamen de Liberación</label>
                  <select
                    value={newQualityForm.result}
                    onChange={(e) =>
                      setNewQualityForm({
                        ...newQualityForm,
                        result: e.target.value as 'Aprobado' | 'Cuarentena' | 'Rechazado',
                      })
                    }
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="Aprobado">Aprobado (Liberar Lote)</option>
                    <option value="Cuarentena">Cuarentena (Retener)</option>
                    <option value="Rechazado">Rechazado (No Conforme)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Observaciones de Planta / Pintura</label>
                <input
                  type="text"
                  value={newQualityForm.notes}
                  onChange={(e) => setNewQualityForm({ ...newQualityForm, notes: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewQualityModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-800 rounded font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium"
              >
                Guardar Dictamen
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          MODAL 5: COLA DE IMPRESION WINDOWS (winspool.drv) / ETIQUETA ZPL & PDF
         ===================================================================== */}
      {printPreviewOrder && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-2xl w-full shadow-2xl overflow-hidden text-xs">
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-sm flex items-center gap-2">
                <Printer className="w-4 h-4 text-sky-500" />
                <span>
                  Cola de Impresión Nativa Windows (winspool.drv) · {printPreviewOrder.code}
                </span>
              </span>
              <button
                onClick={() => setPrintPreviewOrder(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border-2 border-slate-900 bg-white text-slate-950 p-4 rounded font-mono space-y-2">
                <div className="border-b-2 border-slate-900 pb-2 flex items-center justify-between">
                  <span className="font-bold text-sm">ESTRUMETAL & CELINDI MES</span>
                  <span className="text-[11px] font-bold">{printPreviewOrder.priority}</span>
                </div>
                <div className="text-xs space-y-1">
                  <div>ORDEN: {printPreviewOrder.code}</div>
                  <div>LOTE: {printPreviewOrder.batchCode}</div>
                  <div className="font-bold">{printPreviewOrder.productName}</div>
                  <div>
                    SKU: {printPreviewOrder.productSku} · META: {printPreviewOrder.targetQty} UNID.
                  </div>
                  <div>CELDA: {printPreviewOrder.machineName}</div>
                  <div>CLIENTE: {printPreviewOrder.clientName}</div>
                </div>
                <div className="pt-3 border-t border-slate-300 text-center">
                  <div className="h-12 bg-[repeating-linear-gradient(90deg,#0f172a,#0f172a_2px,transparent_2px,transparent_5px,#0f172a_5px,#0f172a_9px,transparent_9px,transparent_11px)] w-4/5 mx-auto" />
                  <div className="text-[11px] font-bold tracking-widest mt-1">
                    *{printPreviewOrder.batchCode}*
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between">
                <div>
                  <div className="font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Payload Nativo Zebra ZPL II (`SendRawZPLToWindowsPrinter`):
                  </div>
                  <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded overflow-x-auto leading-relaxed">
                    {buildZPLLabelString(printPreviewOrder)}
                  </pre>
                </div>
                <div className="pt-3 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      const zplBlob = new Blob([buildZPLLabelString(printPreviewOrder)], {
                        type: 'text/plain;charset=utf-8;',
                      });
                      triggerBrowserDownload(zplBlob, `Etiqueta_${printPreviewOrder.batchCode}.zpl`);
                      setStatusMessage(
                        `Archivo de etiqueta térmica ${printPreviewOrder.batchCode}.zpl generado y descargado`
                      );
                    }}
                    className="w-full py-1.5 px-3 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded font-medium text-center"
                  >
                    Descargar Archivo .ZPL para Impresora Térmica
                  </button>
                  <button
                    onClick={() => {
                      window.print();
                      setStatusMessage(
                        `Orden ${printPreviewOrder.code} enviada al Spooler de Impresión de Windows`
                      );
                    }}
                    className="w-full py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Hoja Viajera / Etiqueta (Ctrl+P)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 6: VISTA DE DEBUG INDEPENDIENTE DE AGENTES GENTLE-SHELL
         ===================================================================== */}
      <GentleShellDebugModal
        isOpen={isAgentDebugModalOpen}
        onClose={() => setIsAgentDebugModalOpen(false)}
        agents={gentleShellAgents}
        onKillAgentByUid={handleKillAgentByUid}
        onKillAllAgents={handleKillAllAgents}
        onReemitWithSameAgent={handleReemitExistingQuotation}
      />
    </div>
  );
}
