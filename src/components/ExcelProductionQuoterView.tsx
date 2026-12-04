import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import {
  CelindiParamPintura,
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
  EstrumetalCliente,
  EstrumetalMaquina,
  EstrumetalMaterial,
  EstrumetalParametros,
} from '../utils/gristDataLoader';
import { MachineResource, RawMaterialItem } from '../utils/erpEngine';
import { REAL_GRIST_WORKERS } from '../data/gristRealData';
import { INITIAL_RAW_MATERIALS } from '../data/estrumetalSeed';
import {
  ExcelCostSheetConfig,
  ExcelMachineCostEntry,
  ExcelMaterialCatalogItem,
  ExcelOperatorEntry,
  ExcelProductMaterialLine,
  ExcelProductRowInput,
  buildExcelSheetCsv,
  computeProductMaterialsCost,
  createBlankProductionConfig,
  createShopSmartCasePreset,
  evaluateExcelCostSheet,
  round2,
} from '../utils/excelProductionCosting';
import { QuotationLineItem } from '../utils/quotationSkillEngine';
import { ShopSmartPanaderosView } from './ShopSmartPanaderosView';
import { PoultryMeshServiceView } from './PoultryMeshServiceView';
import { LockerCot257View } from './LockerCot257View';

interface ExcelProductionQuoterViewProps {
  maquinasGrist: EstrumetalMaquina[];
  rescuedMachines: MachineResource[];
  materialesGrist: EstrumetalMaterial[];
  rescuedMaterials: RawMaterialItem[];
  clientes: EstrumetalCliente[];
  parametrosPlanta?: EstrumetalParametros;
  paramPintura?: CelindiParamPintura;
  unifiedTarifaHhPen?: number;
  costModeLabel?: string;
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

const PROCESS_PRESETS = [
  'Corte',
  'Armado',
  'Soldado',
  'Acabado',
  'Plegado CNC',
  'Punzonado CNC',
  'Pintura Electrostática',
  'Enderezado / Rolado',
  'Embalaje',
];

const WORKSHOP_SHARED_COSTS: ExcelMachineCostEntry[] = [
  {
    id: 'taller-luz-bt4',
    name: 'Luz',
    category: 'taller',
    totalCostPen: 1450,
    hourlyRatePen: 15.0,
    sourceLabel: 'Recibo BT4 prorrateado',
  },
  {
    id: 'taller-desgastes',
    name: 'Desgastes',
    category: 'taller',
    totalCostPen: 710.16,
    hourlyRatePen: 4.82,
    sourceLabel: 'Fondo desgaste máquinas',
  },
  {
    id: 'taller-indirectos',
    name: 'Indirectos',
    category: 'taller',
    totalCostPen: 1650,
    hourlyRatePen: 16.5,
    sourceLabel: 'Gastos fijos y supervisión',
  },
];

export const ExcelProductionQuoterView: React.FC<ExcelProductionQuoterViewProps> = ({
  maquinasGrist,
  rescuedMachines,
  materialesGrist,
  rescuedMaterials,
  clientes,
  parametrosPlanta = DEFAULT_PARAMETROS_ESTRUMETAL,
  paramPintura = DEFAULT_PARAM_PINTURA,
  unifiedTarifaHhPen,
  costModeLabel,
  onSendToDirectQuoter,
}) => {
  const [viewMode, setViewMode] = useState<'builder' | 'excel' | 'panaderos' | 'mallas' | 'lockers257'>('lockers257');
  const [config, setConfig] = useState<ExcelCostSheetConfig>(() => {
    const blank = createBlankProductionConfig();
    return {
      ...blank,
      clientOrOrderTitle: 'Producción Especial a Medida',
    };
  });

  // Search & draft inputs for Builder steps
  const [materialSearch, setMaterialSearch] = useState<string>('');
  const [selectedProductTargetId, setSelectedProductTargetId] = useState<string>('draft');
  const [materialQtyInput, setMaterialQtyInput] = useState<number>(10);

  // Manual operator draft
  const [customOpName, setCustomOpName] = useState<string>('');
  const [customOpRole, setCustomOpRole] = useState<string>('Ayudante / Soldador');
  const [customOpRate, setCustomOpRate] = useState<number>(10.5);

  // Custom process draft
  const [customProcName, setCustomProcName] = useState<string>('');
  const [customProcOpId, setCustomProcOpId] = useState<string>('');

  // Draft new product form (added via "+ Agregar Producto")
  const [draftProductName, setDraftProductName] = useState<string>('');
  const [draftProductQty, setDraftProductQty] = useState<number>(20);
  const [draftProductSharedHours, setDraftProductSharedHours] = useState<number>(4);
  const [draftProductProcessDays, setDraftProductProcessDays] = useState<Record<string, number>>({});
  const [draftProductMachineHours, setDraftProductMachineHours] = useState<Record<string, number>>({});
  const [draftProductConsumables, setDraftProductConsumables] = useState<Record<string, number>>({
    'cons-default': 1,
  });
  const [draftProductMaterials, setDraftProductMaterials] = useState<ExcelProductMaterialLine[]>([]);
  const [draftProductManualMaterial, setDraftProductManualMaterial] = useState<number>(0);
  const [draftProductExtraS, setDraftProductExtraS] = useState<number>(0);
  const [builderFeedback, setBuilderFeedback] = useState<string | null>(null);

  // Selected cell coordinate in Vista Excel for Formula Bar (fx)
  const [selectedCoord, setSelectedCoord] = useState<string>('A1');

  // Build unified machine catalog from Grist 14 machines (Costo de Posesión + Operación) + FROR + workshop shared costs
  const machineCatalog: ExcelMachineCostEntry[] = useMemo(() => {
    const gristEntries: ExcelMachineCostEntry[] = maquinasGrist.map((m) => {
      const rate = m.Tarifa_total_hora > 0 ? m.Tarifa_total_hora : m.Tarifa_uso_hora;
      const posesion = m.Costo_posesion_hora || m.Tarifa_uso_hora;
      const operacion = m.Costo_operacion_hora || 0;
      return {
        id: `grist-mach-${m.id}`,
        name: m.Maquina,
        category: 'maquina',
        totalCostPen: round2(Math.max(40, rate * 8)), // 1 jornada ref editable
        hourlyRatePen: round2(rate),
        sourceLabel: `Posesión S/ ${posesion.toFixed(2)} + Op. S/ ${operacion.toFixed(2)} (${Math.round((m.Pct_encendido_real || 0.5) * 100)}% uso)`,
      };
    });

    const fallbackFror: ExcelMachineCostEntry[] =
      gristEntries.length === 0
        ? rescuedMachines.map((rm) => ({
            id: `fror-${rm.id}`,
            name: rm.name,
            category: 'maquina',
            totalCostPen: round2((rm.maintenancePenPerHour + rm.powerKw * 0.72) * 8),
            hourlyRatePen: round2(rm.maintenancePenPerHour + rm.powerKw * 0.72),
            sourceLabel: `FROR · ${rm.code}`,
          }))
        : [];

    return [...gristEntries, ...fallbackFror, ...WORKSHOP_SHARED_COSTS];
  }, [maquinasGrist, rescuedMachines]);

  // Build unified operator roster from REAL_GRIST_WORKERS
  const operatorRoster = useMemo(() => {
    return REAL_GRIST_WORKERS.slice(0, 11).map((w) => ({
      id: `worker-${w.id}`,
      name: w.nombre,
      shortName: w.nombre.split(' ').slice(0, 2).join(' '),
      role: w.especialidad,
      hourlyRate: w.costoHoraActualPen,
    }));
  }, []);

  // Build unified searchable material catalog with prices
  const materialCatalog: ExcelMaterialCatalogItem[] = useMemo(() => {
    const byKey = new Map<string, ExcelMaterialCatalogItem>();

    materialesGrist.forEach((mat) => {
      const id = `gmat-${mat.id}`;
      byKey.set(id, {
        id,
        sku: `MAT-${mat.id}`,
        name: `${mat.Nombre} (${mat.Diametro_mm} mm)`,
        category: mat.Tipo === 'varilla' ? 'Varillas' : 'Alambres',
        unit: mat.Unidad_precio.replace('S/ x ', ''),
        unitPricePen: round2(mat.Precio_actual),
        supplier: 'PTP / PRODAC (Grist)',
      });
    });

    [...rescuedMaterials, ...INITIAL_RAW_MATERIALS].forEach((rm) => {
      if (byKey.has(rm.id)) return;
      const price = rm.pricePen && rm.pricePen > 0 ? rm.pricePen : 18.5; // fallback ref editable if null
      byKey.set(rm.id, {
        id: rm.id,
        sku: rm.sku,
        name: rm.name,
        category: rm.category,
        unit: rm.unit,
        unitPricePen: round2(price),
        supplier: rm.supplier,
      });
    });

    return Array.from(byKey.values());
  }, [materialesGrist, rescuedMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return materialCatalog;
    return materialCatalog.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.supplier.toLowerCase().includes(q)
    );
  }, [materialCatalog, materialSearch]);

  // Evaluate the live Excel sheet at all times
  const evaluatedSheet = useMemo(() => evaluateExcelCostSheet(config), [config]);

  const selectedCell = evaluatedSheet.cellsByCoord[selectedCoord] || evaluatedSheet.cellsByCoord['A1'];

  // Handlers: Machines (Step 1)
  const handleToggleMachine = (entry: ExcelMachineCostEntry) => {
    setConfig((prev) => {
      const exists = prev.machines.some((m) => m.id === entry.id);
      return {
        ...prev,
        machines: exists
          ? prev.machines.filter((m) => m.id !== entry.id)
          : [...prev.machines, { ...entry }],
      };
    });
  };

  const handleUpdateMachineTotalCost = (machineId: string, nextTotal: number) => {
    setConfig((prev) => ({
      ...prev,
      machines: prev.machines.map((m) =>
        m.id === machineId ? { ...m, totalCostPen: Math.max(0, nextTotal) } : m
      ),
    }));
  };

  // Handlers: Operators (Step 2)
  const handleToggleOperator = (op: {
    id: string;
    name: string;
    role: string;
    hourlyRate: number;
  }) => {
    setConfig((prev) => {
      const exists = prev.operators.some((o) => o.id === op.id);
      if (exists) {
        return {
          ...prev,
          operators: prev.operators.filter((o) => o.id !== op.id),
          processes: prev.processes.map((p) => ({
            ...p,
            assignedOperatorIds: p.assignedOperatorIds.filter((oid) => oid !== op.id),
          })),
        };
      }
      const nextOp: ExcelOperatorEntry = {
        id: op.id,
        name: op.name,
        role: op.role,
        hourlyRate: op.hourlyRate,
        includeDailyOvertime: true,
      };
      return {
        ...prev,
        operators: [...prev.operators, nextOp],
      };
    });
  };

  const handleAddCustomOperator = () => {
    const trimmed = customOpName.trim();
    if (!trimmed) return;
    const newOp: ExcelOperatorEntry = {
      id: `op-custom-${Date.now()}`,
      name: trimmed,
      role: customOpRole.trim() || 'Operario',
      hourlyRate: Math.max(1, customOpRate || 10),
      includeDailyOvertime: true,
    };
    setConfig((prev) => ({
      ...prev,
      operators: [...prev.operators, newOp],
    }));
    setCustomOpName('');
  };

  const handleUpdateOperatorRate = (opId: string, hourlyRate: number) => {
    setConfig((prev) => ({
      ...prev,
      operators: prev.operators.map((o) =>
        o.id === opId ? { ...o, hourlyRate: Math.max(0, hourlyRate) } : o
      ),
    }));
  };

  const handleToggleAllDailyOvertime = (includeOvertime: boolean) => {
    setConfig((prev) => ({
      ...prev,
      operators: prev.operators.map((o) => ({ ...o, includeDailyOvertime: includeOvertime })),
    }));
  };

  // Handlers: Materials (Step 3)
  const handleAddMaterialToTarget = (mat: ExcelMaterialCatalogItem) => {
    const qty = Math.max(0.1, materialQtyInput || 1);
    const newLine: ExcelProductMaterialLine = {
      id: `matline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      materialId: mat.id,
      name: mat.name,
      unit: mat.unit,
      quantity: qty,
      unitPricePen: mat.unitPricePen,
    };

    if (selectedProductTargetId === 'draft' || config.products.length === 0) {
      setDraftProductMaterials((prev) => [...prev, newLine]);
      setBuilderFeedback(`Material "${mat.name}" (${qty} ${mat.unit} · S/ ${(qty * mat.unitPricePen).toFixed(2)}) agregado al producto en borrador.`);
    } else {
      setConfig((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === selectedProductTargetId ? { ...p, materials: [...p.materials, newLine] } : p
        ),
      }));
      const targetProd = config.products.find((p) => p.id === selectedProductTargetId);
      setBuilderFeedback(`Material "${mat.name}" agregado a "${targetProd?.name || 'Producto'}".`);
    }
  };

  // Handlers: Processes (Step 4)
  const handleToggleProcessPreset = (procName: string) => {
    setConfig((prev) => {
      const existing = prev.processes.find(
        (p) => p.name.toLowerCase() === procName.toLowerCase()
      );
      if (existing) {
        return {
          ...prev,
          processes: prev.processes.filter((p) => p.id !== existing.id),
        };
      }
      const defaultOpId = prev.operators[0]?.id ? [prev.operators[0].id] : [];
      return {
        ...prev,
        processes: [
          ...prev.processes,
          {
            id: `proc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name: procName,
            assignedOperatorIds: defaultOpId,
          },
        ],
      };
    });
  };

  const handleAddCustomProcess = () => {
    const name = customProcName.trim();
    if (!name) return;
    const opIds = customProcOpId
      ? [customProcOpId]
      : config.operators[0]?.id
      ? [config.operators[0].id]
      : [];
    setConfig((prev) => ({
      ...prev,
      processes: [
        ...prev.processes,
        {
          id: `proc-custom-${Date.now()}`,
          name,
          assignedOperatorIds: opIds,
        },
      ],
    }));
    setCustomProcName('');
  };

  const handleToggleProcessOperator = (processId: string, operatorId: string) => {
    setConfig((prev) => ({
      ...prev,
      processes: prev.processes.map((p) => {
        if (p.id !== processId) return p;
        const has = p.assignedOperatorIds.includes(operatorId);
        return {
          ...p,
          assignedOperatorIds: has
            ? p.assignedOperatorIds.filter((id) => id !== operatorId)
            : [...p.assignedOperatorIds, operatorId],
        };
      }),
    }));
  };

  // Handler: "+ Agregar Producto" button in Step 4
  const handleAddDraftProduct = () => {
    const cleanName = draftProductName.trim() || `Producto #${config.products.length + 1}`;
    const qty = Math.max(1, draftProductQty || 1);

    const processDays: Record<string, Record<string, number>> = {};
    config.processes.forEach((proc) => {
      const daysVal = draftProductProcessDays[proc.id] ?? 1;
      const opMap: Record<string, number> = {};
      proc.assignedOperatorIds.forEach((opId, idx) => {
        opMap[opId] = idx === 0 ? daysVal : 0.5;
      });
      processDays[proc.id] = opMap;
    });

    const machineHours: Record<string, number> = {};
    config.machines.forEach((m) => {
      machineHours[m.id] =
        draftProductMachineHours[m.id] !== undefined
          ? draftProductMachineHours[m.id]
          : draftProductSharedHours;
    });

    const newProd: ExcelProductRowInput = {
      id: `prod-${Date.now()}`,
      name: cleanName,
      qty,
      processDays,
      machineHours,
      sharedWorkshopHours: Math.max(0.25, draftProductSharedHours || 1),
      consumableUnits: { ...draftProductConsumables },
      materials: [...draftProductMaterials],
      manualMaterialCostPen: Math.max(0, draftProductManualMaterial || 0),
      extraPerPieceS: Math.max(0, draftProductExtraS || 0),
    };

    setConfig((prev) => ({
      ...prev,
      products: [...prev.products, newProd],
    }));

    // Reset draft for next product
    setDraftProductName('');
    setDraftProductMaterials([]);
    setDraftProductManualMaterial(0);
    setBuilderFeedback(`"${cleanName}" (${qty} und.) agregado a la hoja. Puedes seguir agregando o abrir Vista Excel.`);
  };

  // Load ShopSmart real case preset
  const handleLoadShopSmartPreset = () => {
    const preset = createShopSmartCasePreset();
    setConfig(preset);
    setSelectedCoord('P12');
    setBuilderFeedback(
      'Caso real ShopSmart cargado (4 operarios · 4 máquinas/taller · 5 productos · 111 piezas). Cambia a Vista Excel para inspeccionar todas las fórmulas.'
    );
  };

  // Reset to clean production
  const handleResetBlank = () => {
    setConfig(createBlankProductionConfig());
    setDraftProductMaterials([]);
    setDraftProductName('');
    setSelectedCoord('A1');
    setBuilderFeedback('Hoja limpia para nueva producción única.');
  };

  // Export CSV
  const handleExportCsv = () => {
    const csv = buildExcelSheetCsv(evaluatedSheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Estructura_Costo_${(config.clientOrOrderTitle || 'Produccion')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 32)}_${config.dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Send products to Sub-tab 4 Direct PDF Emitter
  const handleSendSheetToPdfEmitter = () => {
    if (evaluatedSheet.productRows.length === 0) return;
    const matchedClient = clientes.find((c) =>
      c.Razon_social.toLowerCase().includes((config.clientOrOrderTitle || '').toLowerCase())
    );
    const items: QuotationLineItem[] = evaluatedSheet.productRows.map((pr, idx) => ({
      id: `xl-it-${Date.now()}-${idx}`,
      cantidad: pr.product.qty,
      precio: pr.unitSalePriceU,
      nombre: pr.product.name.toUpperCase(),
      detalle: [
        `Fabricación metalmecánica según hoja de costos (${config.processes.map((p) => p.name).join(', ') || 'procesos de planta'}).`,
        `Costo unitario base: S/ ${pr.totalUnitCostT.toFixed(2)} · Incluye materiales e insumos de producción.`,
      ],
      familia: 'Producción a Medida',
    }));

    onSendToDirectQuoter({
      clientName: matchedClient?.Razon_social || config.clientOrOrderTitle || 'CLIENTE POR CONFIRMAR',
      clientRuc: matchedClient?.RUC || '',
      concepto: `FABRICACIÓN DE ${config.clientOrOrderTitle.toUpperCase()}`,
      items,
    });
  };

  // Inline Excel Grid Update helpers
  const updateProductField = (
    prodId: string,
    updater: (p: ExcelProductRowInput) => ExcelProductRowInput
  ) => {
    setConfig((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === prodId ? updater(p) : p)),
    }));
  };

  const draftMaterialsTotal = draftProductMaterials.reduce(
    (a, m) => a + m.quantity * m.unitPricePen,
    0
  );

  return (
    <div className="space-y-4">
      {/* Top Header & Mode Switcher */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-slate-100">
            Cotizador Rápido de Producción Única (Formato Excel 3 Zonas)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configura máquinas ({maquinasGrist.length} unificadas), operarios, materiales y procesos ·{' '}
            {unifiedTarifaHhPen !== undefined ? (
              <span className="font-mono text-sky-600 dark:text-sky-400 font-semibold">
                Fuente Única Planta: S/ {unifiedTarifaHhPen.toFixed(2)}/HH ({costModeLabel || 'Económico'})
              </span>
            ) : (
              'Genera la hoja Excel exacta con fórmulas automáticas'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadShopSmartPreset}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Cargar Caso Real: ShopSmart (5 muebles · 111 pzas)
          </button>

          <button
            type="button"
            onClick={handleResetBlank}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('builder')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'builder'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>1. Configurador Rápido</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('excel')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'excel'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>2. Vista Excel ({evaluatedSheet.productRows.length} prod.)</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('panaderos')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'panaderos'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>3. Muebles Panaderos</span>
            </button>

            <button
              type="button"
              data-testid="tab-mallas-avicolas"
              onClick={() => setViewMode('mallas')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'mallas'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>4. Mallas Avícolas (Pisos &amp; Techos)</span>
            </button>

            <button
              type="button"
              data-testid="tab-lockers-cot257"
              onClick={() => setViewMode('lockers257')}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'lockers257'
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>5. Lockers COT-257 (Shop Smart)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner if any */}
      {builderFeedback && (
        <div className="px-3.5 py-2 bg-sky-500/10 border border-sky-500/30 rounded text-xs text-sky-800 dark:text-sky-200 flex items-center justify-between gap-2">
          <span>{builderFeedback}</span>
          <button
            type="button"
            onClick={() => setBuilderFeedback(null)}
            className="text-sky-600 dark:text-sky-300 hover:underline font-medium shrink-0"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* ===================================================================
          MODE 3: SHOP SMART MUEBLES PANADEROS (CONTRATOS 002 & 003-SS + GANTT)
         =================================================================== */}
      {viewMode === 'panaderos' && (
        <ShopSmartPanaderosView
          parametrosPlanta={parametrosPlanta}
          paramPintura={paramPintura}
          maquinas={maquinasGrist}
          onLoadIntoExcelSheet={(preset, label) => {
            setConfig(preset);
            setSelectedCoord('A1');
            setViewMode('excel');
            setBuilderFeedback(
              `${label} cargado en la Hoja Excel 3 Zonas con fórmulas enlazadas a Zona 1 (incluyendo jornada D+THE / D+HE y costos auditados).`
            );
          }}
          onSendToDirectQuoter={onSendToDirectQuoter}
        />
      )}

      {/* ===================================================================
          MODE 4: SERVICIO DE MALLAS AVÍCOLAS (PISOS & TECHOS PARA TERCEROS)
         =================================================================== */}
      {viewMode === 'mallas' && (
        <PoultryMeshServiceView
          parametrosPlanta={parametrosPlanta}
          maquinas={maquinasGrist}
          onLoadIntoExcelSheet={(preset, label) => {
            setConfig(preset);
            setSelectedCoord('A1');
            setViewMode('excel');
            setBuilderFeedback(
              `${label} cargado en la Hoja Excel 3 Zonas con fórmulas enlazadas a Zona 1.`
            );
          }}
          onSendToDirectQuoter={onSendToDirectQuoter}
        />
      )}

      {/* ===================================================================
          MODE 5: COT-257-2026 LOCKERS PARA COLEGIO (SHOP SMART · 30 + 200 UND)
         =================================================================== */}
      {viewMode === 'lockers257' && (
        <LockerCot257View
          parametrosPlanta={parametrosPlanta}
          paramPintura={paramPintura}
          maquinas={maquinasGrist}
          onLoadIntoExcelSheet={(preset, label) => {
            setConfig(preset);
            setSelectedCoord('A1');
            setViewMode('excel');
            setBuilderFeedback(
              `${label} cargado en la Hoja Excel 3 Zonas con fórmulas enlazadas a Zona 1.`
            );
          }}
          onSendToDirectQuoter={onSendToDirectQuoter}
        />
      )}

      {/* Live Summary Strip (Builder & Excel Modes) */}
      {viewMode !== 'panaderos' && viewMode !== 'mallas' && viewMode !== 'lockers257' && (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-mono tabular-nums">
        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Zona 1 · Operarios
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {config.operators.length} pers. · {config.processes.length} proc.
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Máquinas / Taller Activos
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {config.machines.length} selec.
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Costo Total Lote ({evaluatedSheet.totalPieces} pzas)
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            S/ {evaluatedSheet.totalLotCostPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Venta Lote (Sin IGV)
          </div>
          <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
            S/ {evaluatedSheet.totalLotSaleNoIgvPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Margen Real s/ Venta
          </div>
          <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {evaluatedSheet.effectiveMarginOnSellPct.toFixed(2)}% (Markup {evaluatedSheet.effectiveMarkupPct.toFixed(1)}%)
          </div>
        </div>
      </div>
      )}

      {/* ===================================================================
          MODE 1: CONFIGURADOR RÁPIDO PASO A PASO (CON BOTONES)
         =================================================================== */}
      {viewMode === 'builder' && (
        <div className="space-y-4">
          {/* ZONA 0: CLIENTE, FECHA Y REGLA DE MARGEN */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                Zona 0 · Identificación de la Orden (Celda A1) y Margen
              </h3>
              <span className="font-mono text-[11px] text-slate-500">
                {evaluatedSheet.titleA1}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Cliente u Orden de Producción
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={config.clientOrOrderTitle}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, clientOrOrderTitle: e.target.value }))
                    }
                    placeholder="Ej. Exhibidores Metalmecánicos Cliente X..."
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <select
                    aria-label="Seleccionar cliente SUNAT"
                    value=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setConfig((prev) => ({ ...prev, clientOrOrderTitle: e.target.value }));
                    }}
                    className="w-40 px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="">Elegir SUNAT...</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.Razon_social}>
                        {c.Razon_social}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Fecha
                </label>
                <input
                  type="date"
                  value={config.dateStr}
                  onChange={(e) => setConfig((prev) => ({ ...prev, dateStr: e.target.value }))}
                  className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Margen / Precio Venta (Col. U)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={config.marginPercent}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        marginPercent: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-20 px-2 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right"
                  />
                  <select
                    aria-label="Modo de cálculo de margen"
                    value={config.marginMode}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        marginMode: e.target.value as 'markup_excel' | 'margin_on_sell',
                      }))
                    }
                    className="flex-1 px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="margin_on_sell">% sobre Venta: T/(1-m)</option>
                    <option value="markup_excel">Excel Factor: T*(1+m)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* PASO 1: ELEGIR MÁQUINAS CON BOTONES */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-500" />
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  Paso 1 · ¿Qué máquinas y costos de taller se usarán? (Click para elegir)
                </h3>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {config.machines.length} seleccionadas · Prorrateo automático por horas (fracciones suman 1)
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {machineCatalog.map((mach) => {
                const isSelected = config.machines.some((m) => m.id === mach.id);
                return (
                  <button
                    key={mach.id}
                    type="button"
                    onClick={() => handleToggleMachine(mach)}
                    className={`px-3 py-2 rounded border text-left transition-colors flex items-center gap-2 ${
                      isSelected
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    )}
                    <div>
                      <div className="font-semibold leading-tight">{mach.name}</div>
                      <div
                        className={`text-[10px] font-mono ${
                          isSelected ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {mach.sourceLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {config.machines.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Tarifa / Costo Total asignado a esta producción por máquina o concepto compartido (se reparte proporcionalmente según las horas de cada producto):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {config.machines.map((m) => (
                    <div
                      key={m.id}
                      className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between gap-2"
                    >
                      <span className="font-medium truncate" title={m.name}>
                        {m.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-slate-400 font-mono">S/</span>
                        <input
                          type="number"
                          aria-label={`Costo total de ${m.name}`}
                          min={0}
                          step="1"
                          value={m.totalCostPen}
                          onChange={(e) =>
                            handleUpdateMachineTotalCost(m.id, Number(e.target.value) || 0)
                          }
                          className="w-20 px-1.5 py-1 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PASO 2: OPERADORES (CUÁNTOS Y QUIÉNES) */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-500" />
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  Paso 2 · ¿Cuántos operadores y quiénes participan? (Genera Zona 1)
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {config.operators.length} operador(es) seleccionados
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleToggleAllDailyOvertime(
                      !config.operators.every((o) => o.includeDailyOvertime)
                    )
                  }
                  className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-medium"
                >
                  {config.operators.every((o) => o.includeDailyOvertime)
                    ? 'Fórmula D: 8.5*B + C (Con HE)'
                    : 'Fórmula D: 8.5*B (Sin HE)'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {operatorRoster.map((op) => {
                const isSelected = config.operators.some((o) => o.id === op.id);
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => handleToggleOperator(op)}
                    className={`px-3 py-2 rounded border text-left transition-colors flex items-center gap-2 ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    )}
                    <div>
                      <div className="font-semibold leading-tight">{op.shortName}</div>
                      <div
                        className={`text-[10px] font-mono ${
                          isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        S/ {op.hourlyRate.toFixed(2)}/h · {op.role.slice(0, 26)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Add custom operator + edit selected rates */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">
                  Agregar otro operario manual
                </label>
                <input
                  type="text"
                  value={customOpName}
                  onChange={(e) => setCustomOpName(e.target.value)}
                  placeholder="Nombre del operario..."
                  className="w-44 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Especialidad</label>
                <input
                  type="text"
                  value={customOpRole}
                  onChange={(e) => setCustomOpRole(e.target.value)}
                  className="w-36 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Costo/h (S/)</label>
                <input
                  type="number"
                  step="0.1"
                  min={1}
                  value={customOpRate}
                  onChange={(e) => setCustomOpRate(Number(e.target.value) || 0)}
                  className="w-20 px-2 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right"
                />
              </div>
              <button
                type="button"
                onClick={handleAddCustomOperator}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Operario</span>
              </button>
            </div>

            {evaluatedSheet.operatorRows.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                {evaluatedSheet.operatorRows.map((opRow) => (
                  <div
                    key={opRow.operator.id}
                    className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold truncate">
                        Fila {opRow.excelRow}: {opRow.operator.name}
                      </span>
                      <button
                        type="button"
                        aria-label={`Quitar a ${opRow.operator.name}`}
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            operators: prev.operators.filter((o) => o.id !== opRow.operator.id),
                          }))
                        }
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <label className="text-slate-500">
                        B{opRow.excelRow} (S/h):
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          value={opRow.operator.hourlyRate}
                          onChange={(e) =>
                            handleUpdateOperatorRate(
                              opRow.operator.id,
                              Number(e.target.value) || 0
                            )
                          }
                          className="ml-1 w-16 px-1 py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                        />
                      </label>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        D{opRow.excelRow}: S/ {opRow.dailyCostD.toFixed(2)}/día
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PASO 3: MATERIALES CON BUSCADOR Y PRECIOS */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-500" />
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  Paso 3 · Elegir Materiales desde la Lista con Buscador (Con Precios Reales)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[11px] text-slate-500">
                  Asignar a:
                  <select
                    value={selectedProductTargetId}
                    onChange={(e) => setSelectedProductTargetId(e.target.value)}
                    className="ml-1.5 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium"
                  >
                    <option value="draft">
                      Producto en borrador ({draftProductName || 'Nuevo producto'})
                    </option>
                    {config.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.qty} und.)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-[11px] text-slate-500">
                  Cant. material:
                  <input
                    type="number"
                    min={0.1}
                    step="0.5"
                    value={materialQtyInput}
                    onChange={(e) => setMaterialQtyInput(Math.max(0.1, Number(e.target.value) || 1))}
                    className="ml-1.5 w-20 px-2 py-1 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-right"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Left 2/3: Searchable Material Catalog */}
              <div className="lg:col-span-2 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={materialSearch}
                    onChange={(e) => setMaterialSearch(e.target.value)}
                    placeholder="Buscar material por nombre, diámetro o SKU (ej. Alambre 4mm, Plancha, Varilla 6mm, Tubo, Pharus)..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-xs"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-1.5 px-2.5">Material</th>
                        <th className="py-1.5 px-2">Categoría</th>
                        <th className="py-1.5 px-2 text-right">Precio Unit.</th>
                        <th className="py-1.5 px-2 text-right">Subtotal ({materialQtyInput})</th>
                        <th className="py-1.5 px-2 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredMaterials.map((mat) => (
                        <tr
                          key={mat.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="py-1.5 px-2.5">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {mat.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {mat.sku} · {mat.supplier}
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-slate-500">{mat.category}</td>
                          <td className="py-1.5 px-2 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            S/ {mat.unitPricePen.toFixed(2)} / {mat.unit}
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            S/ {(mat.unitPricePen * materialQtyInput).toFixed(2)}
                          </td>
                          <td className="py-1.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleAddMaterialToTarget(mat)}
                              className="px-2 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Elegir</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredMaterials.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-400">
                            No hay materiales que coincidan con &ldquo;{materialSearch}&rdquo;.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right 1/3: Selected Materials for Target Product */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>Materiales cargados al producto</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      S/{' '}
                      {(selectedProductTargetId === 'draft'
                        ? draftMaterialsTotal + draftProductManualMaterial
                        : computeProductMaterialsCost(
                            config.products.find((p) => p.id === selectedProductTargetId) || {
                              id: '',
                              name: '',
                              qty: 1,
                              processDays: {},
                              machineHours: {},
                              sharedWorkshopHours: 0,
                              consumableUnits: {},
                              materials: [],
                              manualMaterialCostPen: 0,
                              extraPerPieceS: 0,
                            }
                          )
                      ).toFixed(2)}
                    </span>
                  </div>

                  {selectedProductTargetId === 'draft' ? (
                    draftProductMaterials.length === 0 ? (
                      <div className="text-[11px] text-slate-400 py-4 text-center">
                        Haz clic en &ldquo;Elegir&rdquo; en el buscador para sumar materiales con su precio al producto en borrador.
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {draftProductMaterials.map((ml) => (
                          <div
                            key={ml.id}
                            className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="truncate">
                              <div className="font-medium truncate">{ml.name}</div>
                              <div className="font-mono text-slate-400">
                                {ml.quantity} {ml.unit} × S/ {ml.unitPricePen.toFixed(2)} = S/{' '}
                                {(ml.quantity * ml.unitPricePen).toFixed(2)}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={`Eliminar material ${ml.name}`}
                              onClick={() =>
                                setDraftProductMaterials((prev) =>
                                  prev.filter((item) => item.id !== ml.id)
                                )
                              }
                              className="text-slate-400 hover:text-red-500 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {(
                        config.products.find((p) => p.id === selectedProductTargetId)?.materials ||
                        []
                      ).map((ml) => (
                        <div
                          key={ml.id}
                          className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="truncate">
                            <div className="font-medium truncate">{ml.name}</div>
                            <div className="font-mono text-slate-400">
                              {ml.quantity} × S/ {ml.unitPricePen.toFixed(2)} = S/{' '}
                              {(ml.quantity * ml.unitPricePen).toFixed(2)}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`Eliminar material ${ml.name}`}
                            onClick={() =>
                              updateProductField(selectedProductTargetId, (p) => ({
                                ...p,
                                materials: p.materials.filter((x) => x.id !== ml.id),
                              }))
                            }
                            className="text-slate-400 hover:text-red-500 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedProductTargetId === 'draft' && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <label className="block text-[10px] text-slate-500 mb-0.5">
                      O monto adicional manual de material (S/)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={draftProductManualMaterial}
                      onChange={(e) =>
                        setDraftProductManualMaterial(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full px-2 py-1 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* PASO 4: PROCESOS Y BOTÓN + AGREGAR PRODUCTO */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-500" />
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  Paso 4 · Procesos de Producción y Agregar Productos (+ Agregar)
                </h3>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Cada proceso toma el costo/día de Zona 1 (Col. D) por fórmula
              </span>
            </div>

            {/* Process Presets & Assignment */}
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Activar procesos en orden del flujo productivo:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROCESS_PRESETS.map((procName) => {
                  const active = config.processes.some(
                    (p) => p.name.toLowerCase() === procName.toLowerCase()
                  );
                  return (
                    <button
                      key={procName}
                      type="button"
                      onClick={() => handleToggleProcessPreset(procName)}
                      className={`px-2.5 py-1.5 rounded border font-medium flex items-center gap-1 transition-colors ${
                        active
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{procName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Add custom process */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={customProcName}
                  onChange={(e) => setCustomProcName(e.target.value)}
                  placeholder="Otro proceso personalizado..."
                  className="w-48 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
                {config.operators.length > 0 && (
                  <select
                    aria-label="Operario asignado al nuevo proceso"
                    value={customProcOpId}
                    onChange={(e) => setCustomProcOpId(e.target.value)}
                    className="px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  >
                    <option value="">Asignar operario por defecto...</option>
                    {config.operators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleAddCustomProcess}
                  className="px-2.5 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white rounded font-medium flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Proceso</span>
                </button>
              </div>

              {/* Operator assignment matrix per active process */}
              {config.processes.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2">
                  {config.processes.map((proc) => (
                    <div
                      key={proc.id}
                      className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {proc.name}
                        </span>
                        <button
                          type="button"
                          aria-label={`Quitar proceso ${proc.name}`}
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              processes: prev.processes.filter((p) => p.id !== proc.id),
                            }))
                          }
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-500">Operario(s) Zona 1:</div>
                      {config.operators.length === 0 ? (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400">
                          Elige operarios en el Paso 2.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {config.operators.map((op) => {
                            const assigned = proc.assignedOperatorIds.includes(op.id);
                            return (
                              <button
                                key={op.id}
                                type="button"
                                onClick={() => handleToggleProcessOperator(proc.id, op.id)}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                                  assigned
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {op.name.split(' ')[0]}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Adder Bar ("+ Agregar Producto") */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded space-y-3">
              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                <span>Agregar Producto a la Hoja de Costos</span>
                <span className="font-mono text-[11px] text-slate-500">
                  Material en borrador: S/ {(draftMaterialsTotal + draftProductManualMaterial).toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <div className="lg:col-span-2">
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Nombre del Producto / Mueble / Pieza
                  </label>
                  <input
                    type="text"
                    value={draftProductName}
                    onChange={(e) => setDraftProductName(e.target.value)}
                    placeholder="Ej. Exhibidor Metálico 4 Niveles..."
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Cantidad de Piezas (Col B)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draftProductQty}
                    onChange={(e) => setDraftProductQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Horas Máquina / Taller
                  </label>
                  <input
                    type="number"
                    min={0.25}
                    step="0.5"
                    value={draftProductSharedHours}
                    onChange={(e) =>
                      setDraftProductSharedHours(Math.max(0.25, Number(e.target.value) || 1))
                    }
                    className="w-full px-2.5 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Adicional x Pza Col S (S/)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="5"
                    value={draftProductExtraS}
                    onChange={(e) =>
                      setDraftProductExtraS(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-2.5 py-1.5 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                  />
                </div>
              </div>

              {/* Process Days inputs for the draft product */}
              {config.processes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">Días por proceso:</span>
                  {config.processes.map((proc) => (
                    <label
                      key={proc.id}
                      className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-[11px]"
                    >
                      <span>{proc.name}:</span>
                      <input
                        type="number"
                        min={0}
                        step="0.25"
                        value={draftProductProcessDays[proc.id] ?? 1}
                        onChange={(e) =>
                          setDraftProductProcessDays((prev) => ({
                            ...prev,
                            [proc.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-14 px-1 py-0.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-right"
                      />
                      <span className="text-slate-400">d</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Machine Hours & Consumables overrides */}
              {config.machines.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-slate-500">Horas por máquina:</span>
                  {config.machines.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-[11px]"
                    >
                      <span className="truncate max-w-28">{m.name}:</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={
                          draftProductMachineHours[m.id] !== undefined
                            ? draftProductMachineHours[m.id]
                            : draftProductSharedHours
                        }
                        onChange={(e) =>
                          setDraftProductMachineHours((prev) => ({
                            ...prev,
                            [m.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-14 px-1 py-0.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-right"
                      />
                      <span className="text-slate-400">h</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  {config.consumables.map((c) => (
                    <label key={c.id} className="flex items-center gap-1.5">
                      <span className="text-slate-500">{c.name} (S/ {c.unitCostPen}):</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={draftProductConsumables[c.id] ?? 1}
                        onChange={(e) =>
                          setDraftProductConsumables((prev) => ({
                            ...prev,
                            [c.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-16 px-1.5 py-1 font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-right"
                      />
                      <span className="text-slate-400">unid.</span>
                    </label>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddDraftProduct}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Agregar Producto a la Hoja</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode('excel')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Ver Vista Excel ({evaluatedSheet.productRows.length}) →</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Added products mini list */}
            {evaluatedSheet.productRows.length > 0 && (
              <div className="border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-1.5 px-3">Producto en Hoja</th>
                      <th className="py-1.5 px-2 text-right">Cant.</th>
                      <th className="py-1.5 px-2 text-right">Material</th>
                      <th className="py-1.5 px-2 text-right">Costo Unit. (T)</th>
                      <th className="py-1.5 px-2 text-right">Precio Unit. (U)</th>
                      <th className="py-1.5 px-2 text-right">Total Lote (Sin IGV)</th>
                      <th className="py-1.5 px-2 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                    {evaluatedSheet.productRows.map((pr) => (
                      <tr key={pr.product.id}>
                        <td className="py-1.5 px-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                          {pr.product.name}
                        </td>
                        <td className="py-1.5 px-2 text-right">{pr.product.qty}</td>
                        <td className="py-1.5 px-2 text-right">
                          S/ {computeProductMaterialsCost(pr.product).toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-right">S/ {pr.totalUnitCostT.toFixed(2)}</td>
                        <td className="py-1.5 px-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          S/ {pr.unitSalePriceU.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold">
                          S/ {pr.lotSaleTotal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-1.5 px-2 text-right font-sans">
                          <button
                            type="button"
                            aria-label={`Eliminar producto ${pr.product.name}`}
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                products: prev.products.filter((p) => p.id !== pr.product.id),
                              }))
                            }
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          MODE 2: VISTA EXCEL (HOJA DE ESTRUCTURA DE COSTOS DE PRODUCCIÓN 1:1)
         =================================================================== */}
      {viewMode === 'excel' && (
        <div className="space-y-3">
          {/* Excel Toolbar + Formula Bar (fx) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <span className="px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded font-bold text-slate-900 dark:text-slate-100 min-w-12 text-center">
                  {selectedCoord}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">fx</span>
                <div className="px-2.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 min-w-72 max-w-xl truncate">
                  {selectedCell?.formula || String(selectedCell?.value ?? '')}
                </div>
                {selectedCell?.note && (
                  <span className="font-sans text-[11px] text-slate-500 dark:text-slate-400 hidden xl:inline">
                    ({selectedCell.note})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('builder')}
                  className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded font-medium"
                >
                  ← Volver a Botones
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded font-medium flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Exportar CSV / Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendSheetToPdfEmitter}
                  disabled={evaluatedSheet.productRows.length === 0}
                  className="px-3 py-1 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white rounded font-semibold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar al Emisor PDF →</span>
                </button>
              </div>
            </div>

            {/* Excel Grid Container: Zona 0 + Zona 1 anchored independently from Zona 2 horizontal scroll */}
            <div className="bg-white dark:bg-slate-950">
              {/* ZONA 0 & ZONA 1 */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-300 dark:border-slate-700">
                      <th className="w-10 py-1 px-1.5 border-r border-slate-300 dark:border-slate-700 text-center font-normal">
                        #
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-52">
                        A
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-28">
                        B
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-28">
                        C
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-32">
                        D
                      </th>
                      <th className="py-1 px-2 text-left font-sans text-[11px] text-slate-500 dark:text-slate-400">
                        Notas de Estructura (Zona 0 + Zona 1)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Row 1: Zona 0 Title */}
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <td className="py-1.5 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-500">
                        1
                      </td>
                      <td
                        colSpan={4}
                        onClick={() => setSelectedCoord('A1')}
                        className={`py-1.5 px-2.5 font-sans font-bold text-sm text-slate-900 dark:text-slate-100 border-r border-slate-200 dark:border-slate-800 cursor-pointer ${
                          selectedCoord === 'A1'
                            ? 'ring-2 ring-inset ring-sky-500 bg-sky-50 dark:bg-sky-950/40'
                            : 'bg-sky-500/10'
                        }`}
                      >
                        {evaluatedSheet.titleA1}
                      </td>
                      <td className="py-1.5 px-2.5 font-sans text-[11px] text-slate-500">
                        ZONA 0: Título en A1
                      </td>
                    </tr>

                    {/* Row 2: Blank */}
                    <tr className="border-b border-slate-200 dark:border-slate-800 h-6">
                      <td className="bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-400">
                        2
                      </td>
                      <td colSpan={5} />
                    </tr>

                    {/* Row 3: Zona 1 Section Title */}
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <td className="py-1 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-500">
                        3
                      </td>
                      <td
                        colSpan={4}
                        onClick={() => setSelectedCoord('A3')}
                        className="py-1 px-2.5 font-sans font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/70 border-r border-slate-200 dark:border-slate-800 cursor-pointer"
                      >
                        ZONA 1: OPERARIOS (Tarifa Hora · Hora Extra · Costo Día)
                      </td>
                      <td className="py-1 px-2.5 font-sans text-[11px] text-slate-500">
                        La columna D alimenta todos los procesos de la Zona 2
                      </td>
                    </tr>

                    {/* Row 4: Zona 1 Headers */}
                    <tr className="border-b border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900 font-sans font-semibold text-slate-700 dark:text-slate-200">
                      <td className="py-1.5 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center font-mono text-slate-500">
                        4
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800">
                        Operario
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800 text-right">
                        Costo / Hora
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800 text-right">
                        H. Extra (125%)
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800 text-right text-sky-700 dark:text-sky-300">
                        Costo Día (D)
                      </td>
                      <td className="py-1.5 px-2.5 font-normal text-[11px] text-slate-500">
                        Fórmula D: {config.operators[0]?.includeDailyOvertime ? '8.5*B + C' : '8.5*B'}
                      </td>
                    </tr>

                    {/* Rows 5+: Operators */}
                    {evaluatedSheet.operatorRows.length === 0 ? (
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <td className="py-2 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-400">
                          5
                        </td>
                        <td colSpan={5} className="py-2 px-3 font-sans text-amber-600 dark:text-amber-400">
                          Sin operarios aún. Regresa a Configurador Rápido → Paso 2 para elegir quiénes trabajan.
                        </td>
                      </tr>
                    ) : (
                      evaluatedSheet.operatorRows.map((opRow) => (
                        <tr
                          key={opRow.operator.id}
                          className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50"
                        >
                          <td className="py-1.5 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-500">
                            {opRow.excelRow}
                          </td>
                          <td
                            onClick={() => setSelectedCoord(`A${opRow.excelRow}`)}
                            className={`py-1.5 px-2.5 font-sans font-medium text-slate-900 dark:text-slate-100 border-r border-slate-200 dark:border-slate-800 cursor-pointer ${
                              selectedCoord === `A${opRow.excelRow}` ? 'ring-2 ring-inset ring-sky-500' : ''
                            }`}
                          >
                            {opRow.operator.name}
                          </td>
                          <td
                            onClick={() => setSelectedCoord(`B${opRow.excelRow}`)}
                            className={`p-1 border-r border-slate-200 dark:border-slate-800 text-right ${
                              selectedCoord === `B${opRow.excelRow}` ? 'ring-2 ring-inset ring-sky-500' : ''
                            }`}
                          >
                            <input
                              type="number"
                              aria-label={`Costo por hora de ${opRow.operator.name}`}
                              step="0.01"
                              min={0}
                              value={opRow.operator.hourlyRate}
                              onChange={(e) =>
                                handleUpdateOperatorRate(
                                  opRow.operator.id,
                                  Number(e.target.value) || 0
                                )
                              }
                              className="w-full px-1.5 py-0.5 text-right bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 rounded text-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td
                            onClick={() => setSelectedCoord(`C${opRow.excelRow}`)}
                            className={`py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800 text-right bg-slate-50 dark:bg-slate-900/60 cursor-pointer ${
                              selectedCoord === `C${opRow.excelRow}` ? 'ring-2 ring-inset ring-sky-500' : ''
                            }`}
                          >
                            {opRow.overtimeHourRateC.toFixed(2)}
                          </td>
                          <td
                            onClick={() => setSelectedCoord(`D${opRow.excelRow}`)}
                            className={`py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-800 text-right font-bold text-sky-700 dark:text-sky-300 bg-sky-50/60 dark:bg-sky-950/30 cursor-pointer ${
                              selectedCoord === `D${opRow.excelRow}` ? 'ring-2 ring-inset ring-sky-500' : ''
                            }`}
                          >
                            {opRow.dailyCostD.toFixed(2)}
                          </td>
                          <td className="py-1.5 px-2.5 font-sans text-[11px] text-slate-500">
                            {opRow.formulaD}
                          </td>
                        </tr>
                      ))
                    )}

                    {/* 2 Mandatory Blank Separator Rows */}
                    {[evaluatedSheet.zone2HeaderRow - 2, evaluatedSheet.zone2HeaderRow - 1].map(
                      (blankRowNum) => (
                        <tr
                          key={blankRowNum}
                          className="border-b border-slate-200 dark:border-slate-800 h-6 bg-slate-50/40 dark:bg-slate-950"
                        >
                          <td className="bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-400">
                            {blankRowNum}
                          </td>
                          <td colSpan={5} className="px-2.5 font-sans text-[10px] text-slate-400">
                            (Fila vacía separadora entre Zona 1 y Zona 2)
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>

              {/* ZONA 2: MATRIZ DE COSTOS POR PRODUCTO (con columnas # y A inmovilizadas al desplazarse) */}
              <div className="border-t-2 border-slate-400 dark:border-slate-600 overflow-x-auto">
                <table className="w-full border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    {/* Excel Column Letters Row */}
                    <tr className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-300 dark:border-slate-700">
                      <th className="sticky left-0 z-20 w-10 min-w-10 max-w-10 py-1 px-1.5 bg-slate-200 dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 text-center font-normal">
                        #
                      </th>
                      <th className="sticky left-10 z-20 py-1 px-2 bg-slate-200 dark:bg-slate-800 shadow-[inset_-2px_0_0_0_rgb(148_163_184)] dark:shadow-[inset_-2px_0_0_0_rgb(71_85_105)] text-center min-w-52">
                        A
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-16">
                        B
                      </th>
                      {evaluatedSheet.costBlockColumns.map((col) => (
                        <th
                          key={col.colLetter}
                          className={`py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-24 ${
                            col.kind === 'free' ? 'opacity-50' : ''
                          }`}
                        >
                          {col.colLetter}
                        </th>
                      ))}
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-24 bg-sky-100 dark:bg-sky-950/60">
                        {evaluatedSheet.finalColumns.P.letter}
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-20 opacity-60">
                        {evaluatedSheet.finalColumns.Q.letter}
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-24">
                        {evaluatedSheet.finalColumns.R.letter}
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-24">
                        {evaluatedSheet.finalColumns.S.letter}
                      </th>
                      <th className="py-1 px-2 border-r border-slate-300 dark:border-slate-700 text-center min-w-24 bg-amber-100 dark:bg-amber-950/50">
                        {evaluatedSheet.finalColumns.T.letter}
                      </th>
                      <th className="py-1 px-3 text-center min-w-32 bg-emerald-100 dark:bg-emerald-950/60">
                        {evaluatedSheet.finalColumns.U.letter}
                      </th>
                    </tr>

                    {/* Zone 2 Header Row (e.g. Row 11) */}
                    <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-700 font-sans text-slate-800 dark:text-slate-100">
                      <th className="sticky left-0 z-20 w-10 min-w-10 max-w-10 py-2 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center font-mono text-slate-500">
                        {evaluatedSheet.zone2HeaderRow}
                      </th>
                      <th className="sticky left-10 z-20 min-w-52 py-2 px-2.5 bg-slate-100 dark:bg-slate-900 shadow-[inset_-2px_0_0_0_rgb(148_163_184)] dark:shadow-[inset_-2px_0_0_0_rgb(71_85_105)] text-left">
                        Producto
                      </th>
                      <th className="py-2 px-2 border-r border-slate-200 dark:border-slate-800 text-right">
                        Cant.
                      </th>
                      {evaluatedSheet.costBlockColumns.map((col) => (
                        <th
                          key={col.colLetter}
                          className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right ${
                            col.kind === 'free'
                              ? 'text-slate-400 font-normal italic'
                              : col.kind === 'process'
                              ? 'text-sky-700 dark:text-sky-300'
                              : col.kind === 'machine'
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : col.kind === 'material'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="leading-tight">{col.label}</div>
                          {col.subLabel && (
                            <div className="text-[10px] font-normal opacity-75 leading-tight">
                              {col.subLabel}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right text-sky-700 dark:text-sky-300">
                        {evaluatedSheet.finalColumns.P.label}
                      </th>
                      <th className="py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right text-slate-400 font-normal">
                        {evaluatedSheet.finalColumns.Q.label}
                      </th>
                      <th className="py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right">
                        {evaluatedSheet.finalColumns.R.label}
                      </th>
                      <th className="py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right">
                        {evaluatedSheet.finalColumns.S.label}
                      </th>
                      <th className="py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right text-amber-700 dark:text-amber-300">
                        {evaluatedSheet.finalColumns.T.label}
                      </th>
                      <th className="py-1.5 px-3 text-right text-emerald-700 dark:text-emerald-300">
                        {evaluatedSheet.finalColumns.U.label}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {evaluatedSheet.productRows.length === 0 ? (
                      <tr>
                        <td className="sticky left-0 z-20 w-10 min-w-10 max-w-10 py-4 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-400">
                          {evaluatedSheet.zone2HeaderRow + 1}
                        </td>
                        <td
                          colSpan={evaluatedSheet.costBlockColumns.length + 8}
                          className="py-6 px-4 text-center font-sans text-slate-500"
                        >
                          No hay productos agregados en la hoja. Usa &ldquo;1. Configurador Rápido → + Agregar Producto&rdquo; o carga el caso real ShopSmart.
                        </td>
                      </tr>
                    ) : (
                      evaluatedSheet.productRows.map((pr) => {
                        const r = pr.excelRow;
                        const pLet = evaluatedSheet.finalColumns.P.letter;
                        const qLet = evaluatedSheet.finalColumns.Q.letter;
                        const rLet = evaluatedSheet.finalColumns.R.letter;
                        const sLet = evaluatedSheet.finalColumns.S.letter;
                        const tLet = evaluatedSheet.finalColumns.T.letter;
                        const uLet = evaluatedSheet.finalColumns.U.letter;

                        return (
                          <tr
                            key={pr.product.id}
                            className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
                          >
                            <td className="sticky left-0 z-20 w-10 min-w-10 max-w-10 py-1.5 px-1.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 text-center text-slate-500">
                              {r}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`A${r}`)}
                              className={`sticky left-10 z-20 min-w-52 py-1.5 px-2.5 bg-white dark:bg-slate-950 shadow-[inset_-2px_0_0_0_rgb(148_163_184)] dark:shadow-[inset_-2px_0_0_0_rgb(71_85_105)] font-sans font-medium text-slate-900 dark:text-slate-100 cursor-pointer ${
                                selectedCoord === `A${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.product.name}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`B${r}`)}
                              className={`p-1 border-r border-slate-200 dark:border-slate-800 text-right ${
                                selectedCoord === `B${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              <input
                                type="number"
                                aria-label={`Cantidad de ${pr.product.name}`}
                                min={1}
                                value={pr.product.qty}
                                onChange={(e) =>
                                  updateProductField(pr.product.id, (prod) => ({
                                    ...prod,
                                    qty: Math.max(1, Number(e.target.value) || 1),
                                  }))
                                }
                                className="w-16 px-1.5 py-0.5 text-right bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 rounded"
                              />
                            </td>

                            {evaluatedSheet.costBlockColumns.map((col) => {
                              const coord = `${col.colLetter}${r}`;
                              const cellData = pr.costCells[col.colLetter];
                              const isSel = selectedCoord === coord;

                              if (col.kind === 'free') {
                                return (
                                  <td
                                    key={coord}
                                    onClick={() => setSelectedCoord(coord)}
                                    className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right text-slate-300 dark:text-slate-700 cursor-pointer ${
                                      isSel ? 'ring-2 ring-inset ring-sky-500' : ''
                                    }`}
                                  >
                                    —
                                  </td>
                                );
                              }

                              if (col.kind === 'material' && pr.product.materials.length === 0) {
                                return (
                                  <td
                                    key={coord}
                                    onClick={() => setSelectedCoord(coord)}
                                    className={`p-1 border-r border-slate-200 dark:border-slate-800 text-right ${
                                      isSel ? 'ring-2 ring-inset ring-sky-500' : ''
                                    }`}
                                  >
                                    <input
                                      type="number"
                                      aria-label={`Material de ${pr.product.name}`}
                                      min={0}
                                      step="1"
                                      value={pr.product.manualMaterialCostPen}
                                      onChange={(e) =>
                                        updateProductField(pr.product.id, (prod) => ({
                                          ...prod,
                                          manualMaterialCostPen: Math.max(
                                            0,
                                            Number(e.target.value) || 0
                                          ),
                                        }))
                                      }
                                      className="w-24 px-1.5 py-0.5 text-right bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 rounded"
                                    />
                                  </td>
                                );
                              }

                              return (
                                <td
                                  key={coord}
                                  onClick={() => setSelectedCoord(coord)}
                                  className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right cursor-pointer ${
                                    isSel
                                      ? 'ring-2 ring-inset ring-sky-500 bg-sky-50 dark:bg-sky-950/40'
                                      : 'bg-slate-50/70 dark:bg-slate-900/50'
                                  }`}
                                >
                                  {(cellData?.value ?? 0).toFixed(2)}
                                </td>
                              );
                            })}

                            {/* Final Calculations P..U */}
                            <td
                              onClick={() => setSelectedCoord(`${pLet}${r}`)}
                              className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right font-semibold text-sky-700 dark:text-sky-300 bg-sky-50/40 dark:bg-sky-950/20 cursor-pointer ${
                                selectedCoord === `${pLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.unitCostP.toFixed(2)}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`${qLet}${r}`)}
                              className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right text-slate-400 cursor-pointer ${
                                selectedCoord === `${qLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.auxQ.toFixed(2)}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`${rLet}${r}`)}
                              className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right cursor-pointer ${
                                selectedCoord === `${rLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.adjustedCostR.toFixed(2)}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`${sLet}${r}`)}
                              className={`p-1 border-r border-slate-200 dark:border-slate-800 text-right ${
                                selectedCoord === `${sLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              <input
                                type="number"
                                aria-label={`Adicional por pieza de ${pr.product.name}`}
                                min={0}
                                step="1"
                                value={pr.product.extraPerPieceS}
                                onChange={(e) =>
                                  updateProductField(pr.product.id, (prod) => ({
                                    ...prod,
                                    extraPerPieceS: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-20 px-1.5 py-0.5 text-right bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 rounded"
                              />
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`${tLet}${r}`)}
                              className={`py-1.5 px-2 border-r border-slate-200 dark:border-slate-800 text-right font-semibold text-amber-700 dark:text-amber-300 bg-amber-50/40 dark:bg-amber-950/20 cursor-pointer ${
                                selectedCoord === `${tLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.totalUnitCostT.toFixed(2)}
                            </td>
                            <td
                              onClick={() => setSelectedCoord(`${uLet}${r}`)}
                              className={`py-1.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30 cursor-pointer ${
                                selectedCoord === `${uLet}${r}` ? 'ring-2 ring-inset ring-sky-500' : ''
                              }`}
                            >
                              {pr.unitSalePriceU.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Rule #6 Verification & Totals Audit Bar */}
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5 font-medium">
                {evaluatedSheet.allFormulasValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                )}
                <span>
                  Verificación Regla 6:{' '}
                  {evaluatedSheet.allFormulasValid
                    ? 'Fórmulas enlazadas a Zona 1 (D) y fracciones de máquinas suman 1.0000'
                    : 'Agrega operarios y productos para validar el reparto'}
                </span>
              </div>

              {evaluatedSheet.machineValidations.map((mv) => (
                <span key={mv.machineId} className="font-mono text-[11px] text-slate-500">
                  {mv.machineName}: {mv.totalHours}h (Σ={mv.fractionSum.toFixed(4)})
                </span>
              ))}
            </div>

            <div className="flex items-center gap-4 font-mono tabular-nums font-bold">
              <span>
                Total Venta s/IGV:{' '}
                <span className="text-sky-600 dark:text-sky-400">
                  S/ {evaluatedSheet.totalLotSaleNoIgvPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </span>
              </span>
              <span>
                Con IGV 18%:{' '}
                <span className="text-emerald-600 dark:text-emerald-400">
                  S/ {evaluatedSheet.totalLotSaleWithIgvPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                </span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExcelProductionQuoterView;
