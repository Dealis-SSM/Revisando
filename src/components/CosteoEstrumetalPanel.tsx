import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Eye,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Flame,
  FolderClock,
  Layers,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  CelindiParamPintura,
  EstrumetalCliente,
  EstrumetalEtapa,
  EstrumetalHoraMaquina,
  EstrumetalMaquina,
  EstrumetalMaterial,
  EstrumetalParametros,
  EstrumetalProducto,
  calculateEstrumetalProductPossessionCost,
  recalculateCleanPlantIndirects,
  recalculateEstrumetalMachinePossession,
} from '../utils/gristDataLoader';
import {
  CONDICIONES_PAGO_TEXTO,
  DescriptiveBlockLine,
  ForjaQuotationRecord,
  PIE_CORPORATIVO_ESTRUMETAL,
  PaymentConditionKey,
  QuotationCommercialStatus,
  QuotationLineItem,
  QuotationMode,
  SkillErrorType,
  buildCotizadorJsonPayload,
  calculateQuotationTotals,
  computeTableGeometryAndDetailWarnings,
  splitItemsByFamilyForHeadless,
} from '../utils/quotationSkillEngine';
import {
  MachineResource,
  OxidationMethodSpec,
  PaintParameters,
  PaintPowderCatalogItem,
  PaintQuotation,
  QuickSheetDocument,
  RawMaterialItem,
  calculateMachineHourlyRate,
  calculateQuickSheetSummary,
  calculateSteelPieceWeightKg,
  syncMaterialConsumptionAndYield,
} from '../utils/erpEngine';
import {
  INITIAL_MACHINES as RESCUED_INITIAL_MACHINES,
  INITIAL_OXIDATION_METHODS,
  INITIAL_PAINT_PARAMS,
  INITIAL_PAINT_QUOTE,
  INITIAL_POWDER_CATALOG,
  INITIAL_QUICK_SHEETS,
} from '../data/estrumetalSeed';
import { REAL_GRIST_RAW_MATERIALS } from '../data/gristRealData';
import { PaintQuoterView } from './PaintQuoterView';
import { QuickSheetView } from './QuickSheetView';
import { FormulaInspector } from './FormulaInspector';
import ExcelProductionQuoterView from './ExcelProductionQuoterView';
import MeshServiceQuoterView from './MeshServiceQuoterView';
import { EconomicCostingFacilityPanel } from './EconomicCostingFacilityPanel';
import { CelindiUnifiedOvenPanel } from './CelindiUnifiedOvenPanel';
import {
  MaterialFamilyKey,
  adaptEstrumetalMachinesToFror,
  calculateUnifiedPlantRates,
  calculateUnifiedProductEconomics,
  detectProductMaterialFamily,
} from '../utils/economicCostingEngine';

interface CosteoEstrumetalPanelProps {
  parametros: EstrumetalParametros;
  onUpdateParametros?: React.Dispatch<React.SetStateAction<EstrumetalParametros>>;
  productos: EstrumetalProducto[];
  maquinas: EstrumetalMaquina[];
  onUpdateMaquinas?: React.Dispatch<React.SetStateAction<EstrumetalMaquina[]>>;
  etapas: EstrumetalEtapa[];
  horasMaquina: EstrumetalHoraMaquina[];
  materiales: EstrumetalMaterial[];
  paramPintura: CelindiParamPintura;
  clientes: EstrumetalCliente[];
  quotations: ForjaQuotationRecord[];
  onEmitQuotation: (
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
  ) => void;
  onReemitExistingQuotation: (quotationId: string) => void;
  onUpdateCommercialStatus: (quotationId: string, status: QuotationCommercialStatus) => void;
  onSendQuotationToPreInvoice: (quotation: ForjaQuotationRecord) => void;
}

type CosteoSubTab =
  | 'productos'
  | 'horno_celindi'
  | 'maquinas_pozo'
  | 'emitir_directo'
  | 'historial_cotizaciones'
  | 'quicksheet_fx'
  | 'cotizar_excel'
  | 'servicio_mallas';

export default function CosteoEstrumetalPanel({
  parametros,
  onUpdateParametros,
  productos,
  maquinas,
  onUpdateMaquinas,
  etapas,
  horasMaquina,
  materiales,
  paramPintura,
  clientes,
  quotations,
  onEmitQuotation,
  onReemitExistingQuotation,
  onUpdateCommercialStatus,
  onSendQuotationToPreInvoice,
}: CosteoEstrumetalPanelProps) {
  const [subTab, setSubTab] = useState<CosteoSubTab>('productos');
  const [machineCostingMode, setMachineCostingMode] = useState<
    'posesion_operacion' | 'legado_grist'
  >('posesion_operacion');

  // Product Search & Filter (Sub-tab 1)
  const [productSearch, setProductSearch] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<number>(16);
  const [quoteQty, setQuoteQty] = useState<number>(100);
  const [customPriceOffered, setCustomPriceOffered] = useState<number>(0);
  const [selectedCostingClientId, setSelectedCostingClientId] = useState<string>('none');
  const [agreedCreditDays, setAgreedCreditDays] = useState<number>(0);
  const [applyCreditSurcharge, setApplyCreditSurcharge] = useState<boolean>(true);
  const [selectedMaterialFamily, setSelectedMaterialFamily] = useState<MaterialFamilyKey>('alambre');
  const [batchSetupHh, setBatchSetupHh] = useState<number>(0.5);
  const [amortizacionMatrizLote, setAmortizacionMatrizLote] = useState<number>(0);

  // Oven Quote Simulator State (Sub-tab 2: Celindi Industrial + Rescued G0-G4 Matrix)
  const [paintSubMode, setPaintSubMode] = useState<'matriz_g0_g4' | 'horneada_celindi'>('matriz_g0_g4');
  const [localParamPintura, setLocalParamPintura] = useState<CelindiParamPintura>(paramPintura);
  const [ovenBatchesCount, setOvenBatchesCount] = useState<number>(4);
  const [ovenTotalWeightKg, setOvenTotalWeightKg] = useState<number>(1800);
  const [includeDecapado, setIncludeDecapado] = useState<boolean>(false);
  const [ovenPricePerBatch, setOvenPricePerBatch] = useState<number>(450);

  // Rescued Estrumetal Engine State (Paint G0-G4, 148 Prodac Materials, FROR Machines, QuickSheet & fx)
  const [rescuedPaintQuote, setRescuedPaintQuote] =
    useState<PaintQuotation>(INITIAL_PAINT_QUOTE);
  const [rescuedPaintParams, setRescuedPaintParams] =
    useState<PaintParameters>(INITIAL_PAINT_PARAMS);
  const [rescuedOxidationMethods, setRescuedOxidationMethods] =
    useState<OxidationMethodSpec[]>(INITIAL_OXIDATION_METHODS);
  const [rescuedPowderCatalog, setRescuedPowderCatalog] =
    useState<PaintPowderCatalogItem[]>(INITIAL_POWDER_CATALOG);
  const [rescuedMaterials, setRescuedMaterials] =
    useState<RawMaterialItem[]>(REAL_GRIST_RAW_MATERIALS);
  const [rescuedMachines, setRescuedMachines] =
    useState<MachineResource[]>(RESCUED_INITIAL_MACHINES);
  const [activeQuickSheet, setActiveQuickSheet] = useState<QuickSheetDocument>(
    INITIAL_QUICK_SHEETS[0]
  );
  const [prodacSearch, setProdacSearch] = useState<string>('');
  const [prodacCategoryFilter, setProdacCategoryFilter] = useState<string>('Todas');
  const [syncConsumptionInput, setSyncConsumptionInput] = useState<number>(0.25);
  const [syncYieldInput, setSyncYieldInput] = useState<number>(4.0);
  const [syncStockFactor, setSyncStockFactor] = useState<number>(1.0);

  // =========================================================================
  // SUB-TAB 4 STATE: EMITIR COTIZACION DIRECTA (SIN COSTEAR)
  // =========================================================================
  const [editingQuoteId, setEditingQuoteId] = useState<string | undefined>(undefined);
  const [directNumero, setDirectNumero] = useState<string>('241-2026');
  const [directFecha, setDirectFecha] = useState<string>('2026-11-12');
  const [directLugar, setDirectLugar] = useState<string>('Villa El Salvador');
  const [selectedSunatClientId, setSelectedSunatClientId] = useState<string>('custom');
  const [clienteNombre, setClienteNombre] = useState<string>('INDUSTRIAS METALMECANICAS DEL SUR S.A.C.');
  const [clienteRuc, setClienteRuc] = useState<string>('20609481023');
  const [clienteDireccion, setClienteDireccion] = useState<string>(
    'Av. Separadora Industrial 1420, Villa El Salvador - Lima'
  );
  const [clienteAtencion, setClienteAtencion] = useState<string>('Ing. Roberto Salazar · Compras');
  const [directConcepto, setDirectConcepto] = useState<string>(
    'FABRICACION DE GANCHERAS GIRATORIAS Y BASTIDORES METALICOS'
  );
  const [directOrigen, setDirectOrigen] = useState<
    'Directa (Sin Costear)' | 'Costeo Estrumetal' | 'Horno Celindi'
  >('Directa (Sin Costear)');
  const [directModo, setDirectModo] = useState<QuotationMode>('tabla');

  // Table Mode Items (`items`)
  const [directItems, setDirectItems] = useState<QuotationLineItem[]>([
    {
      id: 'item-init-1',
      cantidad: 500,
      precio: 10.0,
      nombre: 'GANCHERA GIRATORIA TIPO PULPO',
      detalle: [
        'Estructura fabricada en alambre de 4 mm y de 2 mm.',
        'Pintado al horno electrostático color azul.',
        'Medidas de acuerdo a muestra enviada por el cliente.',
      ],
      familia: 'Gancheras y Colgado',
    },
  ]);

  // Descriptive Mode (`cuerpo`, `resumen`, `total`)
  const [directCuerpo, setDirectCuerpo] = useState<DescriptiveBlockLine[]>([
    {
      id: 'ln-1',
      t: 'ALCANCE DEL SERVICIO DE FABRICACIÓN Y PINTURA:',
      b: true,
      u: true,
      c: 'navy',
      i: 0,
    },
    {
      id: 'ln-2',
      t: 'Fabricación de estructuras de soporte según plano entregado por el cliente, con acabado en pintura electrostática en polvo poliéster.',
      b: false,
      u: false,
      c: 'black',
      i: 1,
    },
  ]);
  const [directResumen, setDirectResumen] = useState<[string, string][]>([
    ['Precio x Módulo:', 'S/. 1,650.00'],
  ]);
  const [directTotalDescriptivo, setDirectTotalDescriptivo] = useState<number>(6600);
  const [directTotalLabel, setDirectTotalLabel] = useState<string>('IMPORTE TOTAL:');

  // Commercial Conditions (`forma_pago`, `validez_dias`, `mostrar_igv`, `condiciones_extra`)
  const [directFormaPago, setDirectFormaPago] = useState<PaymentConditionKey>('50_50');
  const [directTextoPagoLibre, setDirectTextoPagoLibre] = useState<string>(
    'Forma de Pago: 50% de adelanto y 50% contra entrega en planta.'
  );
  const [directValidezDias, setDirectValidezDias] = useState<number>(15);
  const [directMostrarIgv, setDirectMostrarIgv] = useState<boolean>(true);
  const [directCondicionesExtra, setDirectCondicionesExtra] = useState<string[]>([
    'No incluye traslado de mercadería.',
    'Documento sustentatorio: Factura Electrónica.',
  ]);
  const [newExtraCondInput, setNewExtraCondInput] = useState<string>('');
  const [directCierre, setDirectCierre] = useState<string>(
    'A la espera de su pronta comunicación quedamos a su servicio.'
  );

  // =========================================================================
  // SUB-TAB 5 STATE: HISTORIAL DE COTIZACIONES & VISOR PDF
  // =========================================================================
  const [histSearch, setHistSearch] = useState<string>('');
  const [histFilter, setHistFilter] = useState<
    'todas' | 'en_proceso' | 'emitidas' | 'aceptadas' | 'errores'
  >('todas');
  const [previewQuote, setPreviewQuote] = useState<ForjaQuotationRecord | null>(null);
  const [previewTab, setPreviewTab] = useState<'pdf' | 'json'>('pdf');
  const [errorModalQuote, setErrorModalQuote] = useState<ForjaQuotationRecord | null>(null);

  const cleanPlantIndirects = useMemo(() => {
    return recalculateCleanPlantIndirects(parametros);
  }, [parametros]);

  // Single Source of Truth: Facility Rent (1,403.86 m²) + Electrical Cleanup + 82% Efficiency HH Rate
  const unifiedRates = useMemo(() => {
    return calculateUnifiedPlantRates(parametros, maquinas);
  }, [parametros, maquinas]);

  // Single Source of Truth: Project the 15 Estrumetal machines into FROR MachineResource[]
  const unifiedFrorMachines = useMemo(() => {
    return adaptEstrumetalMachinesToFror(
      maquinas,
      parametros.Tipo_cambio_inmueble || 3.67,
      parametros.Tarifa_energia_kwh || 0.65
    );
  }, [maquinas, parametros.Tipo_cambio_inmueble, parametros.Tarifa_energia_kwh]);

  // Synchronize all 4 quoters (PaintQuoter, QuickSheet, FROR machines, Excel) with Single Source of Truth
  useEffect(() => {
    setRescuedMachines(unifiedFrorMachines);
  }, [unifiedFrorMachines]);

  useEffect(() => {
    setRescuedPaintQuote((prev) =>
      prev.tariffHHPen === unifiedRates.tarifaHhActiva
        ? prev
        : { ...prev, tariffHHPen: unifiedRates.tarifaHhActiva }
    );
    setActiveQuickSheet((prev) =>
      prev.tariffHHPen === unifiedRates.tarifaHhActiva
        ? prev
        : { ...prev, tariffHHPen: unifiedRates.tarifaHhActiva }
    );
  }, [unifiedRates.tarifaHhActiva]);

  const handleUpdateMaquinaField = (
    maquinaId: number,
    patch: Partial<{
      Maquina: string;
      Rotacion: string;
      Precio: number;
      Vida_anios: number;
      Pct_encendido_real: number;
      Potencia_kW: number;
      Consumibles_mant_hora: number;
    }>
  ) => {
    if (!onUpdateMaquinas) return;
    const turnoMes = parametros.Horas_maquina_mes || 208;
    const kwhPen = parametros.Tarifa_energia_kwh || 0.65;
    onUpdateMaquinas((prev) =>
      prev.map((m) => {
        if (m.id !== maquinaId) return m;
        return recalculateEstrumetalMachinePossession(
          {
            ...m,
            ...patch,
          },
          turnoMes,
          kwhPen
        );
      })
    );
  };

  const handleApplyRotationUptimePreset = (altaPct: number, mediaPct: number, bajaPct: number) => {
    if (!onUpdateMaquinas) return;
    const turnoMes = parametros.Horas_maquina_mes || 208;
    const kwhPen = parametros.Tarifa_energia_kwh || 0.65;
    onUpdateMaquinas((prev) =>
      prev.map((m) => {
        const pct =
          m.Rotacion === 'alta'
            ? altaPct
            : m.Rotacion === 'baja'
            ? bajaPct
            : mediaPct;
        return recalculateEstrumetalMachinePossession(
          {
            ...m,
            Pct_encendido_real: pct,
          },
          turnoMes,
          kwhPen
        );
      })
    );
  };

  const handleUpdateShiftOrEnergyParam = (newTurnoMes: number, newKwhPen: number) => {
    const turno = Math.max(40, newTurnoMes || 208);
    const kwh = Math.max(0.1, newKwhPen || 0.65);
    if (onUpdateParametros) {
      onUpdateParametros((prev) => ({
        ...prev,
        Horas_maquina_mes: turno,
        Tarifa_energia_kwh: kwh,
      }));
    }
    if (onUpdateMaquinas) {
      onUpdateMaquinas((prev) =>
        prev.map((m) => recalculateEstrumetalMachinePossession(m, turno, kwh))
      );
    }
  };

  const selectedProduct = useMemo(() => {
    return productos.find((p) => p.id === selectedProductId) || productos[0];
  }, [productos, selectedProductId]);

  useEffect(() => {
    if (!selectedProduct) return;
    setSelectedMaterialFamily(detectProductMaterialFamily(selectedProduct));
    setBatchSetupHh(selectedProduct.Setup_hh || 0.5);
  }, [selectedProduct]);

  const selectedCostingClient = useMemo(() => {
    if (selectedCostingClientId === 'none') return null;
    return clientes.find((c) => String(c.id) === selectedCostingClientId) || null;
  }, [clientes, selectedCostingClientId]);

  const selectedProductEtapas = useMemo(() => {
    if (!selectedProduct) return [];
    return etapas.filter((e) => e.Producto === selectedProduct.id);
  }, [etapas, selectedProduct]);

  const selectedProductPossessionMetrics = useMemo(() => {
    if (!selectedProduct) return null;
    return calculateEstrumetalProductPossessionCost(
      selectedProduct,
      parametros,
      maquinas,
      horasMaquina
    );
  }, [selectedProduct, parametros, maquinas, horasMaquina]);

  const unifiedProductEconomics = useMemo(() => {
    if (!selectedProduct) return null;
    return calculateUnifiedProductEconomics(
      selectedProduct,
      parametros,
      maquinas,
      horasMaquina,
      {
        qty: Math.max(1, quoteQty),
        materialFamily: selectedMaterialFamily,
        setupHhOverride: batchSetupHh,
        amortizacionMatrizLotePen: amortizacionMatrizLote,
        client: selectedCostingClient,
        agreedCreditDays,
        costMode: parametros.Modo_costo_activo ?? 'economico',
        applyCreditSurcharge,
      }
    );
  }, [
    selectedProduct,
    parametros,
    maquinas,
    horasMaquina,
    quoteQty,
    selectedMaterialFamily,
    batchSetupHh,
    amortizacionMatrizLote,
    selectedCostingClient,
    agreedCreditDays,
    applyCreditSurcharge,
  ]);

  const filteredProductos = useMemo(() => {
    const q = productSearch.toLowerCase().trim();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.Nombre.toLowerCase().includes(q) ||
        p.Etiqueta.toLowerCase().includes(q) ||
        p.Notas.toLowerCase().includes(q) ||
        p.Estado.toLowerCase().includes(q)
    );
  }, [productos, productSearch]);

  // Quote simulation math for selected Estrumetal product
  const quoteSimulation = useMemo(() => {
    if (!selectedProduct || !selectedProductPossessionMetrics || !unifiedProductEconomics) return null;
    const qty = Math.max(1, quoteQty);
    const htTotalPedido = (selectedProduct.HT_cotizar / 100) * qty + batchSetupHh;
    const pctCapacidadMes = (htTotalPedido / Math.max(1, unifiedRates.hhFacturablesMes)) * 100;

    const usePosesionModel = machineCostingMode === 'posesion_operacion';

    const unitCost = usePosesionModel
      ? unifiedProductEconomics.costoActivoUnit
      : selectedProduct.Costo_unit;
    const unitFloor = usePosesionModel
      ? unifiedProductEconomics.costoCajaUnit
      : selectedProduct.Piso_variable;
    const unitMarkupJefe = usePosesionModel
      ? unifiedProductEconomics.precioMarkupReferenciaUnit
      : selectedProduct.Precio_markup_jefe;
    const unitLista = usePosesionModel
      ? unifiedProductEconomics.precioSugeridoFinalUnit
      : selectedProduct.Precio_lista;

    const effectivePrice = customPriceOffered > 0 ? customPriceOffered : unitLista;
    const totalRevenue = effectivePrice * qty;
    const totalCost = unitCost * qty;
    const totalProfit = totalRevenue - totalCost;
    const totalProfitCaja = totalRevenue - unifiedProductEconomics.costoCajaUnit * qty;
    const marginPct = effectivePrice > 0 ? ((effectivePrice - unitCost) / effectivePrice) * 100 : 0;
    const belowFloor = effectivePrice < unitFloor;
    const belowFullCost = effectivePrice >= unitFloor && effectivePrice < unitCost;

    return {
      qty,
      htTotalPedido,
      pctCapacidadMes,
      unitCost,
      unitFloor,
      unitMarkupJefe,
      unitLista,
      effectivePrice,
      totalRevenue,
      totalCost,
      totalProfit,
      totalProfitCaja,
      marginPct,
      belowFloor,
      belowFullCost,
    };
  }, [
    selectedProduct,
    selectedProductPossessionMetrics,
    unifiedProductEconomics,
    unifiedRates.hhFacturablesMes,
    machineCostingMode,
    quoteQty,
    batchSetupHh,
    customPriceOffered,
  ]);

  // Celindi Electrostatic Oven Quote Calculation
  const ovenCalculation = useMemo(() => {
    const batches = Math.max(1, ovenBatchesCount);
    const marginalPerBatch =
      paramPintura.Costo_marginal_horneada + (includeDecapado ? paramPintura.Recargo_decapado : 0);
    const unitRevenue = ovenPricePerBatch + (includeDecapado ? paramPintura.Recargo_decapado : 0);
    const totalRevenue = unitRevenue * batches;
    const totalMarginalCost = marginalPerBatch * batches;
    const comisionCelindi = totalRevenue * paramPintura.Comision_pct;
    const netContributionPlanta = totalRevenue - totalMarginalCost - comisionCelindi;
    const marginContributionPct =
      totalRevenue > 0 ? ((totalRevenue - totalMarginalCost) / totalRevenue) * 100 : 0;
    const newMonthlyBatches = paramPintura.Horneadas_actuales_mes + batches;
    const newUtilizationPct = (newMonthlyBatches / Math.max(1, paramPintura.Capacidad_mes)) * 100;

    return {
      batches,
      marginalPerBatch,
      unitRevenue,
      totalRevenue,
      totalMarginalCost,
      comisionCelindi,
      netContributionPlanta,
      marginContributionPct,
      newMonthlyBatches,
      newUtilizationPct,
    };
  }, [ovenBatchesCount, includeDecapado, ovenPricePerBatch, paramPintura]);

  // Live totals and geometry diagnostics for Sub-tab 4 (Direct Emission)
  const directTotals = useMemo(() => {
    return calculateQuotationTotals(
      directModo,
      directItems,
      directTotalDescriptivo,
      directMostrarIgv
    );
  }, [directModo, directItems, directTotalDescriptivo, directMostrarIgv]);

  const directGeometryDiag = useMemo(() => {
    return computeTableGeometryAndDetailWarnings(directItems);
  }, [directItems]);

  const directSplitPreview = useMemo(() => {
    if (directModo !== 'tabla' || !directGeometryDiag.requiresFamilySplit) return [];
    return splitItemsByFamilyForHeadless(
      directItems,
      directConcepto,
      directNumero,
      clienteNombre
    );
  }, [directModo, directGeometryDiag.requiresFamilySplit, directItems, directConcepto, directNumero, clienteNombre]);

  // Filtered Quotations in Sub-tab 5 (History)
  const filteredQuotations = useMemo(() => {
    const q = histSearch.toLowerCase().trim();
    return quotations.filter((cot) => {
      if (histFilter === 'en_proceso' && cot.estadoEmision !== 'EN_PROCESO_AGENTE') return false;
      if (
        histFilter === 'emitidas' &&
        cot.estadoEmision !== 'EMITIDA_OK' &&
        cot.estadoEmision !== 'EMITIDA_DIVIDIDA' &&
        cot.estadoEmision !== 'EMITIDA_V2'
      )
        return false;
      if (histFilter === 'aceptadas' && cot.estadoComercial !== 'Aceptada') return false;
      if (histFilter === 'errores' && cot.estadoEmision !== 'ERROR_SKILL') return false;

      if (q) {
        const hay = `${cot.numero} ${cot.cliente.nombre} ${cot.cliente.ruc || ''} ${cot.concepto} ${cot.agentUid} ${cot.origen}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [quotations, histSearch, histFilter]);

  // Send calculated product from Costeo Simulator to Direct Quoter
  const handleSendCostedProductToEmitter = () => {
    if (!selectedProduct || !quoteSimulation) return;
    const specs: string[] = [];
    if (selectedProduct.Alambre_2 > 0) specs.push(`Alambre 2mm (${selectedProduct.Alambre_2} mm)`);
    if (selectedProduct.Alambre_3 > 0) specs.push(`Alambre 3mm (${selectedProduct.Alambre_3} mm)`);
    if (selectedProduct.Alambre_4 > 0) specs.push(`Alambre 4mm (${selectedProduct.Alambre_4} mm)`);
    if (selectedProduct.Varilla_6 > 0) specs.push(`Varilla 6mm (${selectedProduct.Varilla_6} mm)`);

    const newItem: QuotationLineItem = {
      id: `it-cost-${Date.now()}`,
      cantidad: quoteSimulation.qty,
      precio: Number(quoteSimulation.effectivePrice.toFixed(2)),
      nombre: selectedProduct.Nombre,
      detalle: [
        specs.length > 0
          ? `Fabricado en ${specs.join(', ')}.`
          : 'Fabricación metalmecánica según especificación de planta.',
        `Familia: ${selectedProduct.Etiqueta || 'General'} · Acabado industrial Cía. Estrumetal S.A.C.`,
      ],
      familia: selectedProduct.Etiqueta || 'Estructuras Metálicas',
    };

    setEditingQuoteId(undefined);
    setDirectOrigen('Costeo Estrumetal');
    setDirectModo('tabla');
    if (selectedCostingClient) {
      setClienteNombre(selectedCostingClient.Razon_social);
      setClienteRuc(selectedCostingClient.RUC || '');
    }
    setDirectConcepto(`FABRICACION DE ${selectedProduct.Nombre.toUpperCase()}`);
    setDirectItems([newItem]);
    setSubTab('emitir_directo');
  };

  // Send calculated oven batch from Celindi Oven Simulator to Direct Quoter
  const handleSendOvenBatchToEmitter = () => {
    const newItem: QuotationLineItem = {
      id: `it-oven-${Date.now()}`,
      cantidad: ovenCalculation.batches,
      precio: Number(ovenCalculation.unitRevenue.toFixed(2)),
      nombre: `SERVICIO DE PINTURA ELECTROSTATICA EN POLVO (${ovenTotalWeightKg} KG APROX.)`,
      detalle: [
        `Horno estacionario ${paramPintura.Largo_util_horno_m}m x ${paramPintura.Ancho_util_horno_m}m x ${paramPintura.Alto_util_horno_m}m con pretratamiento químico Pharus.`,
        includeDecapado
          ? `Incluye servicio de decapado / remoción de pintura previa (+S/ ${paramPintura.Recargo_decapado}/horneada).`
          : 'Curado polimerizado a 200 °C.',
      ],
      familia: 'Pintura Electrostática',
    };

    setEditingQuoteId(undefined);
    setDirectOrigen('Horno Celindi');
    setDirectModo('tabla');
    setDirectConcepto('SERVICIO DE PINTURA ELECTROSTATICA AL HORNO POR HORNEADA');
    setDirectItems([newItem]);
    setSubTab('emitir_directo');
  };

  // Select SUNAT Client in Direct Emission Form
  const handleSelectSunatClient = (val: string) => {
    setSelectedSunatClientId(val);
    if (val === 'custom') return;
    const found = clientes.find((c) => String(c.id) === val);
    if (found) {
      setClienteNombre(found.Razon_social);
      setClienteRuc(found.RUC || '');
      setClienteDireccion(found.Direccion || 'Villa El Salvador - Lima');
    }
  };

  // Load an existing quote into Sub-tab 4 for editing & re-emitting on the same agent
  const handleLoadQuoteIntoEditor = (cot: ForjaQuotationRecord) => {
    setEditingQuoteId(cot.id);
    setDirectNumero(cot.numero);
    setDirectFecha(cot.fecha);
    setDirectLugar(cot.lugar);
    setClienteNombre(cot.cliente.nombre);
    setClienteRuc(cot.cliente.ruc || '');
    setClienteDireccion(cot.cliente.direccion || '');
    setClienteAtencion(cot.cliente.atencion || '');
    setDirectConcepto(cot.concepto);
    setDirectOrigen(cot.origen);
    setDirectModo(cot.modo);
    if (cot.items.length > 0) {
      setDirectItems(cot.items);
    }
    if (cot.cuerpo.length > 0) {
      setDirectCuerpo(cot.cuerpo);
    }
    if (cot.resumen.length > 0) {
      setDirectResumen(cot.resumen);
    }
    setDirectTotalDescriptivo(cot.totalDescriptivo || cot.subtotalPEN);
    setDirectTotalLabel(cot.totalLabel || 'IMPORTE TOTAL:');
    setDirectFormaPago(cot.forma_pago);
    setDirectTextoPagoLibre(cot.texto_pago || '');
    setDirectValidezDias(cot.validez_dias);
    setDirectMostrarIgv(cot.mostrar_igv);
    setDirectCondicionesExtra(cot.condiciones_extra);
    setDirectCierre(cot.cierre);
    setSubTab('emitir_directo');
  };

  // Submit Direct Quotation to Background Agent (`gentle-shell`)
  const handleSubmitDirectQuotation = (
    e: React.FormEvent,
    simulateErrorType?: SkillErrorType
  ) => {
    e.preventDefault();
    if (!clienteNombre.trim() || !directConcepto.trim()) return;

    onEmitQuotation(
      {
        numero: directNumero.trim() || '241-2026',
        fecha: directFecha,
        lugar: directLugar.trim() || 'Villa El Salvador',
        cliente: {
          clienteId:
            selectedSunatClientId !== 'custom' ? Number(selectedSunatClientId) : undefined,
          ruc: clienteRuc.trim() || undefined,
          nombre: clienteNombre.trim(),
          direccion: clienteDireccion.trim() || undefined,
          atencion: clienteAtencion.trim() || undefined,
        },
        concepto: directConcepto.trim(),
        modo: directModo,
        items: directItems,
        cuerpo: directCuerpo,
        resumen: directResumen,
        totalDescriptivo: directTotalDescriptivo,
        totalLabel: directTotalLabel,
        forma_pago: directFormaPago,
        texto_pago: directFormaPago === 'personalizado' ? directTextoPagoLibre : undefined,
        validez_dias: Math.max(1, Number(directValidezDias) || 15),
        mostrar_igv: directMostrarIgv,
        condiciones_extra: directCondicionesExtra.slice(0, 5),
        cierre:
          directCierre.trim() ||
          'A la espera de su pronta comunicación quedamos a su servicio.',
        origen: directOrigen,
        estadoComercial: 'Enviada',
      },
      editingQuoteId,
      simulateErrorType
    );

    setEditingQuoteId(undefined);
    setSubTab('historial_cotizaciones');
  };

  // Populate 18 demo items to test >16 automatic family split
  const handleLoadEighteenItemsDemo = () => {
    const demoFamilies = [
      { prefix: 'GANCHERA GIRATORIA MODELO', fam: 'Gancheras y Colgado', price: 12.5 },
      { prefix: 'CANASTILLA EXHIBIDORA', fam: 'Canastillas Retail', price: 145.0 },
      { prefix: 'BARANDILLA DE PROTECCION', fam: 'Barandillas y Defensas', price: 210.0 },
    ];
    const generated: QuotationLineItem[] = Array.from({ length: 18 }, (_, i) => {
      const grp = demoFamilies[i % demoFamilies.length];
      return {
        id: `it-split-${Date.now()}-${i}`,
        cantidad: 20 + (i + 1) * 5,
        precio: grp.price + i * 2,
        nombre: `${grp.prefix} #${i + 101}`,
        detalle: [`Fabricado en alambre y varilla de acero con recubrimiento electrostático.`],
        familia: grp.fam,
      };
    });
    setDirectModo('tabla');
    setDirectConcepto('SUMINISTRO DE EQUIPAMIENTO METALICO Y GANCHERAS DE PLANTA');
    setDirectItems(generated);
  };

  const enProcesoCount = quotations.filter((q) => q.estadoEmision === 'EN_PROCESO_AGENTE').length;

  return (
    <div className="space-y-4">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('productos')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'productos'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>1. Costeo Estrumetal ({productos.length} Prod.)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('horno_celindi')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'horno_celindi'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>2. Cotizador Pintura por Horneada (Celindi)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('maquinas_pozo')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'maquinas_pozo'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>3. Parámetros, {maquinas.length} Máquinas &amp; Alambres</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('emitir_directo')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'emitir_directo'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>4. Emitir Cotización Directa (Sin Costear)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('historial_cotizaciones')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'historial_cotizaciones'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FolderClock className="w-3.5 h-3.5" />
            <span>
              5. Cotizaciones Emitidas ({quotations.length}
              {enProcesoCount > 0 ? ` · ${enProcesoCount} en cola` : ''})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('quicksheet_fx')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'quicksheet_fx'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>6. Hojas Rápidas (QuickSheet &amp; fx)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('cotizar_excel')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'cotizar_excel'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>7. Cotizar como Excel (Producción Única)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('servicio_mallas')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'servicio_mallas'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>8. Servicio de Mallas (Pisos &amp; Techos)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setMachineCostingMode('posesion_operacion')}
              className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                machineCostingMode === 'posesion_operacion'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Costo de Posesión + Operación (Fuera de CI)
            </button>
            <button
              type="button"
              onClick={() => setMachineCostingMode('legado_grist')}
              className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                machineCostingMode === 'legado_grist'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Legado Grist (40% Uso / 60% en CI)
            </button>
          </div>
          <span>
            {machineCostingMode === 'posesion_operacion' ? (
              <>
                Fuente Única HH ({Math.round(unifiedRates.eficienciaHhPct * 100)}% efic.):{' '}
                <strong className="text-sky-600 dark:text-sky-400">
                  Econ. S/ {unifiedRates.tarifaHhEconomica.toFixed(2)}/h
                </strong>{' '}
                ·{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  Caja S/ {unifiedRates.tarifaHhCaja.toFixed(2)}/h
                </strong>{' '}
                · Almacén 1: +{(unifiedRates.facility.recargoAlmacen1Pct * 100).toFixed(1)}% mat.
              </>
            ) : (
              <>
                Pozo Legado (Con Máq.): S/{' '}
                {parametros.Total_pozo_mes.toLocaleString('es-PE', { maximumFractionDigits: 0 })} · Tarifa CI:{' '}
                <strong className="text-amber-600 dark:text-amber-400">S/ {parametros.Tarifa_CI_fija_hh.toFixed(2)}/hh</strong>
              </>
            )}
          </span>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: COSTEO ESTRUMETAL (39 PRODUCTOS + SIMULADOR DE PEDIDOS)
         ===================================================================== */}
      {subTab === 'productos' && (
        <div className="space-y-4">
          {selectedProduct && quoteSimulation && selectedProductPossessionMetrics && unifiedProductEconomics && (
            <div className="p-4 bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
                    Simulador Económico 6 Capas ·{' '}
                    {machineCostingMode === 'posesion_operacion'
                      ? `${
                          (parametros.Modo_costo_activo ?? 'economico') === 'economico'
                            ? 'Vista Económica Completa (Inmueble 1,403.86 m² + 82% Efic.)'
                            : 'Vista Piso de Caja (Sin Alquiler Imputado + 82% Efic.)'
                        }`
                      : 'Modo Legado Grist (40% Uso / 60% en Pozo Indirecto)'}
                  </div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedProduct.Nombre}{' '}
                    {selectedProduct.Etiqueta && (
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({selectedProduct.Etiqueta} · Volumen {selectedProduct.Volumen})
                      </span>
                    )}
                  </h3>
                </div>

                <div className="flex flex-wrap items-end gap-2 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Producto a Cotizar</label>
                    <select
                      value={selectedProduct.id}
                      onChange={(e) => {
                        setSelectedProductId(Number(e.target.value));
                        setCustomPriceOffered(0);
                      }}
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-medium max-w-xs"
                    >
                      {productos.map((p) => {
                        const pm = calculateEstrumetalProductPossessionCost(
                          p,
                          parametros,
                          maquinas,
                          horasMaquina
                        );
                        const cUnit =
                          machineCostingMode === 'posesion_operacion'
                            ? pm.costoUnitReal
                            : p.Costo_unit;
                        return (
                          <option key={p.id} value={p.id}>
                            #{p.id} · {p.Nombre} (Base S/ {cUnit.toFixed(2)})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Cantidad Lote (u)</label>
                    <input
                      type="number"
                      min={1}
                      value={quoteQty}
                      onChange={(e) => setQuoteQty(Math.max(1, Number(e.target.value)))}
                      className="w-20 px-2 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">
                      Precio Ofrecido (0 = Sug.)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={customPriceOffered}
                      onChange={(e) => setCustomPriceOffered(Math.max(0, Number(e.target.value)))}
                      className="w-24 px-2 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendCostedProductToEmitter}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar al Emisor PDF →</span>
                  </button>
                </div>
              </div>

              {/* Economic Controls Bar: Client Credit History + Batch Setup + Material Family + Matrix Tooling + Cash/Economic Toggle */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-xs">
                <div className="lg:col-span-2">
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Cliente SUNAT (Historial de Pago)
                  </label>
                  <select
                    value={selectedCostingClientId}
                    onChange={(e) => setSelectedCostingClientId(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">Cliente Estándar / Contado (0d)</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.Razon_social}
                        {c.Dias_pago_prom ? ` (${Math.round(c.Dias_pago_prom)}d real)` : ''}
                        {c.Vencido_hoy > 0 ? ` · Venc. S/${Math.round(c.Vencido_hoy).toLocaleString('es-PE')}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Plazo Pactado</label>
                  <select
                    value={agreedCreditDays}
                    onChange={(e) => setAgreedCreditDays(Number(e.target.value))}
                    className="w-full px-2 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  >
                    <option value={0}>Contado (0d)</option>
                    <option value={15}>Crédito 15d</option>
                    <option value={30}>Crédito 30d</option>
                    <option value={45}>Crédito 45d</option>
                    <option value={60}>Crédito 60d</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Familia Merma</label>
                  <select
                    value={selectedMaterialFamily}
                    onChange={(e) => setSelectedMaterialFamily(e.target.value as MaterialFamilyKey)}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  >
                    <option value="alambre">Alambre ({((parametros.Merma_alambre ?? 0.045) * 100).toFixed(1)}%)</option>
                    <option value="plancha_laser">Plancha/Láser ({((parametros.Merma_plancha_laser ?? 0.15) * 100).toFixed(1)}%)</option>
                    <option value="tubo_perfil">Tubos/Perfiles ({((parametros.Merma_tubo_perfil ?? 0.08) * 100).toFixed(1)}%)</option>
                    <option value="pintura_polvo">Pintura Polvo ({((parametros.Merma_pintura_polvo ?? 0.12) * 100).toFixed(1)}%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Setup Fijo Lote (hh)</label>
                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    value={batchSetupHh}
                    onChange={(e) => setBatchSetupHh(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2 py-1.5 font-mono text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Matriz / Utillaje (S/)</label>
                  <input
                    type="number"
                    step="50"
                    min={0}
                    value={amortizacionMatrizLote}
                    onChange={(e) => setAmortizacionMatrizLote(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2 py-1.5 font-mono text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-col justify-end gap-1">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={applyCreditSurcharge}
                      onChange={(e) => setApplyCreditSurcharge(e.target.checked)}
                      className="rounded border-slate-400"
                    />
                    <span>Recargo Financiero</span>
                  </label>
                  {onUpdateParametros && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateParametros((prev) => ({
                          ...prev,
                          Modo_costo_activo:
                            (prev.Modo_costo_activo ?? 'economico') === 'economico'
                              ? 'caja'
                              : 'economico',
                        }))
                      }
                      className="px-2 py-1 text-[10.5px] font-mono font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white transition-colors cursor-pointer"
                    >
                      Vista: {(parametros.Modo_costo_activo ?? 'economico') === 'economico' ? 'Económico' : 'Caja'} ⇄
                    </button>
                  )}
                </div>
              </div>

              {/* Client Credit Risk Alert Banner */}
              {unifiedProductEconomics.creditSurcharge.alertaCredito && (
                <div
                  className={`p-2.5 rounded border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    unifiedProductEconomics.creditSurcharge.nivelRiesgo === 'alto'
                      ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{unifiedProductEconomics.creditSurcharge.alertaCredito}</span>
                  </div>
                  <span className="font-mono font-bold tabular-nums">
                    Exposición: {unifiedProductEconomics.creditSurcharge.diasExposicionEfectivos.toFixed(0)}d · Recargo +{(unifiedProductEconomics.creditSurcharge.recargoTotalPct * 100).toFixed(2)}%
                  </span>
                </div>
              )}

              {/* 6-Layer Economic Costing Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono tabular-nums">
                <div
                  className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                  data-fx-label="MATERIAL + MERMA + ALMACÉN 1"
                  data-fx-value={`S/ ${unifiedProductEconomics.materialTotalEconomicoUnit.toFixed(2)}`}
                  data-fx-row={selectedProduct.Nombre}
                  data-fx-formula={`# Capa 1: Material + Merma Diferenciada + Almacén 1 (${unifiedRates.facility.areaAlmacen1M2} m²)\nmat_sin_merma = ${unifiedProductEconomics.materialBaseSinMermaUnit.toFixed(4)}\nmat_con_merma = mat_sin_merma * (1 + ${unifiedProductEconomics.mermaAplicadaPct.toFixed(4)})  # S/ ${unifiedProductEconomics.materialConMermaUnit.toFixed(2)}\nrecargo_almacen_1 = mat_con_merma * ${unifiedRates.facility.recargoAlmacen1Pct.toFixed(4)}  # +S/ ${unifiedProductEconomics.recargoAlmacen1Unit.toFixed(2)}`}
                >
                  <div className="text-[11px] font-sans text-slate-500">1. Material + Merma + Alm. 1</div>
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    S/ {unifiedProductEconomics.materialTotalEconomicoUnit.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Merma {(unifiedProductEconomics.mermaAplicadaPct * 100).toFixed(1)}% · Alm.1 +S/ {unifiedProductEconomics.recargoAlmacen1Unit.toFixed(2)}
                  </div>
                </div>

                <div
                  className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                  data-fx-label="SETUP LOTE + CONVERSIÓN HH"
                  data-fx-value={`S/ ${(
                    (parametros.Modo_costo_activo ?? 'economico') === 'caja'
                      ? unifiedProductEconomics.setupUnitCaja + unifiedProductEconomics.conversionUnitCaja
                      : unifiedProductEconomics.setupUnitEconomico + unifiedProductEconomics.conversionUnitEconomico
                  ).toFixed(2)}`}
                  data-fx-row={`${quoteQty} u · Eficiencia ${Math.round(unifiedRates.eficienciaHhPct * 100)}%`}
                  data-fx-formula={`# Capas 2 y 3: Setup Fijo Lote + Conversión HH (82% Efic.)\nsetup_unit = (${unifiedProductEconomics.setupHhLote} * ${unifiedRates.tarifaHhActiva.toFixed(2)}) / ${quoteQty}  # S/ ${((parametros.Modo_costo_activo ?? 'economico') === 'caja' ? unifiedProductEconomics.setupUnitCaja : unifiedProductEconomics.setupUnitEconomico).toFixed(2)}\nconversion_unit = (${selectedProduct.HT_cotizar} / 100) * ${unifiedRates.tarifaHhActiva.toFixed(2)}`}
                >
                  <div className="text-[11px] font-sans text-slate-500">2. Setup Lote + Conv. HH</div>
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    S/{' '}
                    {(
                      ((parametros.Modo_costo_activo ?? 'economico') === 'caja'
                        ? unifiedProductEconomics.setupUnitCaja + unifiedProductEconomics.conversionUnitCaja
                        : unifiedProductEconomics.setupUnitEconomico + unifiedProductEconomics.conversionUnitEconomico)
                    ).toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Setup {unifiedProductEconomics.setupHhLote}h/{quoteQty}u: S/{' '}
                    {((parametros.Modo_costo_activo ?? 'economico') === 'caja'
                      ? unifiedProductEconomics.setupUnitCaja
                      : unifiedProductEconomics.setupUnitEconomico
                    ).toFixed(2)}{' '}
                    · Tarifa S/ {unifiedRates.tarifaHhActiva.toFixed(2)}/h
                  </div>
                </div>

                <div
                  className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                  data-fx-label="POSESIÓN + OPERACIÓN MÁQUINA"
                  data-fx-value={`S/ ${(
                    unifiedProductEconomics.posesionMaqUnit +
                    unifiedProductEconomics.operacionMaqUnit +
                    unifiedProductEconomics.matrizToolingUnit
                  ).toFixed(2)}`}
                  data-fx-row={selectedProduct.Nombre}
                >
                  <div className="text-[11px] font-sans text-slate-500">
                    3. Posesión + Op. Máq {unifiedProductEconomics.matrizToolingUnit > 0 ? '+ Matriz' : ''}
                  </div>
                  <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                    S/{' '}
                    {(
                      unifiedProductEconomics.posesionMaqUnit +
                      unifiedProductEconomics.operacionMaqUnit +
                      unifiedProductEconomics.matrizToolingUnit
                    ).toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Pos. S/ {unifiedProductEconomics.posesionMaqUnit.toFixed(2)} + Op. S/ {unifiedProductEconomics.operacionMaqUnit.toFixed(2)}
                    {unifiedProductEconomics.matrizToolingUnit > 0
                      ? ` + Matr. S/ ${unifiedProductEconomics.matrizToolingUnit.toFixed(2)}`
                      : ''}
                  </div>
                </div>

                <div
                  className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                  data-fx-label="COSTO CAJA VS ECONÓMICO"
                  data-fx-value={`S/ ${unifiedProductEconomics.costoCajaUnit.toFixed(2)} / S/ ${unifiedProductEconomics.costoEconomicoUnit.toFixed(2)}`}
                  data-fx-row={selectedProduct.Nombre}
                  data-fx-formula={`# Piso de Caja (Sin Alquiler) vs Costo Económico Completo (Con 1,403.86 m² VES)\ncosto_caja_unit = ${unifiedProductEconomics.costoCajaUnit.toFixed(2)}\ncosto_economico_unit = ${unifiedProductEconomics.costoEconomicoUnit.toFixed(2)}`}
                >
                  <div className="text-[11px] font-sans text-slate-500">4. Piso Caja / Económico</div>
                  <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    S/ {unifiedProductEconomics.costoCajaUnit.toFixed(2)} / S/ {unifiedProductEconomics.costoEconomicoUnit.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Caja (desembolso) vs Económico (con VES)
                  </div>
                </div>

                <div
                  className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                  data-fx-label="PRECIO SUGERIDO + RECARGO FINANCIERO"
                  data-fx-value={`S/ ${quoteSimulation.unitLista.toFixed(2)}`}
                  data-fx-row={`${unifiedProductEconomics.creditSurcharge.diasExposicionEfectivos.toFixed(0)} días crédito`}
                  data-fx-formula={`# Margen sobre Venta vs Markup + Recargo Financiero\nprecio_margen = ${unifiedProductEconomics.costoActivoUnit.toFixed(2)} / (1 - ${unifiedProductEconomics.margenObjetivoPct.toFixed(2)})  # S/ ${unifiedProductEconomics.precioListaBaseSinFinancieroUnit.toFixed(2)}\nprecio_markup_35 = ${unifiedProductEconomics.costoActivoUnit.toFixed(2)} * 1.35  # S/ ${unifiedProductEconomics.precioMarkupReferenciaUnit.toFixed(2)} (Margen real 25.9%)\nrecargo_fin = +${(unifiedProductEconomics.creditSurcharge.recargoTotalPct * 100).toFixed(2)}% -> Final S/ ${unifiedProductEconomics.precioSugeridoFinalUnit.toFixed(2)}`}
                >
                  <div className="text-[11px] font-sans text-slate-500">5. Precio Lista (+Financ.)</div>
                  <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    S/ {quoteSimulation.unitLista.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Markup +35% (=25.9% mg): S/ {unifiedProductEconomics.precioMarkupReferenciaUnit.toFixed(2)}
                    {applyCreditSurcharge && unifiedProductEconomics.creditSurcharge.recargoTotalPct > 0
                      ? ` · Fin +${(unifiedProductEconomics.creditSurcharge.recargoTotalPct * 100).toFixed(1)}%`
                      : ''}
                  </div>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="text-[11px] font-sans text-slate-500">
                    6. Utilidad Lote ({quoteSimulation.qty} u)
                  </div>
                  <div
                    className={`text-base font-bold mt-0.5 ${
                      quoteSimulation.totalProfit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    S/ {quoteSimulation.totalProfit.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                    Caja: S/ {quoteSimulation.totalProfitCaja.toFixed(0)} · {quoteSimulation.pctCapacidadMes.toFixed(1)}% cap. ({quoteSimulation.htTotalPedido.toFixed(1)} hh)
                  </div>
                </div>
              </div>

              {/* Etapas de Mano de Obra & Horas Máquina Breakdown (Posesión + Operación) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
                    <span>Mano de Obra &amp; Conversión Unificada por 100u (`Etapas`)</span>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      Tarifa Activa: S/ {unifiedRates.tarifaHhActiva.toFixed(2)}/hh ({Math.round(unifiedRates.eficienciaHhPct * 100)}% efic.)
                    </span>
                  </div>
                  {selectedProductEtapas.length === 0 ? (
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      Usa HT global ({selectedProduct.HT_cotizar} hh cada 100 unidades × S/{' '}
                      {unifiedRates.tarifaHhActiva.toFixed(2)}/hh = S/{' '}
                      {(selectedProduct.HT_cotizar * unifiedRates.tarifaHhActiva).toFixed(2)} / 100u) + Setup fijo lote {unifiedProductEconomics.setupHhLote} hh.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                      {selectedProductEtapas.map((et) => (
                        <div
                          key={et.id}
                          className="px-2 py-1 bg-slate-50 dark:bg-slate-800/70 rounded flex items-center justify-between"
                        >
                          <span className="font-sans text-slate-600 dark:text-slate-300 truncate">
                            {et.Etapa}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {et.HH_estimado} hh
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span>Costo de Posesión + Operación de Máquinas por 100u (`Horas_maquina`)</span>
                    <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                      Posesión: S/ {selectedProductPossessionMetrics.costoPosesion100.toFixed(2)} + Op.: S/{' '}
                      {selectedProductPossessionMetrics.costoOperacion100.toFixed(2)} ={' '}
                      <strong>S/ {selectedProductPossessionMetrics.costoMaquinaTotal100.toFixed(2)}</strong>
                    </span>
                  </div>
                  {selectedProductPossessionMetrics.machineLines.length === 0 ? (
                    <div className="text-slate-400 text-[11px]">
                      Estación ligera por defecto: Posesión S/{' '}
                      {selectedProductPossessionMetrics.costoPosesion100.toFixed(2)} + Operación S/{' '}
                      {selectedProductPossessionMetrics.costoOperacion100.toFixed(2)} por 100u.
                    </div>
                  ) : (
                    <div className="space-y-1.5 font-mono text-[11px]">
                      {selectedProductPossessionMetrics.machineLines.map((hm) => (
                        <div
                          key={hm.id}
                          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/70 rounded flex flex-wrap items-center justify-between gap-2"
                        >
                          <span className="font-sans font-medium text-slate-700 dark:text-slate-200">
                            {hm.maquinaNombre} ({hm.horas100}h · {Math.round(hm.pctEncendidoReal * 100)}% encendido anual)
                          </span>
                          <span className="text-slate-500">
                            Posesión S/ {hm.costoPosesionHora.toFixed(2)}/h + Op. S/ {hm.costoOperacionHora.toFixed(2)}/h
                          </span>
                          <span className="font-bold text-sky-600 dark:text-sky-400">
                            S/ {hm.total100.toFixed(2)}{' '}
                            <span className="text-[10px] font-normal text-slate-400">
                              (Legado: S/ {hm.costoLegado100.toFixed(2)})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Search Bar for 39 Products Table */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Buscar producto Estrumetal (ej. Canastilla, Barandilla, Prodac)..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Haz clic en cualquier fila para auditar su Costo de Posesión, Costo de Operación y CI Limpio.
            </div>
          </div>

          {/* All 39 Products Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-3 font-semibold">ID · Producto Estrumetal</th>
                  <th className="py-2.5 px-3 font-semibold">Familia</th>
                  <th className="py-2.5 px-3 font-semibold">Desarrollo Alambre / Varilla (mm)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Material (S/)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">HT (100u)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Posesión+Op. Máq</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Costo Unit.</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Precio Lista</th>
                  <th className="py-2.5 px-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredProductos.map((p) => {
                  const isSelected = selectedProduct?.id === p.id;
                  const pm = calculateEstrumetalProductPossessionCost(
                    p,
                    parametros,
                    maquinas,
                    horasMaquina
                  );
                  const usePos = machineCostingMode === 'posesion_operacion';
                  const maqUnit = usePos
                    ? pm.costoPosesionUnit + pm.costoOperacionUnit
                    : p.Desgaste_uso_100 / 100;
                  const costoUnit = usePos ? pm.costoUnitReal : p.Costo_unit;
                  const precioLista = usePos ? pm.precioListaReal : p.Precio_lista;

                  const specs: string[] = [];
                  if (p.Alambre_2 > 0) specs.push(`Al.2mm: ${p.Alambre_2}`);
                  if (p.Alambre_3 > 0) specs.push(`Al.3mm: ${p.Alambre_3}`);
                  if (p.Alambre_4 > 0) specs.push(`Al.4mm: ${p.Alambre_4}`);
                  if (p.Alambre_5 > 0) specs.push(`Al.5mm: ${p.Alambre_5}`);
                  if (p.Varilla_6 > 0) specs.push(`Var.6mm: ${p.Varilla_6}`);
                  if (p.Varilla_9 > 0) specs.push(`Var.9mm: ${p.Varilla_9}`);
                  if (p.Galv_8 > 0) specs.push(`Galv#8: ${p.Galv_8}`);
                  if (p.Galv_10 > 0) specs.push(`Galv#10: ${p.Galv_10}`);
                  if (p.Galv_12 > 0) specs.push(`Galv#12: ${p.Galv_12}`);
                  if (p.Material_otro > 0) specs.push(`Otro: S/ ${p.Material_otro.toFixed(2)}`);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProductId(p.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-sky-500/10 dark:bg-sky-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-sky-600 dark:text-sky-400 mr-1.5">#{p.id}</span>
                        {p.Nombre}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {p.Etiqueta || 'General'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {specs.length > 0 ? specs.join(' · ') : 'Chapa / Maquila'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        S/ {p.Material.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {p.HT_cotizar.toFixed(2)} hh
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-600 dark:text-sky-400">
                        S/ {maqUnit.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                        S/ {costoUnit.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        S/ {precioLista.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {p.Estado === 'OK' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>OK</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{p.Estado}</span>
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

      {/* =====================================================================
          SUB-TAB 2: COTIZADOR DE PINTURA ELECTROSTATICA (G0-G4 + GLP + TRIPLE CUBA + DETRACCION 037)
         ===================================================================== */}
      {subTab === 'horno_celindi' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 rounded text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Modo de Cotización de Pintura Electrostática:
              </span>
              <button
                type="button"
                onClick={() => setPaintSubMode('matriz_g0_g4')}
                className={`px-3 py-1 rounded font-semibold transition-colors ${
                  paintSubMode === 'matriz_g0_g4'
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                }`}
              >
                Matriz Avanzada G0–G4 · GLP (S/ 23.83) · Triple Cuba · Detracción 037 (12%)
              </button>
              <button
                type="button"
                onClick={() => setPaintSubMode('horneada_celindi')}
                className={`px-3 py-1 rounded font-semibold transition-colors ${
                  paintSubMode === 'horneada_celindi'
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                }`}
              >
                Simulador Rápido por Horneada (Celindi 20% Comisión)
              </button>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              Haz clic en cualquier celda <strong className="text-emerald-600 dark:text-emerald-400">fx</strong> para abrir el Inspector de Fórmulas
            </span>
          </div>

          {/* Unified Celindi Oven Economics: 23 real bakes/month + Oven Possession + 150 m² Paint Zone Rent + Medido vs Supuesto */}
          <CelindiUnifiedOvenPanel
            paramPintura={localParamPintura}
            paramPlanta={parametros}
            maquinas={maquinas}
            unifiedTarifaHh={unifiedRates.tarifaHhActiva}
            onUpdateParamPintura={setLocalParamPintura}
          />

          {paintSubMode === 'matriz_g0_g4' ? (
            <PaintQuoterView
              paintQuote={rescuedPaintQuote}
              onUpdatePaintQuote={setRescuedPaintQuote}
              oxidationMethods={rescuedOxidationMethods}
              onUpdateOxidationMethods={setRescuedOxidationMethods}
              paintParams={rescuedPaintParams}
              onUpdatePaintParams={setRescuedPaintParams}
              powderCatalog={rescuedPowderCatalog}
              onUpdatePowderCatalog={setRescuedPowderCatalog}
              rawMaterials={rescuedMaterials}
              onUpdateRawMaterials={setRescuedMaterials}
              machines={rescuedMachines}
              onUpdateMachines={setRescuedMachines}
              exchangeRate={3.75}
              onSendPaintQuoteToDirectQuoter={(paintQuote, commercialText, totalNoIgvPen) => {
                setEditingQuoteId(undefined);
                setDirectOrigen('Horno Celindi');
                setDirectModo('descriptivo');
                setClienteNombre(paintQuote.clientName);
                setDirectConcepto(
                  `SERVICIO DE PINTURA ELECTROSTÁTICA AL HORNO · ${paintQuote.code}`
                );
                const lines = commercialText
                  .split('\n')
                  .map((l) => l.trim())
                  .filter((l) => l.length > 0);
                setDirectCuerpo(
                  lines.map((ln, idx) => ({
                    id: `ln-paint-${Date.now()}-${idx}`,
                    t: ln,
                    b: idx === 0 || ln.endsWith(':'),
                    u: idx === 0,
                    c: idx === 0 ? 'navy' : 'black',
                    i: idx === 0 ? 0 : 1,
                  }))
                );
                setDirectResumen([
                  ['Servicio de Pintura Electrostática:', `S/. ${totalNoIgvPen.toFixed(2)}`],
                ]);
                setDirectTotalDescriptivo(Math.round(totalNoIgvPen * 100) / 100);
                setDirectTotalLabel('IMPORTE TOTAL SERVICIO PINTURA:');
                setSubTab('emitir_directo');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
                      Celindi Industrial · Servicio de Pintura Electrostática en Polvo
                    </div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    Cotizador por Horneada (Horno Estacionario {paramPintura.Largo_util_horno_m}m ×{' '}
                    {paramPintura.Ancho_util_horno_m}m × {paramPintura.Alto_util_horno_m}m)
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300">
                    Capacidad Libre: {paramPintura.Capacidad_libre_mes} / {paramPintura.Capacidad_mes} horneadas/mes
                  </span>
                  <button
                    type="button"
                    onClick={handleSendOvenBatchToEmitter}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar al Emisor PDF →</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    N° de Horneadas del Pedido
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={104}
                    value={ovenBatchesCount}
                    onChange={(e) => setOvenBatchesCount(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-1.5 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <span className="text-[11px] text-slate-400">
                    Ciclo estimado: {ovenBatchesCount * paramPintura.Ciclo_horas} horas de horno
                  </span>
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Peso Estimado del Lote (kg)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={ovenTotalWeightKg}
                    onChange={(e) => setOvenTotalWeightKg(Math.max(10, Number(e.target.value)))}
                    className="w-full px-3 py-1.5 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <span className="text-[11px] text-slate-400">
                    Máx. {paramPintura.Capacidad_kg_horneada} kg por horneada ({paramPintura.Puntos_colgado} puntos colgado)
                  </span>
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tarifa Base por Horneada (S/)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={10}
                    value={ovenPricePerBatch}
                    onChange={(e) => setOvenPricePerBatch(Math.max(100, Number(e.target.value)))}
                    className="w-full px-3 py-1.5 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <div className="flex items-center gap-1 mt-1">
                    {[
                      { label: 'Piso S/320', val: 320 },
                      { label: 'Min S/450', val: 450 },
                      { label: 'Med S/550', val: 550 },
                      { label: 'Max S/650', val: 650 },
                    ].map((b) => (
                      <button
                        key={b.val}
                        type="button"
                        onClick={() => setOvenPricePerBatch(b.val)}
                        className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white rounded transition-colors"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 rounded text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={includeDecapado}
                    onChange={(e) => setIncludeDecapado(e.target.checked)}
                    className="rounded border-slate-400"
                  />
                  <span>
                    Aplicar Recargo por Decapado / Remoción de Pintura Previa (+S/ {paramPintura.Recargo_decapado} / horneada)
                  </span>
                </label>
                <span className="font-mono text-slate-500">
                  Comisión Comercial Celindi: {(paramPintura.Comision_pct * 100).toFixed(0)}%
                </span>
              </div>

              {/* Financial Results Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="text-[11px] font-sans text-slate-500">Facturación Total</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    S/ {ovenCalculation.totalRevenue.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-400">
                    S/ {(ovenCalculation.totalRevenue / Math.max(1, ovenTotalWeightKg)).toFixed(2)} por kg
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="text-[11px] font-sans text-slate-500">Costo Marginal Total</div>
                  <div className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    S/ {ovenCalculation.totalMarginalCost.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-400">
                    S/ {ovenCalculation.marginalPerBatch.toFixed(2)} / horneada
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="text-[11px] font-sans text-slate-500">Comisión Celindi (20%)</div>
                  <div className="text-lg font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                    S/ {ovenCalculation.comisionCelindi.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-400">
                    Pedido A · Clientes Nuevos
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                  <div className="text-[11px] font-sans text-slate-500">Contribución Neta Planta</div>
                  <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    S/ {ovenCalculation.netContributionPlanta.toFixed(2)}
                  </div>
                  <div className="text-[10px] font-sans text-slate-400">
                    Margen bruto {ovenCalculation.marginContributionPct.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Marginal Cost Breakdown per Oven Batch */}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                Estructura de Costo Marginal por Horneada (`Param_pintura`)
              </div>

              <div className="space-y-2 font-mono tabular-nums">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-sans text-slate-600 dark:text-slate-300">GLP por horneada (2h):</span>
                  <span className="font-semibold">S/ {paramPintura.GLP_horneada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-sans text-slate-600 dark:text-slate-300">
                    Químicos Pretratamiento (Pharus):
                  </span>
                  <span className="font-semibold">S/ {paramPintura.Quimicos_horneada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-sans text-slate-600 dark:text-slate-300">Energía Eléctrica Horno:</span>
                  <span className="font-semibold">S/ {paramPintura.Energia_horneada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-sans text-slate-600 dark:text-slate-300">EPP Operadores Pintura:</span>
                  <span className="font-semibold">S/ {paramPintura.EPP_horneada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-sans text-slate-600 dark:text-slate-300">Consumibles Colgado/Alambre:</span>
                  <span className="font-semibold">S/ {paramPintura.Consumibles_horneada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-100 dark:bg-slate-800 px-2 rounded font-bold text-slate-900 dark:text-slate-100">
                  <span className="font-sans">Total Costo Marginal:</span>
                  <span>S/ {paramPintura.Costo_marginal_horneada.toFixed(2)} / horneada</span>
                </div>
              </div>

              <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                {paramPintura.Notas}
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: INMUEBLE 1,403.86 m² + FUENTE ÚNICA HH + 15 MAQUINAS ESTRUMETAL & MATERIALES
         ===================================================================== */}
      {subTab === 'maquinas_pozo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Unified Facility Rent (1,403.86 m² VES) + Electrical Cleanup + 82% Efficiency HH Source of Truth */}
          <EconomicCostingFacilityPanel
            parametros={parametros}
            unifiedRates={unifiedRates}
            onUpdateParametros={onUpdateParametros}
          />

          {/* Top Engineering Summary: Separation of Costo de Posesión from Indirect Costs */}
          <div className="lg:col-span-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
                  Ingeniería de Costos de Maquinaria · Separación de Costos Indirectos (`Costo_posesion_hora` + `Costo_operacion_hora`)
                </div>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  Variable &ldquo;Costo de Posesión&rdquo; (Con % Encendido Real &lt; 100% del Año) + &ldquo;Costo de Operación&rdquo;
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Las máquinas se retiran del pozo de Costos Indirectos de Hora-Hombre. Cada equipo recupera el 100% de su reposición en sus horas reales encendidas al año mediante su <strong>Costo de Posesión</strong>, más su <strong>Costo de Operación</strong> (energía kW + gases/consumibles/mantenimiento).
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2.5 text-xs font-mono">
                <div>
                  <label className="block font-sans text-[10px] text-slate-500 mb-0.5">
                    Horas Turno / Mes (100%)
                  </label>
                  <input
                    type="number"
                    min={80}
                    max={720}
                    value={parametros.Horas_maquina_mes}
                    onChange={(e) =>
                      handleUpdateShiftOrEnergyParam(
                        Number(e.target.value) || 208,
                        parametros.Tarifa_energia_kwh || 0.65
                      )
                    }
                    className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right font-bold"
                  />
                </div>
                <div>
                  <label className="block font-sans text-[10px] text-slate-500 mb-0.5">
                    Tarifa Luz (S/ / kWh)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.1}
                    value={parametros.Tarifa_energia_kwh || 0.65}
                    onChange={(e) =>
                      handleUpdateShiftOrEnergyParam(
                        parametros.Horas_maquina_mes,
                        Number(e.target.value) || 0.65
                      )
                    }
                    className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right font-bold"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyRotationUptimePreset(0.6, 0.45, 0.25)}
                    className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-sans font-semibold rounded text-xs cursor-pointer whitespace-nowrap"
                  >
                    Preset Realista (60% / 45% / 25%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyRotationUptimePreset(1.0, 1.0, 1.0)}
                    className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-sans font-medium rounded text-xs cursor-pointer whitespace-nowrap"
                  >
                    Simular 100% Turno (208h)
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Key Audit Cards */}
            {(() => {
              const laser = maquinas.find((m) => m.id === 1) || maquinas[0];
              const totalDepMesParque = maquinas.reduce((acc, m) => acc + m.Dep_mes, 0);
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                    <div className="font-sans text-[11px] text-slate-500">
                      1. Costos Indirectos Limpios (Sin Máquinas)
                    </div>
                    <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      S/ {cleanPlantIndirects.tarifaCiLimpiaHh.toFixed(2)} / HH
                    </div>
                    <div className="font-sans text-[11px] text-slate-500 mt-1">
                      Pozo CI baja de S/ {parametros.Total_pozo_mes.toLocaleString('es-PE', { maximumFractionDigits: 0 })} a{' '}
                      <strong>S/ {cleanPlantIndirects.pozoCiLimpioMes.toLocaleString('es-PE', { maximumFractionDigits: 0 })}/mes</strong>{' '}
                      (se retiran S/ {parametros.Desgaste_tiempo_mes.toFixed(0)}/mes de máquinas).
                    </div>
                  </div>

                  {laser && (
                    <>
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                        <div className="font-sans text-[11px] text-slate-500">
                          2. Costo de Posesión · {laser.Maquina}
                        </div>
                        <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                          S/ {laser.Costo_posesion_hora.toFixed(2)} / h efectiva
                        </div>
                        <div className="font-sans text-[11px] text-slate-500 mt-1">
                          Al <strong>{Math.round(laser.Pct_encendido_real * 100)}% encendido</strong> ({laser.Horas_efectivas_mes} h/mes = {laser.Horas_efectivas_anio.toFixed(0)} h/año): Base 100% S/ {laser.Dep_hora_100pct.toFixed(2)} + Standby S/ {laser.Recargo_inactividad_hora.toFixed(2)}.
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                        <div className="font-sans text-[11px] text-slate-500">
                          3. Costo Operación + Tarifa Total · {laser.Maquina}
                        </div>
                        <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          Op. S/ {laser.Costo_operacion_hora.toFixed(2)}/h → Total S/ {laser.Tarifa_total_hora.toFixed(2)}/h
                        </div>
                        <div className="font-sans text-[11px] text-slate-500 mt-1">
                          Energía ({laser.Potencia_kW} kW): S/ {laser.Energia_hora.toFixed(2)}/h + Gases/Lentes/Mant.: S/ {laser.Consumibles_mant_hora.toFixed(2)}/h.
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
                        <div className="font-sans text-[11px] text-slate-500">
                          4. Auditoría de Reposición ({laser.Maquina})
                        </div>
                        <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {laser.Anios_reposicion_posesion.toFixed(1)} años (Vida: {laser.Vida_anios} años)
                        </div>
                        <div className="font-sans text-[11px] text-slate-500 mt-1">
                          Corrige los <strong className="text-amber-600 dark:text-amber-400">{laser.Anios_reposicion_legado.toFixed(1)} años</strong> que daba la tarifa legada (S/ {laser.Tarifa_uso_hora.toFixed(2)}/h). Parque total: S/ {totalDepMesParque.toFixed(0)}/mes.
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Full-Width 14 Machines Table with Costo de Posesión + Costo de Operación */}
          <div className="lg:col-span-3 border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-500" />
                <span>
                  Parque de {maquinas.length} Máquinas de Planta (`Maquinas` · 2 Excéntricas Separadas · Variable &ldquo;Costo de Posesión&rdquo; + &ldquo;Costo de Operación&rdquo;)
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Haz clic en cualquier celda gris acero (<code>fx</code>) para auditar su fórmula en el Inspector
              </span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2 px-2.5">Máquina / Rotación</th>
                  <th className="py-2 px-2.5 text-right"># Valor Reposición (S/)</th>
                  <th className="py-2 px-2 text-right"># Vida</th>
                  <th className="py-2 px-2.5 text-right"># % Encendido Real / Año</th>
                  <th className="py-2 px-2.5 text-right">fx Costo de Posesión / h</th>
                  <th className="py-2 px-2 text-right"># kW / Gases+Mant</th>
                  <th className="py-2 px-2.5 text-right">fx Costo Operación / h</th>
                  <th className="py-2 px-2.5 text-right">fx Tarifa Total / h</th>
                  <th className="py-2 px-2.5 text-right">Reposición (Real vs Legado)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {maquinas.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-2.5 font-sans">
                      <input
                        type="text"
                        aria-label={`Nombre máquina ${m.id}`}
                        value={m.Maquina}
                        onChange={(e) =>
                          handleUpdateMaquinaField(m.id, {
                            Maquina: e.target.value,
                          })
                        }
                        className="w-full min-w-[180px] px-1.5 py-0.5 bg-transparent hover:bg-white/60 dark:hover:bg-slate-950/80 focus:bg-white dark:focus:bg-slate-950 border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-sky-500 rounded font-semibold text-slate-900 dark:text-slate-100 text-xs outline-none"
                      />
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 px-1.5">
                        <select
                          aria-label={`Rotación ${m.Maquina}`}
                          value={m.Rotacion}
                          onChange={(e) =>
                            handleUpdateMaquinaField(m.id, {
                              Rotacion: e.target.value,
                            })
                          }
                          className="bg-transparent border border-slate-300/70 dark:border-slate-700 rounded px-1 py-0 text-[10px] text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <option value="alta">Rotación alta</option>
                          <option value="media">Rotación media</option>
                          <option value="baja">Rotación baja</option>
                        </select>
                        <span>· Dep. 100%: S/ {m.Dep_mes.toFixed(0)}/mes</span>
                      </div>
                    </td>

                    <td className="py-2 px-2.5 text-right">
                      <input
                        type="number"
                        step="1000"
                        min={0}
                        aria-label={`Valor reposición ${m.Maquina}`}
                        value={m.Precio}
                        onChange={(e) =>
                          handleUpdateMaquinaField(m.id, {
                            Precio: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-28 px-2 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right font-semibold"
                      />
                    </td>

                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        aria-label={`Vida útil años ${m.Maquina}`}
                        value={m.Vida_anios}
                        onChange={(e) =>
                          handleUpdateMaquinaField(m.id, {
                            Vida_anios: Math.max(1, Number(e.target.value) || 10),
                          })
                        }
                        className="w-16 px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right"
                      />
                      <span className="text-[10px] text-slate-400 ml-1">a</span>
                    </td>

                    <td className="py-2 px-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          min={5}
                          max={100}
                          step={5}
                          aria-label={`Porcentaje encendido anual ${m.Maquina}`}
                          value={Math.round(m.Pct_encendido_real * 100)}
                          onChange={(e) =>
                            handleUpdateMaquinaField(m.id, {
                              Pct_encendido_real:
                                Math.min(100, Math.max(5, Number(e.target.value) || 50)) / 100,
                            })
                          }
                          className="w-16 px-1.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right font-bold text-sky-600 dark:text-sky-400"
                        />
                        <span className="text-[11px] text-slate-500">%</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {m.Horas_efectivas_mes.toFixed(1)} h/mes ({m.Horas_efectivas_anio.toFixed(0)} h/año)
                      </div>
                    </td>

                    <td
                      className="py-2 px-2.5 text-right grist-cell-fx"
                      data-fx-label="COSTO DE POSESIÓN / HORA"
                      data-fx-row={m.Maquina}
                    >
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        S/ {m.Costo_posesion_hora.toFixed(2)} /h
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        100%: S/ {m.Dep_hora_100pct.toFixed(2)} + Inact: S/ {m.Recargo_inactividad_hora.toFixed(2)}
                      </div>
                    </td>

                    <td className="py-2 px-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          aria-label={`Potencia kW ${m.Maquina}`}
                          value={m.Potencia_kW}
                          onChange={(e) =>
                            handleUpdateMaquinaField(m.id, {
                              Potencia_kW: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 px-1.5 py-0.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right text-[11px]"
                          title="Potencia efectiva (kW)"
                        />
                        <span className="text-[10px] text-slate-400">kW</span>
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          aria-label={`Consumibles y mantenimiento por hora ${m.Maquina}`}
                          value={m.Consumibles_mant_hora}
                          onChange={(e) =>
                            handleUpdateMaquinaField(m.id, {
                              Consumibles_mant_hora: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 px-1.5 py-0.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right text-[11px]"
                          title="Gases, consumibles y mantenimiento (S/ / h)"
                        />
                        <span className="text-[10px] text-slate-400">S//h</span>
                      </div>
                    </td>

                    <td
                      className="py-2 px-2.5 text-right grist-cell-fx"
                      data-fx-label="COSTO DE OPERACIÓN / HORA"
                      data-fx-row={m.Maquina}
                    >
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        S/ {m.Costo_operacion_hora.toFixed(2)} /h
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Luz S/ {m.Energia_hora.toFixed(2)} + Mant S/ {m.Consumibles_mant_hora.toFixed(2)}
                      </div>
                    </td>

                    <td
                      className="py-2 px-2.5 text-right grist-cell-fx"
                      data-fx-label="TARIFA TOTAL MÁQUINA (POSESIÓN + OPERACIÓN)"
                      data-fx-row={m.Maquina}
                    >
                      <div className="font-bold text-sky-600 dark:text-sky-400">
                        S/ {m.Tarifa_total_hora.toFixed(2)} /h
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Legado: S/ {m.Tarifa_uso_hora.toFixed(2)} /h
                      </div>
                    </td>

                    <td className="py-2 px-2.5 text-right">
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">
                        {m.Anios_reposicion_posesion.toFixed(1)} años (OK)
                      </div>
                      <div className="text-[10px] text-amber-600 dark:text-amber-400">
                        Legado: {m.Anios_reposicion_legado > 0 ? `${m.Anios_reposicion_legado.toFixed(1)} años` : '—'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-3 border border-slate-200 dark:border-slate-800 rounded overflow-hidden bg-white dark:bg-slate-900">
            <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold">
              <Layers className="w-4 h-4 text-emerald-500" />
              <span>Precios Vigentes de Alambre y Varilla (`Materiales`)</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-3">Material</th>
                  <th className="py-2 px-3 text-right">Ø mm</th>
                  <th className="py-2 px-3 text-right">Precio Actual</th>
                  <th className="py-2 px-3 text-right">Costo / Metro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {materiales.map((mat) => (
                  <tr key={mat.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                      {mat.Nombre}
                    </td>
                    <td className="py-2 px-3 text-right">{mat.Diametro_mm} mm</td>
                    <td className="py-2 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      S/ {mat.Precio_actual.toFixed(2)} ({mat.Unidad_precio.replace('S/ x ', '')})
                    </td>
                    <td className="py-2 px-3 text-right">S/ {(mat.Costo_por_mm * 1000).toFixed(3)} /m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* RESCUED MODULE: 148 MATERIALES REALES PRODAC + MOTOR FROR DE MAQUINAS + CONSUMO <-> RINDE */}
          <div className="lg:col-span-3 space-y-4 pt-2">
            {/* Bidirectional Consumption <-> Yield Calculator & FROR Machine Rate */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Motor Bidireccional Consumo ↔ Rinde &amp; Peso ASTM Acero (`erpEngine.ts`)
                  </span>
                  <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    ρ = 7.85 g/cm³
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 font-mono">
                  <div>
                    <label className="block font-sans text-[11px] text-slate-500 mb-1">
                      Consumo por Unidad (`consumo`)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={syncConsumptionInput}
                      onChange={(e) => {
                        const val = Math.max(0.0001, Number(e.target.value) || 0.01);
                        const synced = syncMaterialConsumptionAndYield('consumption', val);
                        setSyncConsumptionInput(synced.consumptionPerPiece);
                        setSyncYieldInput(synced.yieldPerUnit);
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-[11px] text-slate-500 mb-1">
                      Rinde por Unidad Stock (`rinde`)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={syncYieldInput}
                      onChange={(e) => {
                        const val = Math.max(0.01, Number(e.target.value) || 1);
                        const synced = syncMaterialConsumptionAndYield('yield', val);
                        setSyncConsumptionInput(synced.consumptionPerPiece);
                        setSyncYieldInput(synced.yieldPerUnit);
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-[11px] text-slate-500 mb-1">
                      Factor Presentación Stock
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={syncStockFactor}
                      onChange={(e) => {
                        const factor = Math.max(0.1, Number(e.target.value) || 1);
                        setSyncStockFactor(factor);
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Plancha 1.2mm (1200×2400mm) ={' '}
                    <strong className="text-sky-600 dark:text-sky-400">
                      {calculateSteelPieceWeightKg(2400, 1200, 1.2).weightKg.toFixed(2)} kg
                    </strong>
                  </span>
                  <span>
                    Plancha 1.5mm (1000×2000mm) ={' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {calculateSteelPieceWeightKg(2000, 1000, 1.5).weightKg.toFixed(2)} kg
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Tarifa Horaria FROR de Máquinas (Energía kW + Depreciación + Mant. FROR)
                  </span>
                  <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                    {rescuedMachines.length} equipos modelados
                  </span>
                </div>
                <div className="max-h-36 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 font-mono text-[11px]">
                  {rescuedMachines.map((rm) => {
                    const breakdown = calculateMachineHourlyRate(rm, 3.75);
                    return (
                      <div key={rm.id} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="font-sans font-medium text-slate-800 dark:text-slate-200 truncate">
                          {rm.code} · {rm.name}
                        </span>
                        <span className="text-slate-500">
                          Ene: S/ {breakdown.energyPenPerHour.toFixed(2)} · Dep: S/{' '}
                          {breakdown.depreciationPenPerHour.toFixed(2)} · Mant: S/{' '}
                          {rm.maintenancePenPerHour.toFixed(2)}
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          S/ {breakdown.totalPenPerHour.toFixed(2)}/h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 148 Prodac Materials Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-display font-bold text-slate-900 dark:text-slate-100">
                    Catálogo Maestro Rescatado: {rescuedMaterials.length} Materiales e Insumos Reales (Prodac / Acero / Pintura / Químicos)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Sincronizado con Hojas Rápidas (QuickSheet) y Cotizador de Pintura Electrostática
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={prodacSearch}
                    onChange={(e) => setProdacSearch(e.target.value)}
                    placeholder="Buscar entre los 148 materiales (ej. Alambre, Zincado, Polvo, GLP)..."
                    className="w-64 px-2.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-xs"
                  />
                  <select
                    value={prodacCategoryFilter}
                    onChange={(e) => setProdacCategoryFilter(e.target.value)}
                    className="px-2.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-xs"
                  >
                    <option value="Todas">Todas las categorías ({rescuedMaterials.length})</option>
                    <option value="Planchas Acero">Planchas Acero</option>
                    <option value="Tubos y Perfiles">Tubos y Perfiles</option>
                    <option value="Químicos y Decapado">Químicos y Decapado</option>
                    <option value="Abrasivos y Consumibles">Abrasivos y Consumibles</option>
                    <option value="Gases y Soldadura">Gases y Soldadura</option>
                  </select>
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3">Descripción Técnica</th>
                      <th className="py-2 px-3">Categoría</th>
                      <th className="py-2 px-3">Proveedor</th>
                      <th className="py-2 px-3 text-right">Precio s/IGV (S/)</th>
                      <th className="py-2 px-3 text-right">Unidad</th>
                      <th className="py-2 px-3 text-right">Stock Actual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono text-[11px]">
                    {rescuedMaterials
                      .filter((m) => {
                        if (prodacCategoryFilter !== 'Todas' && m.category !== prodacCategoryFilter)
                          return false;
                        if (!prodacSearch.trim()) return true;
                        const q = prodacSearch.toLowerCase();
                        return (
                          (m.sku || '').toLowerCase().includes(q) ||
                          (m.name || '').toLowerCase().includes(q) ||
                          (m.supplier || '').toLowerCase().includes(q) ||
                          (m.category || '').toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 60)
                      .map((m) => {
                        const unitPen =
                          m.pricePen !== null ? m.pricePen : (m.priceUsd || 0) * 3.75;
                        return (
                          <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-1.5 px-3 font-bold text-sky-600 dark:text-sky-400">
                              {m.sku}
                            </td>
                            <td className="py-1.5 px-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                              {m.name}
                            </td>
                            <td className="py-1.5 px-3 font-sans text-slate-500">{m.category}</td>
                            <td className="py-1.5 px-3 font-sans text-slate-600 dark:text-slate-300">
                              {m.supplier}
                            </td>
                            <td className="py-1.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                              S/ {unitPen.toFixed(2)}
                            </td>
                            <td className="py-1.5 px-3 text-right text-slate-500">{m.unit}</td>
                            <td className="py-1.5 px-3 text-right text-slate-400">
                              {m.stockCurrent}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: EMITIR COTIZACION DIRECTA (SIN COSTEAR)
         ===================================================================== */}
      {subTab === 'emitir_directo' && (
        <form onSubmit={(e) => handleSubmitDirectQuotation(e)} className="space-y-4">
          {/* Header Banner */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
                skill-forjaERP-EmitirCotizacion-v1 · scripts/cotizador.py sobre assets/plantilla.pdf
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {editingQuoteId
                  ? `Reemitir / Ajustar Cotización N° ${directNumero} (Reutiliza su mismo Agente)`
                  : 'Emitir Cotización Directa (Sin Costear · Precio Definido)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ingresa directamente ítem, cantidad, producto/detalle, precio unitario y condiciones comerciales. La cotización la genera un agente en 2° plano vía <code className="font-mono">gentle-shell</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {editingQuoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuoteId(undefined);
                    setDirectNumero('241-2026');
                    setDirectOrigen('Directa (Sin Costear)');
                  }}
                  className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-medium"
                >
                  Cancelar Edición (Crear Nueva)
                </button>
              )}

              {/* Switch between Modo Tabla and Modo Descriptivo */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-900 rounded border border-slate-300 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setDirectModo('tabla')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    directModo === 'tabla'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Modo Tabla (`items`)
                </button>
                <button
                  type="button"
                  onClick={() => setDirectModo('descriptivo')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    directModo === 'descriptivo'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Modo Descriptivo (`cuerpo`)
                </button>
              </div>

              <button
                type="submit"
                className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ejecutar gentle-shell &amp; Emitir Cotización PDF</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 Columns: Client, Header & Items / Descriptive Body */}
            <div className="lg:col-span-2 space-y-4">
              {/* Section 1: Datos de Cabecera y Cliente */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2 flex items-center justify-between">
                  <span>01. Datos de Cabecera y Cliente (`Señores` / `Dirección` / `Atención`)</span>
                  <span className="font-mono text-[11px] text-slate-500">Origen: {directOrigen}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      N° Correlativo (`numero`)
                    </label>
                    <input
                      type="text"
                      required
                      value={directNumero}
                      onChange={(e) => setDirectNumero(e.target.value)}
                      placeholder="241-2026"
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Fecha ISO (`fecha`)
                    </label>
                    <input
                      type="date"
                      required
                      value={directFecha}
                      onChange={(e) => setDirectFecha(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Lugar (`lugar`)
                    </label>
                    <input
                      type="text"
                      value={directLugar}
                      onChange={(e) => setDirectLugar(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Autocompletar Cliente SUNAT
                    </label>
                    <select
                      value={selectedSunatClientId}
                      onChange={(e) => handleSelectSunatClient(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="custom">— Cliente Libre / Nuevo —</option>
                      {clientes.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.Razon_social} ({c.RUC || 'Sin RUC'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Señores / Razón Social (`cliente.nombre` · Obligatorio)
                    </label>
                    <input
                      type="text"
                      required
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      placeholder="Nombre o Razón Social del Cliente"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      RUC Cliente (Para pre-factura)
                    </label>
                    <input
                      type="text"
                      value={clienteRuc}
                      onChange={(e) => setClienteRuc(e.target.value)}
                      placeholder="20609481023"
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Dirección (`cliente.direccion` · Opcional)
                    </label>
                    <input
                      type="text"
                      value={clienteDireccion}
                      onChange={(e) => setClienteDireccion(e.target.value)}
                      placeholder="Si queda vacío no se imprime la etiqueta Dirección:"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Atención (`cliente.atencion` · Opcional)
                    </label>
                    <input
                      type="text"
                      value={clienteAtencion}
                      onChange={(e) => setClienteAtencion(e.target.value)}
                      placeholder="Persona o área de contacto"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Concepto General de la Cotización (`concepto` · Impreso en negrita)
                  </label>
                  <input
                    type="text"
                    required
                    value={directConcepto}
                    onChange={(e) => setDirectConcepto(e.target.value)}
                    placeholder="Ej. FABRICACION DE GANCHERAS GIRATORIAS"
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-semibold"
                  />
                </div>
              </div>

              {/* Section 2: MODO TABLA (`items`) OR MODO DESCRIPTIVO (`cuerpo`) */}
              {directModo === 'tabla' ? (
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <div>
                      <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                        02. Tabla de Ítems a Cotizar (`items`: Cantidad, Producto, Detalle y Precio Definido)
                      </span>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Geometría cotizador.py: {directItems.length} ítem(s) · Altura fila: {directGeometryDiag.filaH} pt · Máx. líneas detalle/ítem: {directGeometryDiag.maxLineasDetalle}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleLoadEighteenItemsDemo}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-[11px] font-medium"
                      >
                        Probar Lote &gt;16 Ítems (División Automática)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDirectItems((prev) => [
                            ...prev,
                            {
                              id: `item-${Date.now()}-${prev.length + 1}`,
                              cantidad: 100,
                              precio: 25.0,
                              nombre: `PRODUCTO O SERVICIO METALMECANICO #${prev.length + 1}`,
                              detalle: ['Especificación técnica según plano o muestra del cliente.'],
                              familia: 'Estructuras Metálicas',
                            },
                          ])
                        }
                        className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar Ítem</span>
                      </button>
                    </div>
                  </div>

                  {/* Preventive Warnings from SKILL.md & datos.md */}
                  {directGeometryDiag.warnings.length > 0 && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded space-y-1 text-[11px] text-amber-800 dark:text-amber-300">
                      {directGeometryDiag.warnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Automatic Family Split Preview when >16 items */}
                  {directSplitPreview.length > 1 && (
                    <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded space-y-1.5 text-[11px]">
                      <div className="font-semibold text-sky-700 dark:text-sky-300">
                        Vista previa de División Automática por Familia (`datos.md` §4 · Modo Headless):
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
                        {directSplitPreview.map((part) => (
                          <div
                            key={part.partIndex}
                            className="p-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                          >
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              Parte {part.partIndex}/{part.totalParts}: {part.items.length} ítems · S/ {part.subtotalPEN.toFixed(2)}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              Familias: {part.familyLabel}
                            </div>
                            <div className="text-[10px] text-sky-600 dark:text-sky-400 truncate">
                              Archivo: {part.pdfFilename}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Editable Items Rows */}
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {directItems.map((it, idx) => {
                      const lineTotal = it.cantidad * it.precio;
                      const detailLinesCount = it.detalle.filter((d) => d.trim().length > 0).length;
                      const willTruncate = detailLinesCount > directGeometryDiag.maxLineasDetalle;

                      return (
                        <div
                          key={it.id}
                          className="p-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded space-y-2"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-slate-500 mb-0.5">
                                Ítem #{idx + 1} · Cant.
                              </label>
                              <input
                                type="number"
                                min={1}
                                required
                                value={it.cantidad}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value));
                                  setDirectItems((prev) =>
                                    prev.map((row) =>
                                      row.id === it.id ? { ...row, cantidad: val } : row
                                    )
                                  );
                                }}
                                className="w-full px-2 py-1 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                              />
                            </div>

                            <div className="sm:col-span-5">
                              <label className="block text-[10px] text-slate-500 mb-0.5">
                                Nombre del Producto / Servicio (`nombre` en negrita)
                              </label>
                              <input
                                type="text"
                                required
                                value={it.nombre}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDirectItems((prev) =>
                                    prev.map((row) =>
                                      row.id === it.id ? { ...row, nombre: val } : row
                                    )
                                  );
                                }}
                                className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-semibold"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-slate-500 mb-0.5">
                                Precio Unit. (S/)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                required
                                value={it.precio}
                                onChange={(e) => {
                                  const val = Math.max(0, Number(e.target.value));
                                  setDirectItems((prev) =>
                                    prev.map((row) =>
                                      row.id === it.id ? { ...row, precio: val } : row
                                    )
                                  );
                                }}
                                className="w-full px-2 py-1 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-slate-500 mb-0.5">
                                Importe Total
                              </label>
                              <div className="px-2 py-1 font-mono font-bold text-right bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded tabular-nums">
                                S/ {lineTotal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>

                            <div className="sm:col-span-1 flex justify-end pt-4">
                              {directItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDirectItems((prev) => prev.filter((row) => row.id !== it.id))
                                  }
                                  aria-label={`Eliminar ítem ${idx + 1}`}
                                  className="p-1.5 text-slate-400 hover:text-red-500 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                              <span>
                                Líneas de detalle gris (`detalle[]`, 1 línea por renglón):
                              </span>
                              <span
                                className={`font-mono ${
                                  willTruncate ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
                                }`}
                              >
                                {detailLinesCount} / {directGeometryDiag.maxLineasDetalle} líneas visibles
                              </span>
                            </div>
                            <textarea
                              rows={2}
                              value={it.detalle.join('\n')}
                              onChange={(e) => {
                                const lines = e.target.value.split('\n');
                                setDirectItems((prev) =>
                                  prev.map((row) =>
                                    row.id === it.id ? { ...row, detalle: lines } : row
                                  )
                                );
                              }}
                              placeholder="Ej. Estructura fabricada en alambre de 4 mm y 2 mm..."
                              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* MODO DESCRIPTIVO (`cuerpo`) */
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <div>
                      <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                        02. Modo Descriptivo (`cuerpo`, `resumen` e `IMPORTE TOTAL`)
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Activa la clave <code className="font-mono">cuerpo</code> en <code className="font-mono">cotizador.py</code> con soporte para negrita (<code className="font-mono">b</code>), subrayado (<code className="font-mono">u</code>), azul corporativo (<code className="font-mono">c: &quot;navy&quot;</code>) y sangría (<code className="font-mono">i</code>).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDirectCuerpo((prev) => [
                          ...prev,
                          {
                            id: `ln-${Date.now()}`,
                            t: 'Nueva línea descriptiva del alcance técnico.',
                            b: false,
                            u: false,
                            c: 'black',
                            i: 0,
                          },
                        ])
                      }
                      className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar Párrafo</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {directCuerpo.map((ln, idx) => (
                      <div
                        key={ln.id}
                        className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-slate-500">
                            Bloque #{idx + 1}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(ln.b)}
                                onChange={(e) =>
                                  setDirectCuerpo((prev) =>
                                    prev.map((r) =>
                                      r.id === ln.id ? { ...r, b: e.target.checked } : r
                                    )
                                  )
                                }
                              />
                              <span className="font-bold">Negrita (b)</span>
                            </label>

                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(ln.u)}
                                onChange={(e) =>
                                  setDirectCuerpo((prev) =>
                                    prev.map((r) =>
                                      r.id === ln.id ? { ...r, u: e.target.checked } : r
                                    )
                                  )
                                }
                              />
                              <span className="underline">Subrayado (u)</span>
                            </label>

                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ln.c === 'navy'}
                                onChange={(e) =>
                                  setDirectCuerpo((prev) =>
                                    prev.map((r) =>
                                      r.id === ln.id
                                        ? { ...r, c: e.target.checked ? 'navy' : 'black' }
                                        : r
                                    )
                                  )
                                }
                              />
                              <span className="text-sky-600 dark:text-sky-400 font-semibold">
                                Azul Navy
                              </span>
                            </label>

                            <select
                              value={ln.i || 0}
                              onChange={(e) =>
                                setDirectCuerpo((prev) =>
                                  prev.map((r) =>
                                    r.id === ln.id ? { ...r, i: Number(e.target.value) } : r
                                  )
                                )
                              }
                              className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono text-[11px]"
                            >
                              <option value={0}>Sangría 0</option>
                              <option value={1}>Sangría 1 (+10pt)</option>
                              <option value={2}>Sangría 2 (+20pt)</option>
                            </select>

                            {directCuerpo.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDirectCuerpo((prev) => prev.filter((r) => r.id !== ln.id))
                                }
                                className="text-slate-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={ln.t}
                          onChange={(e) =>
                            setDirectCuerpo((prev) =>
                              prev.map((r) => (r.id === ln.id ? { ...r, t: e.target.value } : r))
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Etiqueta del Recuadro Final (`total_label`)
                      </label>
                      <input
                        type="text"
                        value={directTotalLabel}
                        onChange={(e) => setDirectTotalLabel(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Importe Total Neto S/ (`total`)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={directTotalDescriptivo}
                        onChange={(e) => setDirectTotalDescriptivo(Math.max(0, Number(e.target.value)))}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono text-right font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Condiciones Comerciales, Totales & Disparo gentle-shell */}
            <div className="space-y-4">
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                  03. Condiciones Comerciales (`datos.md` §5)
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Forma de Pago (`forma_pago`)
                  </label>
                  <select
                    value={directFormaPago}
                    onChange={(e) => setDirectFormaPago(e.target.value as PaymentConditionKey)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
                  >
                    <option value="contado">contado · Al contado contra entrega</option>
                    <option value="credito30">credito30 · Crédito a 30 días</option>
                    <option value="50_50">50_50 · 50% adelanto y 50% contra entrega</option>
                    <option value="personalizado">texto_pago libre (Personalizado)</option>
                  </select>
                </div>

                {directFormaPago === 'personalizado' && (
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Texto de Pago Personalizado (`texto_pago`)
                    </label>
                    <input
                      type="text"
                      value={directTextoPagoLibre}
                      onChange={(e) => setDirectTextoPagoLibre(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Validez (`validez_dias`)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={directValidezDias}
                      onChange={(e) => setDirectValidezDias(Math.max(1, Number(e.target.value)))}
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>

                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={directMostrarIgv}
                        onChange={(e) => setDirectMostrarIgv(e.target.checked)}
                      />
                      <span>Desglosar IGV 18% (`mostrar_igv`)</span>
                    </label>
                  </div>
                </div>

                {/* Extra bullets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      Viñetas adicionales (`condiciones_extra`, máx. 9 total):
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {4 + directCondicionesExtra.length}/9 bullets
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newExtraCondInput}
                      onChange={(e) => setNewExtraCondInput(e.target.value)}
                      placeholder="Agregar condición comercial extra..."
                      className="flex-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newExtraCondInput.trim() || directCondicionesExtra.length >= 5) return;
                        setDirectCondicionesExtra((prev) => [...prev, newExtraCondInput.trim()]);
                        setNewExtraCondInput('');
                      }}
                      className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-sky-600 hover:text-white rounded font-medium"
                    >
                      +
                    </button>
                  </div>

                  <div className="space-y-1">
                    {directCondicionesExtra.map((cond, idx) => (
                      <div
                        key={idx}
                        className="px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="truncate">• {cond}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDirectCondicionesExtra((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-red-500 shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals Verification Box */}
                <div className="p-3 bg-slate-950 text-slate-100 rounded space-y-1.5 font-mono tabular-nums">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>TOTAL (Valor Venta):</span>
                    <span>
                      S/ {directTotals.subtotalPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  {directMostrarIgv && (
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>IGV (18%):</span>
                      <span>
                        S/ {directTotals.igvPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-emerald-400 pt-1 border-t border-slate-800">
                    <span>{directMostrarIgv ? 'CON IGV:' : 'IMPORTE TOTAL:'}</span>
                    <span>
                      S/ {directTotals.totalConIgvPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {editingQuoteId
                      ? 'Reemitir en el Mismo Agente (gentle-shell)'
                      : 'Emitir Cotización PDF en 2° Plano (gentle-shell)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleSubmitDirectQuotation(e, 5)}
                  className="w-full py-1.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 text-slate-600 dark:text-slate-400 rounded text-[11px] font-medium text-center transition-colors"
                >
                  Simular Falla de Skill (`error-&lt;num&gt;.json` Tipo 5: Salida Bloqueada)
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* =====================================================================
          SUB-TAB 5: HISTORIAL DE COTIZACIONES EMITIDAS & COLA GENTLE-SHELL
         ===================================================================== */}
      {subTab === 'historial_cotizaciones' && (
        <div className="space-y-4">
          {/* Top Filter & Search Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={histSearch}
                onChange={(e) => setHistSearch(e.target.value)}
                placeholder="Buscar cotización por N° (230-2026), cliente, RUC, concepto o origen..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'todas', label: `Todas (${quotations.length})` },
                  { id: 'en_proceso', label: `En Proceso (${enProcesoCount})` },
                  {
                    id: 'emitidas',
                    label: `PDF Listo (${
                      quotations.filter(
                        (q) =>
                          q.estadoEmision === 'EMITIDA_OK' ||
                          q.estadoEmision === 'EMITIDA_DIVIDIDA' ||
                          q.estadoEmision === 'EMITIDA_V2'
                      ).length
                    })`,
                  },
                  {
                    id: 'aceptadas',
                    label: `Aceptadas (${
                      quotations.filter((q) => q.estadoComercial === 'Aceptada').length
                    })`,
                  },
                  {
                    id: 'errores',
                    label: `Con Error (${
                      quotations.filter((q) => q.estadoEmision === 'ERROR_SKILL').length
                    })`,
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setHistFilter(btn.id)}
                  className={`px-2.5 py-1.5 rounded font-medium transition-colors ${
                    histFilter === btn.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setEditingQuoteId(undefined);
                  setSubTab('emitir_directo');
                }}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center gap-1.5"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>+ Nueva Cotización Directa</span>
              </button>
            </div>
          </div>

          {/* Quotations History Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-2.5 font-semibold">N° Cotización</th>
                  <th className="py-2.5 px-2.5 font-semibold">Cliente · Concepto</th>
                  <th className="py-2.5 px-2.5 font-semibold">Origen / Modo</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Importe (Con / Sin IGV)</th>
                  <th className="py-2.5 px-2.5 font-semibold">Estado Emisión PDF</th>
                  <th className="py-2.5 px-2.5 font-semibold">Comercial</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredQuotations.map((cot) => (
                  <tr
                    key={cot.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top transition-colors"
                  >
                    <td className="py-2.5 px-2 whitespace-nowrap font-mono">
                      <div className="font-bold text-sky-600 dark:text-sky-400">
                        COT-{cot.numero}
                        {cot.versionSuffix ? ` (${cot.versionSuffix})` : ''}
                      </div>
                      <div className="text-[11px] text-slate-500">{cot.fecha}</div>
                    </td>

                    <td className="py-2.5 px-2 max-w-[165px]">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cot.cliente.nombre}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {cot.concepto}
                      </div>
                      {cot.advertenciasSkill.length > 0 && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5 line-clamp-1">
                          {cot.advertenciasSkill[0]}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {cot.origen}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {cot.modo === 'tabla'
                          ? `Tabla (${cot.items.length} ítems)`
                          : `Descriptivo (${cot.cuerpo.length} bloq.)`}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        S/ {cot.totalConIgvPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Sin IGV: S/ {cot.subtotalPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 whitespace-nowrap">
                      {cot.estadoEmision === 'EN_PROCESO_AGENTE' && (
                        <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>En 2° plano...</span>
                        </span>
                      )}
                      {cot.estadoEmision === 'EMITIDA_OK' && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>PDF Oficial OK</span>
                        </span>
                      )}
                      {cot.estadoEmision === 'EMITIDA_DIVIDIDA' && (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Dividida ({cot.partesGeneradas.length} PDF)</span>
                        </span>
                      )}
                      {cot.estadoEmision === 'EMITIDA_V2' && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>PDF ({cot.versionSuffix || 'v2'})</span>
                        </span>
                      )}
                      {cot.estadoEmision === 'CANCELADA_KILL' && (
                        <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Cancelada</span>
                        </span>
                      )}
                      {cot.estadoEmision === 'ERROR_SKILL' && cot.errorContrato && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setErrorModalQuote(cot)}
                            className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-bold hover:underline"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Error Tipo {cot.errorContrato.tipo}</span>
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <select
                        value={cot.estadoComercial}
                        onChange={(e) =>
                          onUpdateCommercialStatus(
                            cot.id,
                            e.target.value as QuotationCommercialStatus
                          )
                        }
                        aria-label={`Estado comercial de cotización ${cot.numero}`}
                        className="px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-medium"
                      >
                        <option value="Borrador">Borrador</option>
                        <option value="Enviada">Enviada</option>
                        <option value="Aceptada">Aceptada</option>
                        <option value="Rechazada">Rechazada</option>
                      </select>
                    </td>

                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewQuote(cot);
                            setPreviewTab('pdf');
                          }}
                          className="px-2 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onReemitExistingQuotation(cot.id)}
                          title="Reemitir esta cotización usando su mismo agente gentle-shell"
                          className="px-1.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Reemitir</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadQuoteIntoEditor(cot)}
                          className="px-1.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded font-medium transition-colors"
                        >
                          Editar
                        </button>

                        {!cot.enviadaAFacturacion ? (
                          <button
                            type="button"
                            onClick={() => onSendQuotationToPreInvoice(cot)}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Facturar</span>
                          </button>
                        ) : (
                          <span className="px-1.5 py-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                            ✓ Pre-Fact
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: VISOR DE PDF OFICIAL (`assets/plantilla.pdf` + `datos.json` cp1252)
         ===================================================================== */}
      {previewQuote && (
        <div
          className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
          onClick={() => setPreviewQuote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-4xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden text-xs"
          >
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-500" />
                <span className="font-display font-bold text-sm">
                  {previewQuote.partesGeneradas[0] ||
                    `Cotizacion ${previewQuote.numero} - ${previewQuote.cliente.nombre}.pdf`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-200 dark:bg-slate-800 rounded">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('pdf')}
                    className={`px-2.5 py-1 rounded font-medium ${
                      previewTab === 'pdf'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Render PDF (`plantilla.pdf`)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('json')}
                    className={`px-2.5 py-1 rounded font-medium ${
                      previewTab === 'json'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    JSON `cp1252` (`datos.json`)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir / Guardar PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewQuote(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-200 dark:bg-slate-950">
              {previewTab === 'pdf' ? (
                /* Faithful recreation of Cía. Estrumetal S.A.C. official plantilla.pdf + cotizador.py layout */
                <div className="max-w-2xl mx-auto bg-white text-slate-900 shadow-xl border border-slate-300 p-8 space-y-5 font-sans">
                  {/* Top Corporate Header */}
                  <div className="flex items-start justify-between border-b-2 border-[#0B2A5B] pb-4">
                    <div>
                      <div className="text-xl font-display font-extrabold tracking-tight text-[#0B2A5B]">
                        Cía. ESTRUMETAL S.A.C.
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        FABRICACIÓN DE ESTRUCTURAS METÁLICAS EN ALAMBRE, VARILLA Y PINTURA ELECTROSTÁTICA
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        RUC: {PIE_CORPORATIVO_ESTRUMETAL.ruc} · {PIE_CORPORATIVO_ESTRUMETAL.direccion1}, {PIE_CORPORATIVO_ESTRUMETAL.direccion2}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-700">
                        {previewQuote.lugar}, {previewQuote.fecha}
                      </div>
                      <div className="text-lg font-display font-extrabold text-[#0B2A5B] mt-1">
                        COTIZACIÓN N° {previewQuote.numero}
                        {previewQuote.versionSuffix ? ` ${previewQuote.versionSuffix}` : ''}
                      </div>
                    </div>
                  </div>

                  {/* Client Block */}
                  <div className="space-y-1 text-xs">
                    <div>
                      <span className="font-bold">Señores: </span>
                      <span className="font-bold text-sm">{previewQuote.cliente.nombre}</span>
                    </div>
                    {previewQuote.cliente.direccion && (
                      <div>
                        <span className="font-bold">Dirección: </span>
                        <span>{previewQuote.cliente.direccion}</span>
                      </div>
                    )}
                    {previewQuote.cliente.atencion && (
                      <div>
                        <span className="font-bold">Atención: </span>
                        <span>{previewQuote.cliente.atencion}</span>
                      </div>
                    )}
                  </div>

                  {/* Concepto */}
                  <div className="text-xs space-y-0.5">
                    <div>Mediante la presente le hacemos llegar la cotización solicitada por:</div>
                    <div className="font-bold text-sm text-[#0B2A5B]">{previewQuote.concepto}</div>
                  </div>

                  {/* Table or Descriptive Body */}
                  {previewQuote.modo === 'tabla' ? (
                    <table className="w-full border-collapse border border-slate-400 text-xs">
                      <thead>
                        <tr className="bg-[#0B2A5B] text-white">
                          <th className="py-2 px-2.5 border border-slate-400 text-center w-16">
                            CANT.
                          </th>
                          <th className="py-2 px-3 border border-slate-400 text-left">
                            DESCRIPCIÓN
                          </th>
                          <th className="py-2 px-2.5 border border-slate-400 text-right w-28">
                            PRECIO UNIT.
                          </th>
                          <th className="py-2 px-2.5 border border-slate-400 text-right w-32">
                            IMPORTE TOTAL
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewQuote.items.map((it) => (
                          <tr key={it.id} className="border-b border-slate-300">
                            <td className="py-2.5 px-2.5 border-x border-slate-300 text-center font-mono tabular-nums">
                              {it.cantidad.toLocaleString('es-PE')}
                            </td>
                            <td className="py-2.5 px-3 border-x border-slate-300">
                              <div className="font-bold text-slate-900">{it.nombre}</div>
                              {it.detalle
                                .filter((d) => d.trim().length > 0)
                                .map((line, i) => (
                                  <div key={i} className="text-[11px] text-slate-600 mt-0.5">
                                    {line}
                                  </div>
                                ))}
                            </td>
                            <td className="py-2.5 px-2.5 border-x border-slate-300 text-right font-mono tabular-nums">
                              S/. {it.precio.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-2.5 px-2.5 border-x border-slate-300 text-right font-mono font-semibold tabular-nums">
                              S/. {(it.cantidad * it.precio).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}

                        {previewQuote.mostrar_igv ? (
                          <>
                            <tr className="border-t border-slate-400 font-bold">
                              <td colSpan={3} className="py-1.5 px-3 text-right border border-slate-400">
                                TOTAL:
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono border border-slate-400 tabular-nums">
                                S/. {previewQuote.subtotalPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                            <tr className="font-bold bg-slate-100">
                              <td colSpan={3} className="py-1.5 px-3 text-right border border-slate-400">
                                CON IGV (18%):
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono border border-slate-400 tabular-nums text-[#0B2A5B]">
                                S/. {previewQuote.totalConIgvPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          </>
                        ) : (
                          <tr className="border-t border-slate-400 font-bold bg-slate-100">
                            <td colSpan={3} className="py-1.5 px-3 text-right border border-slate-400">
                              IMPORTE TOTAL:
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono border border-slate-400 tabular-nums text-[#0B2A5B]">
                              S/. {previewQuote.subtotalPEN.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <div className="space-y-3 border border-slate-300 p-4 rounded">
                      {previewQuote.cuerpo.map((ln) => (
                        <div
                          key={ln.id}
                          className={`${ln.b ? 'font-bold' : ''} ${ln.u ? 'underline' : ''} ${
                            ln.c === 'navy' ? 'text-[#0B2A5B]' : 'text-slate-900'
                          } ${ln.i === 1 ? 'pl-4' : ln.i === 2 ? 'pl-8' : ''}`}
                        >
                          {ln.t}
                        </div>
                      ))}
                      <div className="mt-4 p-2.5 border-2 border-slate-900 text-center font-bold text-sm text-[#0B2A5B] font-mono">
                        {previewQuote.totalLabel || 'IMPORTE TOTAL:'} S/.{' '}
                        {previewQuote.subtotalPEN.toLocaleString('es-PE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                  )}

                  {/* Condiciones Comerciales */}
                  <div className="pt-2 space-y-1 text-[11px]">
                    <div className="font-bold text-[#0B2A5B] uppercase">
                      Condiciones Comerciales:
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
                      <li>Los Precios son expresados en Nuevos Soles</li>
                      <li>Los precios no incluyen el IGV</li>
                      <li>
                        {previewQuote.forma_pago === 'personalizado'
                          ? previewQuote.texto_pago
                          : CONDICIONES_PAGO_TEXTO[previewQuote.forma_pago]}
                      </li>
                      <li>
                        Validez de Cotización: {previewQuote.validez_dias} días. Después de ese plazo, precios sujetos a variación del acero.
                      </li>
                      {previewQuote.condiciones_extra.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-[11px] text-slate-700 pt-2">{previewQuote.cierre}</div>

                  {/* Corporate Footer */}
                  <div className="pt-3 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 font-mono">
                    <span>
                      <strong>Razón Social:</strong> {PIE_CORPORATIVO_ESTRUMETAL.razon_social} ·{' '}
                      <strong>RUC:</strong> {PIE_CORPORATIVO_ESTRUMETAL.ruc}
                    </span>
                    <span>
                      {PIE_CORPORATIVO_ESTRUMETAL.web} · {PIE_CORPORATIVO_ESTRUMETAL.telefono} ·{' '}
                      {PIE_CORPORATIVO_ESTRUMETAL.correo}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto space-y-3">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded text-slate-300 font-mono text-xs">
                    Archivo <code className="text-sky-400">datos_{previewQuote.numero}.json</code> generado en codificación <code className="text-emerald-400">cp1252</code> para <code className="text-sky-400">scripts/cotizador.py</code>:
                  </div>
                  <pre className="p-4 bg-slate-950 text-emerald-400 border border-slate-800 rounded font-mono text-xs overflow-x-auto select-text leading-relaxed">
                    {JSON.stringify(buildCotizadorJsonPayload(previewQuote), null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: CONTRATO DE ERRORES (`references/errores.md` · error-<num>.json)
         ===================================================================== */}
      {errorModalQuote && errorModalQuote.errorContrato && (
        <div
          className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
          onClick={() => setErrorModalQuote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg max-w-lg w-full shadow-2xl overflow-hidden text-xs"
          >
            <div className="bg-red-600 text-white px-4 py-3 flex items-center justify-between">
              <div className="font-display font-bold text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Error Tipo {errorModalQuote.errorContrato.tipo} ({errorModalQuote.errorContrato.tipo_nombre})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setErrorModalQuote(null)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
                <div className="text-[11px] text-slate-500">Mensaje para el usuario (`errores.md`):</div>
                <div className="text-sm font-bold text-red-700 dark:text-red-300 mt-0.5">
                  {errorModalQuote.errorContrato.mensaje}
                </div>
              </div>

              <div>
                <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Archivo de diagnóstico <code className="font-mono">error-{errorModalQuote.numero}.json</code> (sin datos de cliente ni precios):
                </div>
                <pre className="p-3 bg-slate-950 text-amber-300 font-mono text-[11px] rounded overflow-x-auto select-text">
                  {JSON.stringify(errorModalQuote.errorContrato, null, 2)}
                </pre>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetId = errorModalQuote.id;
                  setErrorModalQuote(null);
                  onReemitExistingQuotation(targetId);
                }}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-medium"
              >
                Reemitir como v2 en el mismo Agente
              </button>
              <button
                type="button"
                onClick={() => setErrorModalQuote(null)}
                className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 rounded font-medium"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 6: HOJAS RAPIDAS (QUICKSHEET & FX FORMULA INSPECTOR)
         ===================================================================== */}
      {subTab === 'quicksheet_fx' && (
        <div className="space-y-4">
          <QuickSheetView
            sheet={activeQuickSheet}
            onChangeSheet={setActiveQuickSheet}
            rawMaterials={rescuedMaterials}
            onUpdateRawMaterials={setRescuedMaterials}
            machines={rescuedMachines}
            onUpdateMachines={setRescuedMachines}
            onSendToDirectQuoter={(sheet) => {
              const summary = calculateQuickSheetSummary(sheet);
              setEditingQuoteId(undefined);
              setDirectOrigen('Costeo Estrumetal');
              setDirectModo('tabla');
              setClienteNombre(sheet.clientName);
              setClienteRuc('');
              setDirectConcepto(sheet.title.toUpperCase());
              setDirectItems(
                summary.rowMetrics.map((m, idx) => ({
                  id: `qs-item-${Date.now()}-${idx}`,
                  cantidad: m.row.qty,
                  precio: Math.round(m.unitSalePen * 100) / 100,
                  nombre: m.row.description,
                  detalle: [
                    `Espesor ${m.row.thicknessMm}mm · Ancho ${m.row.widthMm}mm · Largo ${m.row.lengthMm}mm (${m.unitWeightKg.toFixed(2)} kg/u).`,
                    m.row.finishSpec || sheet.notes || 'Fabricado en planta Cía. Estrumetal S.A.C.',
                  ],
                  familia: 'Estructuras Metálicas',
                }))
              );
              setSubTab('emitir_directo');
            }}
          />
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 7: COTIZADOR RÁPIDO DE PRODUCCIÓN ÚNICA (COMO EXCEL 3 ZONAS)
         ===================================================================== */}
      {subTab === 'cotizar_excel' && (
        <ExcelProductionQuoterView
          maquinasGrist={maquinas}
          rescuedMachines={rescuedMachines}
          materialesGrist={materiales}
          rescuedMaterials={rescuedMaterials}
          clientes={clientes}
          parametrosPlanta={parametros}
          paramPintura={localParamPintura}
          unifiedTarifaHhPen={unifiedRates.tarifaHhActiva}
          costModeLabel={(parametros.Modo_costo_activo ?? 'economico') === 'economico' ? 'Económico' : 'Caja'}
          onSendToDirectQuoter={({ clientName, clientRuc, concepto, items }) => {
            setEditingQuoteId(undefined);
            setDirectOrigen('Costeo Estrumetal');
            setDirectModo('tabla');
            setClienteNombre(clientName);
            setClienteRuc(clientRuc);
            setDirectConcepto(concepto);
            setDirectItems(items);
            setSubTab('emitir_directo');
          }}
        />
      )}

      {/* =====================================================================
          SUB-TAB 8: COTIZADOR DE SERVICIO DE MALLAS (PISOS Y TECHOS AVÍCOLAS)
         ===================================================================== */}
      {subTab === 'servicio_mallas' && (
        <MeshServiceQuoterView
          parametros={parametros}
          unifiedRates={unifiedRates}
          clientes={clientes}
          onSendToDirectQuoter={({ clientName, clientRuc, concepto, items }) => {
            setEditingQuoteId(undefined);
            setDirectOrigen('Costeo Estrumetal');
            setDirectModo('tabla');
            setClienteNombre(clientName);
            setClienteRuc(clientRuc);
            setDirectConcepto(concepto);
            setDirectItems(items);
            setSubTab('emitir_directo');
          }}
        />
      )}

      {/* Interactive Formula Inspector Modal (Triggered on clicking any .grist-cell-fx cell) */}
      <FormulaInspector
        globalParams={{
          tariffHHPen: unifiedRates.tarifaHhActiva,
          onChangeTariffHHPen: (val) =>
            setActiveQuickSheet((prev) => ({ ...prev, tariffHHPen: val })),
          exchangeRate: parametros.Tipo_cambio_inmueble || 3.67,
          occupancyPct: Math.round(unifiedRates.eficienciaHhPct * 100),
          onChangeOccupancyPct: (val) => {
            if (onUpdateParametros) {
              onUpdateParametros((prev) => ({
                ...prev,
                Eficiencia_hh_pct: Math.min(1, Math.max(0.5, val / 100)),
              }));
            }
          },
          defaultMarginPct: Math.round((parametros.Margen_vol_alto || 0.35) * 100),
          onChangeDefaultMarginPct: (val) => {
            if (onUpdateParametros) {
              onUpdateParametros((prev) => ({
                ...prev,
                Margen_vol_alto: Math.min(0.85, Math.max(0.05, val / 100)),
              }));
            }
          },
          glpPerBakePen: Number(localParamPintura.GLP_horneada.toFixed(2)),
          onChangeGlpPerBakePen: (val) =>
            setLocalParamPintura((prev) => ({
              ...prev,
              GLP_horneada: Math.max(0, val),
            })),
        }}
      />
    </div>
  );
}
