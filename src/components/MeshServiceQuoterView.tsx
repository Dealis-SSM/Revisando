import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  Check,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  Package,
  RotateCcw,
  Send,
  Truck,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { EstrumetalCliente, EstrumetalParametros } from '../utils/gristDataLoader';
import { UnifiedPlantRates } from '../utils/economicCostingEngine';
import { QuotationLineItem } from '../utils/quotationSkillEngine';
import {
  MeshBendingMachineId,
  MeshDispatchGrouping,
  MeshLaborRateMode,
  MeshPresetId,
  MeshProcessToggles,
  MeshServiceOrderConfig,
  buildMeshServiceCsv,
  calculateMeshServiceEconomics,
  createPresetOrderConfig,
  formatHourClock,
} from '../utils/meshServiceCostingEngine';
import { exportMeshServiceQuotationPdf } from '../utils/meshServicePdfExport';

interface MeshServiceQuoterViewProps {
  parametros: EstrumetalParametros;
  unifiedRates: UnifiedPlantRates;
  clientes: EstrumetalCliente[];
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

type ParameterSectionTab = 'cronometraje' | 'maquinas_2011' | 'logistica_estadia' | 'procesos_opcionales';

const STORAGE_KEY = 'forjaerp_mesh_service_order_v3';
const DAY_OPTIONS = [
  { value: 0, label: 'Lunes' },
  { value: 1, label: 'Martes' },
  { value: 2, label: 'Miércoles' },
  { value: 3, label: 'Jueves' },
  { value: 4, label: 'Viernes' },
  { value: 5, label: 'Sábado' },
];

const fmtPen = (n: number): string =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS_META: Record<
  'perdida_caja' | 'perdida_economica' | 'margen_bajo' | 'saludable',
  { label: string; textClass: string }
> = {
  perdida_caja: {
    label: 'Pérdida en Caja',
    textClass: 'text-rose-600 dark:text-rose-400 font-semibold',
  },
  perdida_economica: {
    label: 'Bajo Costo Económico',
    textClass: 'text-rose-600 dark:text-rose-400 font-semibold',
  },
  margen_bajo: {
    label: 'Debajo del Margen Objetivo',
    textClass: 'text-amber-600 dark:text-amber-400 font-semibold',
  },
  saludable: {
    label: 'Cumple Margen Objetivo',
    textClass: 'text-emerald-600 dark:text-emerald-400 font-semibold',
  },
};

export default function MeshServiceQuoterView({
  parametros,
  unifiedRates,
  clientes,
  onSendToDirectQuoter,
}: MeshServiceQuoterViewProps) {
  const [config, setConfig] = useState<MeshServiceOrderConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<MeshServiceOrderConfig>;
        const base = createPresetOrderConfig(parsed.presetId || 'pedido_actual_484');
        return {
          ...base,
          ...parsed,
          schedule: { ...base.schedule, ...(parsed.schedule || {}) },
          floorTimingSample: { ...base.floorTimingSample, ...(parsed.floorTimingSample || {}) },
          toggles: { ...base.toggles, ...(parsed.toggles || {}) },
          bigWelder: { ...base.bigWelder, ...(parsed.bigWelder || {}) },
          smallWelder: { ...base.smallWelder, ...(parsed.smallWelder || {}) },
        };
      }
    } catch {
      // Ignore corrupt localStorage and use clean default preset
    }
    return createPresetOrderConfig('pedido_actual_484');
  });

  const [paramTab, setParamTab] = useState<ParameterSectionTab>('cronometraje');
  const [includeInternalPdfSheet, setIncludeInternalPdfSheet] = useState<boolean>(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Non-fatal storage error
    }
  }, [config]);

  const result = useMemo(
    () => calculateMeshServiceEconomics(config, parametros, unifiedRates),
    [config, parametros, unifiedRates]
  );

  const showToast = (msg: string) => {
    setActionFeedback(msg);
    window.setTimeout(() => {
      setActionFeedback((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const applyPreset = (presetId: MeshPresetId) => {
    setConfig(createPresetOrderConfig(presetId));
    showToast(
      presetId === 'pedido_actual_484'
        ? 'Cargado Pedido Actual: 484 pisos + 484 techos (solo tejido y logística).'
        : 'Cargado Servicio Completo: incluye enderezadora Jorge, recorte, pulido flap y doblez.'
    );
  };

  const toggleProcess = (key: keyof MeshProcessToggles) => {
    setConfig((prev) => ({
      ...prev,
      toggles: {
        ...prev.toggles,
        [key]: !prev.toggles[key],
      },
    }));
  };

  const handleSelectSunatClient = (clientId: string) => {
    if (clientId === 'custom') {
      setConfig((prev) => ({ ...prev, clientId: 'custom' }));
      return;
    }
    const found = clientes.find((c) => String(c.id) === clientId);
    if (!found) return;
    setConfig((prev) => ({
      ...prev,
      clientId: String(found.id),
      clientName: found.Razon_social,
      clientRuc: found.RUC || '',
    }));
  };

  const handleExportPdf = () => {
    exportMeshServiceQuotationPdf(config, result, includeInternalPdfSheet);
    showToast(
      includeInternalPdfSheet
        ? 'PDF descargado (Hoja Comercial + Sustento Interno de Costos).'
        : 'PDF comercial descargado para el cliente.'
    );
  };

  const handleExportCsv = () => {
    const csv = buildMeshServiceCsv(config, result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Costeo_Servicio_Mallas_${config.pisosQty}p_${config.techosQty}t.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Desglose de costos exportado en formato CSV.');
  };

  const handleSendToEmitter = () => {
    const items: QuotationLineItem[] = [];
    if (result.pisos.qty > 0 && config.toggles.tejidoPisos) {
      items.push({
        id: `malla-piso-${Date.now()}`,
        cantidad: result.pisos.qty,
        precio: Number(result.pisos.suggestedPriceAtMarginPen.toFixed(2)),
        nombre: `Servicio de Fabricación de Malla de Piso (${result.pisos.dimensionsLabel})`,
        detalle: [
          config.toggles.enderezadoraJorge
            ? 'Incluye enderezado y corte de alambre en rollo + electrosoldado en tejedora.'
            : 'Cliente entrega varillas ya enderezadas y cortadas a medida. Servicio de electrosoldado en tejedora.',
          !config.toggles.recorteCizalla && !config.toggles.pulidoFlap
            ? 'Sin recorte de remanente ni pulido lateral (a cargo del cliente).'
            : 'Incluye acabado lateral según alcance acordado.',
          config.toggles.doblezPlegadora
            ? `Incluye doblez en ${result.bendingSummary.machineName} (${config.bendingBendsPerPiso} bajadas/piso).`
            : 'Entrega plana (sin doblez en plegadora).',
          config.toggles.almacenajeEstadia
            ? `Estadía libre hasta ${config.freeStorageDaysClause} días tras aviso de lote listo; luego S/ ${config.overstayFeePerPalletDayPen.toFixed(2)}/pallet·día.`
            : 'Recojo inmediato en planta Villa El Salvador.',
        ],
        familia: 'Mallas y Jaulas',
      });
    }

    if (result.techos.qty > 0 && config.toggles.tejidoTechos) {
      items.push({
        id: `malla-techo-${Date.now() + 1}`,
        cantidad: result.techos.qty,
        precio: Number(result.techos.suggestedPriceAtMarginPen.toFixed(2)),
        nombre: `Servicio de Fabricación de Malla de Techo (${result.techos.dimensionsLabel})`,
        detalle: [
          config.toggles.enderezadoraJorge
            ? 'Incluye enderezado y corte de alambre en rollo + electrosoldado en tejedora.'
            : 'Cliente entrega varillas ya enderezadas y cortadas a medida. Servicio de electrosoldado en tejedora.',
          !config.toggles.recorteCizalla && !config.toggles.pulidoFlap
            ? 'Sin recorte de remanente ni pulido lateral (a cargo del cliente).'
            : 'Incluye acabado lateral según alcance acordado.',
          config.toggles.doblezPlegadora
            ? `Incluye doblez en ${result.bendingSummary.machineName} (${config.bendingBendsPerTecho} bajadas/techo).`
            : 'Entrega plana (sin doblez en plegadora).',
          config.toggles.precintosEmpaque
            ? `Empaquetado en atados de ${config.unitsPerBundle} u con precintos y estiba a camión.`
            : 'Entrega apilada sobre pallet en zona de despacho.',
        ],
        familia: 'Mallas y Jaulas',
      });
    }

    if (items.length === 0) {
      showToast('Activa al menos Pisos o Techos con cantidad mayor a cero antes de enviar.');
      return;
    }

    onSendToDirectQuoter({
      clientName: config.clientName || 'CLIENTE TERCERO AVÍCOLA',
      clientRuc: config.clientRuc,
      concepto: config.orderTitle,
      items,
    });
  };

  const processSwitchDefs: Array<{
    key: keyof MeshProcessToggles;
    step: string;
    shortLabel: string;
    who: string;
  }> = [
    { key: 'descarga', step: '01', shortLabel: 'Descarga', who: '3 pers. · 10m' },
    { key: 'almacenajeEstadia', step: '02', shortLabel: 'Estadía VES', who: `${result.storageAreaEffectiveM2.toFixed(0)} m² · ${config.storageDaysTotal}d` },
    { key: 'enderezadoraJorge', step: '03', shortLabel: 'Enderezadora', who: 'Jorge · 100kg/3.5h' },
    { key: 'tejidoPisos', step: '04', shortLabel: 'Tejido Pisos', who: `${config.weaverOperatorName} · Máq. Grande` },
    { key: 'tejidoTechos', step: '05', shortLabel: 'Tejido Techos', who: `${config.weaverOperatorName} · Máq. Chica` },
    { key: 'recorteCizalla', step: '06A', shortLabel: 'Recorte Cizalla', who: 'Ismael & Gilberto' },
    { key: 'pulidoFlap', step: '06B', shortLabel: 'Pulido Flap', who: 'Ismael & Gilberto' },
    { key: 'doblezPlegadora', step: '06C', shortLabel: 'Doblez', who: `Rubén · ${config.bendingBendsPerPiso}/${config.bendingBendsPerTecho} baj.` },
    { key: 'precintosEmpaque', step: '07', shortLabel: 'Precintos', who: `${config.zipTiesPerBundle}/10 u` },
    { key: 'trasladoYCarga', step: '08', shortLabel: 'Carga 25 m', who: '3p ≤250 · 4p >250' },
  ];

  const activeMarginPctInt = Math.round(config.targetMarginPct * 100);

  return (
    <div className="space-y-4">
      {/* =====================================================================
          ENCABEZADO DE SERVICIO, PRESETS Y ACCIONES DE SALIDA
         ===================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
              <span>Maquila de Mallas Avícolas (Ponedoras y Levante)</span>
              <span aria-hidden="true">·</span>
              <span>Turno L–V {result.weekdayNetHours}h + Sáb {result.saturdayNetHours}h ({result.weeklyHours}h/sem)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Planta VES S/ {unifiedRates.facility.tarifaM2Pen.toFixed(0)}/m² · Luz S/ {(parametros.Tarifa_energia_kwh || 0.65).toFixed(2)}/kWh
              </span>
            </div>
            <h2 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100">
              Cotizador de Servicio de Mallas: Pisos y Techos
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => applyPreset('pedido_actual_484')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.presetId === 'pedido_actual_484'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Pedido Actual (484 + 484 · Solo Tejido)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('servicio_completo_maquila')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.presetId === 'servicio_completo_maquila'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Servicio Completo (Enderezado + Pulido + Doblez)
              </button>
            </div>

            <button
              type="button"
              onClick={() => applyPreset(config.presetId)}
              title="Restaurar valores por defecto de este preset"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSendToEmitter}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enviar al Emisor PDF</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeInternalPdfSheet}
                onChange={(e) => setIncludeInternalPdfSheet(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 text-sky-600 focus:ring-sky-500"
              />
              <span>Incluir Hoja 2 interna de costos y cronometraje al exportar PDF</span>
            </label>
          </div>
          {actionFeedback && (
            <div className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{actionFeedback}</span>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          4 INDICADORES CLAVE (KPI STRIP DE ELEVACIÓN ÚNICA)
         ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Venta Sugerida ({activeMarginPctInt}% margen · sin IGV)
          </div>
          <div className="mt-1 text-xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {fmtPen(result.totals.totalRevenueSuggestedPen)}
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            c/IGV: {fmtPen(result.totals.totalWithIgvSuggestedPen)} · Detrac. 10% (Cód.025): S/ {result.totals.detraccion10Pen.toLocaleString('es-PE')}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Costo Económico Completo vs. Piso de Caja
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-bold text-sky-600 dark:text-sky-400">
              {fmtPen(result.totals.totalEconPen)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              / Caja {fmtPen(result.totals.totalCajaPen)}
            </span>
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Alquiler VES + Reserva 2011: +{fmtPen(result.totals.totalEconPen - result.totals.totalCajaPen)}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Brecha vs. Tarifa Actual ({fmtPen(result.totals.totalRevenueCurrentTariffPen)})
          </div>
          <div
            className={`mt-1 text-xl font-mono font-bold tabular-nums ${
              result.totals.revenueDeltaPen > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {result.totals.revenueDeltaPen >= 0 ? '+' : ''}
            {fmtPen(result.totals.revenueDeltaPen)}{' '}
            <span className="text-sm">
              ({result.totals.revenueDeltaPct >= 0 ? '+' : ''}
              {result.totals.revenueDeltaPct.toFixed(1)}%)
            </span>
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Margen econ. tarifa actual: {result.totals.marginEconAtCurrentPct.toFixed(1)}% ({fmtPen(result.totals.profitEconAtCurrentPen)})
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Carga Real de Planta ({result.totals.totalUnits} mallas)
          </div>
          <div className="mt-1 text-xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {result.totals.totalWeavingHours.toFixed(1)} h tejido
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {result.totals.totalWeavingShiftDays.toFixed(1)} jornadas ({config.weaverOperatorName}) · {result.totals.totalLaborHh.toFixed(1)} HH tot.
          </div>
        </div>
      </div>

      {/* =====================================================================
          CADENA DE 8 PROCESOS CON SWITCHES INTERACTIVOS
         ===================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
              Flujo de Procesos del Servicio (Activar / Desactivar según alcance del cliente)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Haz clic en cada etapa para incluirla o excluirla de la cotización. En el pedido actual, el cliente trae varillas ya enderezadas y hace su propio recorte y pulido.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {Object.values(config.toggles).filter(Boolean).length} de {processSwitchDefs.length} etapas activas
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {processSwitchDefs.map((sw) => {
            const isOn = config.toggles[sw.key];
            return (
              <button
                key={sw.key}
                type="button"
                onClick={() => toggleProcess(sw.key)}
                className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  isOn
                    ? 'bg-sky-50/90 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 text-slate-900 dark:text-slate-100'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                  <span className={isOn ? 'text-sky-700 dark:text-sky-400 font-semibold' : ''}>
                    {sw.step}
                  </span>
                  <span
                    className={
                      isOn
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400 dark:text-slate-600'
                    }
                  >
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold truncate">{sw.shortLabel}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {sw.who}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          BLOQUE CENTRAL (2 COLUMNAS): DATOS DEL PEDIDO + COMPARADOR DE SUBIDA
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Columna Izquierda (5 cols): Datos del Pedido y Cantidades */}
        <div className="xl:col-span-5 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Datos del Pedido y Volúmenes</span>
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {result.pisos.deliveredQty} entreg. · {result.pisos.pendingQty + result.techos.pendingQty} saldo
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Cliente SUNAT o Personalizado
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={config.clientId}
                  onChange={(e) => handleSelectSunatClient(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                >
                  <option value="custom">Escribir cliente manualmente...</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.Razon_social}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={config.clientName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, clientName: e.target.value }))
                  }
                  placeholder="Razón social del cliente"
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Línea de Jaula
              </label>
              <select
                value={config.cageType}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    cageType: e.target.value as MeshServiceOrderConfig['cageType'],
                  }))
                }
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              >
                <option value="ponedoras">Gallinas Ponedoras</option>
                <option value="levante">Levante (aclimatación)</option>
                <option value="mixto">Mixto (Ponedoras y Levante)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Operario Tejedoras + Supervisión Jorge
              </label>
              <div className="flex gap-1.5">
                <select
                  value={config.weaverOperatorName}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      weaverOperatorName: e.target.value as 'Geiser' | 'Gustavo',
                    }))
                  }
                  className="flex-1 px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                >
                  <option value="Geiser">Geiser (S/ {result.workerRates.geiserDirect.toFixed(2)}/h dir.)</option>
                  <option value="Gustavo">Gustavo (S/ {result.workerRates.gustavoDirect.toFixed(2)}/h dir.)</option>
                </select>
                <div className="w-20 relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={config.jorgeSupervisionPct}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        jorgeSupervisionPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      }))
                    }
                    title="% de dedicación de supervisión de Jorge Torres sobre horas de tejido"
                    className="w-full px-2 py-1.5 pr-6 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                  <span className="absolute right-2 top-1.5 text-[11px] text-slate-400">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabla editable Pisos y Techos */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 px-2.5 text-left font-semibold">Modelo</th>
                  <th className="py-2 px-2 text-right font-semibold">Pedido</th>
                  <th className="py-2 px-2 text-right font-semibold">Entreg.</th>
                  <th className="py-2 px-2 text-right font-semibold">Ancho (m)</th>
                  <th className="py-2 px-2 text-right font-semibold">Largo (m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                <tr>
                  <td className="py-2 px-2.5 font-sans font-medium text-slate-900 dark:text-slate-100">
                    Malla Piso
                    <div className="text-[11px] font-mono text-slate-500">
                      {result.pisos.weavingHoursTotal.toFixed(1)} h · {result.pisos.unitsPerDay.toFixed(0)}/día
                    </div>
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      min={0}
                      value={config.pisosQty}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pisosQty: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      min={0}
                      max={config.pisosQty}
                      value={config.pisosAlreadyDelivered}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pisosAlreadyDelivered: Math.max(
                            0,
                            Math.min(prev.pisosQty, Math.round(Number(e.target.value) || 0))
                          ),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      step={0.01}
                      min={0.2}
                      value={config.pisoWidthM}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pisoWidthM: Math.max(0.2, Number(e.target.value) || 1.2),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      step={0.05}
                      min={0.5}
                      value={config.pisoLengthM}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pisoLengthM: Math.max(0.5, Number(e.target.value) || 2.4),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                </tr>

                <tr>
                  <td className="py-2 px-2.5 font-sans font-medium text-slate-900 dark:text-slate-100">
                    Malla Techo
                    <div className="text-[11px] font-mono text-slate-500">
                      {result.techos.weavingHoursTotal.toFixed(1)} h · {config.roofUnitsPerDay}/día
                    </div>
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      min={0}
                      value={config.techosQty}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          techosQty: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      min={0}
                      max={config.techosQty}
                      value={config.techosAlreadyDelivered}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          techosAlreadyDelivered: Math.max(
                            0,
                            Math.min(prev.techosQty, Math.round(Number(e.target.value) || 0))
                          ),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      step={0.01}
                      min={0.2}
                      value={config.techoWidthM}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          techoWidthM: Math.max(0.2, Number(e.target.value) || 0.84),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-1.5 px-1.5 text-right">
                    <input
                      type="number"
                      step={0.05}
                      min={0.5}
                      value={config.techoLengthM}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          techoLengthM: Math.max(0.5, Number(e.target.value) || 2.4),
                        }))
                      }
                      className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Modo de imputación mano de obra */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Tarifa Mano de Obra:</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'operario_real_mas_overhead', label: 'Operario Real + Overhead' },
                  { id: 'tarifa_planta_unificada', label: 'Tarifa Plana Planta' },
                ] as Array<{ id: MeshLaborRateMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, laborRateMode: m.id }))}
                  className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    config.laborRateMode === m.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800/80">
            {config.weaverOperatorName}: Caja S/ {result.workerRates.weaverCaja.toFixed(2)}/h · Econ. S/{' '}
            {result.workerRates.weaverEcon.toFixed(2)}/h · Jorge: Caja S/ {result.workerRates.jorgeCaja.toFixed(2)}/h · Econ. S/{' '}
            {result.workerRates.jorgeEcon.toFixed(2)}/h
          </div>
        </div>

        {/* Columna Derecha (7 cols): Decisión Comercial, Margen 35%-50% y Comparador vs Tarifa Actual */}
        <div className="xl:col-span-7 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Decisión Comercial: Margen Objetivo (35%–50%) vs. Tarifa Actual</span>
            </h3>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, pricingBasis: 'economico' }))}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  config.pricingBasis === 'economico'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sobre Costo Económico
              </button>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, pricingBasis: 'caja' }))}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  config.pricingBasis === 'caja'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sobre Piso de Caja
              </button>
            </div>
          </div>

          {/* Controles de Margen 35%-50% + Prima de Calidad */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs">
            <div className="md:col-span-8 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Margen Objetivo sobre Venta: <strong className="font-mono text-sky-600 dark:text-sky-400">{activeMarginPctInt}%</strong>
                </span>
                <div className="flex items-center gap-1">
                  {[35, 40, 45, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, targetMarginPct: pct / 100 }))}
                      className={`px-2 py-0.5 rounded font-mono text-[11px] border transition-colors cursor-pointer ${
                        activeMarginPctInt === pct
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={1}
                value={activeMarginPctInt}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    targetMarginPct: Number(e.target.value) / 100,
                  }))
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Prima Calidad / Posicionamiento (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={1}
                  value={config.qualityPositioningPremiumPct}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      qualityPositioningPremiumPct: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 pr-7 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 tabular-nums"
                />
                <span className="absolute right-2.5 top-1.5 text-slate-400">%</span>
              </div>
            </div>
          </div>

          {/* Tabla Comparadora Unitaria: Caja vs Económico vs Tarifa Actual Editable vs Sugerido */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 px-2.5 text-left font-semibold">Modelo</th>
                  <th className="py-2 px-2 text-right font-semibold">Caja / u</th>
                  <th className="py-2 px-2 text-right font-semibold">Econ. / u</th>
                  <th className="py-2 px-2 text-right font-semibold">Tarifa Actual (Edit.)</th>
                  <th className="py-2 px-2 text-right font-semibold">Mg. Actual</th>
                  <th className="py-2 px-2 text-right font-semibold text-sky-700 dark:text-sky-400">
                    Sugerido {activeMarginPctInt}%
                  </th>
                  <th className="py-2 px-2.5 text-right font-semibold">Subida Req.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {[result.pisos, result.techos].map((m) => {
                  const isPiso = m.modelKey === 'pisos';
                  const st = STATUS_META[m.statusVsCurrent];
                  return (
                    <tr key={m.modelKey} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-2.5 font-sans">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {isPiso ? 'Malla Piso' : 'Malla Techo'} ({m.qty} u)
                        </div>
                        <div className={`text-[11px] ${st.textClass}`}>{st.label}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                        {fmtPen(m.unitCajaPen)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {fmtPen(m.unitEconPen)}
                      </td>
                      <td className="py-2 px-2 text-right">
                        <input
                          type="number"
                          step={0.1}
                          min={0}
                          value={isPiso ? config.currentTariffPisoPen : config.currentTariffTechoPen}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setConfig((prev) =>
                              isPiso
                                ? { ...prev, currentTariffPisoPen: val }
                                : { ...prev, currentTariffTechoPen: val }
                            );
                          }}
                          className="w-20 px-2 py-1 text-right bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded font-semibold text-slate-900 dark:text-amber-100"
                        />
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right ${
                          m.actualMarginEconAtCurrentPct < 15
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : m.actualMarginEconAtCurrentPct < activeMarginPctInt - 1
                              ? 'text-amber-600 dark:text-amber-400 font-semibold'
                              : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        }`}
                      >
                        {m.actualMarginEconAtCurrentPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-sky-700 dark:text-sky-400">
                        {fmtPen(m.suggestedPriceAtMarginPen)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-semibold ${
                          m.gapVsCurrentPen > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {m.gapVsCurrentPen >= 0 ? '+' : ''}
                        {fmtPen(m.gapVsCurrentPen)}
                        <div className="text-[11px] font-normal">
                          ({m.increasePctNeeded >= 0 ? '+' : ''}
                          {m.increasePctNeeded.toFixed(1)}%)
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Escala rápida de precios económicos al 35% / 40% / 45% / 50% */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs font-mono tabular-nums">
            {(
              [
                { pct: 35, p: result.pisos.suggestedPriceEcon35Pen, t: result.techos.suggestedPriceEcon35Pen },
                { pct: 40, p: result.pisos.suggestedPriceEcon40Pen, t: result.techos.suggestedPriceEcon40Pen },
                { pct: 45, p: result.pisos.suggestedPriceEcon45Pen, t: result.techos.suggestedPriceEcon45Pen },
                { pct: 50, p: result.pisos.suggestedPriceEcon50Pen, t: result.techos.suggestedPriceEcon50Pen },
              ] as const
            ).map((band) => {
              const totalBand = band.p * result.pisos.qty + band.t * result.techos.qty;
              const isSelected = activeMarginPctInt === band.pct && config.pricingBasis === 'economico';
              return (
                <button
                  key={band.pct}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      pricingBasis: 'economico',
                      targetMarginPct: band.pct / 100,
                    }))
                  }
                  className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 dark:border-sky-600'
                      : 'bg-slate-50/70 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-sans font-semibold text-slate-600 dark:text-slate-300">
                    Escenario {band.pct}% Margen
                  </div>
                  <div className="mt-0.5 text-slate-900 dark:text-slate-100">
                    Piso {fmtPen(band.p)} · Techo {fmtPen(band.t)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Lote: {fmtPen(totalBand)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =====================================================================
          PANEL DE PARÁMETROS TÉCNICOS DE PLANTA (4 PESTAÑAS INTERNAS LIMPIAS)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'cronometraje', label: 'Cronometraje Real & Turno', icon: Clock },
                { id: 'maquinas_2011', label: 'Tejedoras Hechizas 2011 & Cobre', icon: Flame },
                { id: 'logistica_estadia', label: 'Estadía VES, Descarga & Carga 25 m', icon: Truck },
                { id: 'procesos_opcionales', label: 'Enderezadora, Pulido, Doblez & Precintos', icon: Wrench },
              ] as Array<{ id: ParameterSectionTab; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setParamTab(tab.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    paramTab === tab.id
                      ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Ajustes en tiempo real · Se guardan automáticamente
          </span>
        </div>

        <div className="p-4">
          {/* TAB 1: CRONOMETRAJE REAL Y TURNO */}
          {paramTab === 'cronometraje' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-7 space-y-3">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Muestra Real Medida de Pisos (Geiser: Jueves 10:30 am → Lunes 3:30 pm sin horas extra)
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Pisos medidos</label>
                    <input
                      type="number"
                      min={1}
                      value={config.floorTimingSample.unitsProduced}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          floorTimingSample: {
                            ...prev.floorTimingSample,
                            unitsProduced: Math.max(1, Number(e.target.value) || 250),
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Día inicio</label>
                    <select
                      value={config.floorTimingSample.startDayIndex}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          floorTimingSample: {
                            ...prev.floorTimingSample,
                            startDayIndex: Number(e.target.value),
                            manualOverrideHours: null,
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      {DAY_OPTIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Hora inicio (dec.)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={6}
                      max={20}
                      value={config.floorTimingSample.startHour}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          floorTimingSample: {
                            ...prev.floorTimingSample,
                            startHour: Number(e.target.value) || 10.5,
                            manualOverrideHours: null,
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 text-right">
                      {formatHourClock(config.floorTimingSample.startHour)}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Día fin</label>
                    <select
                      value={config.floorTimingSample.endDayIndex}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          floorTimingSample: {
                            ...prev.floorTimingSample,
                            endDayIndex: Number(e.target.value),
                            manualOverrideHours: null,
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      {DAY_OPTIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Hora fin (dec.)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={6}
                      max={20}
                      value={config.floorTimingSample.endHour}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          floorTimingSample: {
                            ...prev.floorTimingSample,
                            endHour: Number(e.target.value) || 15.5,
                            manualOverrideHours: null,
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 text-right">
                      {formatHourClock(config.floorTimingSample.endHour)}
                    </div>
                  </div>
                </div>

                {/* Desglose día por día */}
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                  <table className="w-full text-xs font-mono tabular-nums">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <th className="py-1.5 px-2.5 text-left font-sans">Jornada</th>
                        <th className="py-1.5 px-2 text-right">Tramo</th>
                        <th className="py-1.5 px-2 text-right">Almuerzo</th>
                        <th className="py-1.5 px-2.5 text-right">Horas Netas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {result.floorTiming.segments.map((seg, idx) => (
                        <tr key={`${seg.dayName}-${idx}`}>
                          <td className="py-1.5 px-2.5 font-sans text-slate-800 dark:text-slate-200">
                            {seg.dayName}
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-500 dark:text-slate-400">
                            {seg.startLabel} – {seg.endLabel}
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-500 dark:text-slate-400">
                            {seg.lunchDeductedHours > 0 ? `-${seg.lunchDeductedHours.toFixed(1)} h` : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                            {seg.netHours.toFixed(2)} h
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-sky-50/60 dark:bg-sky-950/30 font-semibold">
                        <td colSpan={3} className="py-1.5 px-2.5 font-sans text-sky-800 dark:text-sky-300">
                          Total Real Medido ({config.floorTimingSample.unitsProduced} pisos →{' '}
                          {result.floorTiming.unitsPerHour.toFixed(2)} pisos/h · {result.floorTiming.minutesPerUnit.toFixed(2)} min/piso)
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-sky-700 dark:text-sky-300">
                          {result.floorTiming.totalHoursMeasured.toFixed(2)} h
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Rendimiento de Techos (Tejedora Pequeña) y Horario Base
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Techos por jornada ({result.weekdayNetHours}h)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={config.roofUnitsPerDay}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          roofUnitsPerDay: Math.max(10, Number(e.target.value) || 130),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      = {result.roofUnitsPerHour.toFixed(2)} techos/h ({result.roofMinutesPerUnit.toFixed(2)} min/u)
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Setup Jorge por modelo (h)
                    </label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.jorgeSetupHoursPerModel}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          jorgeSetupHoursPerModel: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      Turno confirmado de planta
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.schedule.worksSaturday}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            schedule: { ...prev.schedule, worksSaturday: e.target.checked },
                          }))
                        }
                        className="rounded border-slate-300 dark:border-slate-700 text-sky-600"
                      />
                      <span>Trabaja Sábados ({result.saturdayNetHours}h)</span>
                    </label>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums space-y-0.5">
                    <div>
                      Lun–Vie: {formatHourClock(config.schedule.weekdayStartHour)} –{' '}
                      {formatHourClock(config.schedule.weekdayEndHour)} (almuerzo{' '}
                      {config.schedule.weekdayLunchHours}h = {result.weekdayNetHours}h netas)
                    </div>
                    <div>
                      Proyección pedido: {config.pisosQty} pisos = {result.pisos.weavingHoursTotal.toFixed(2)} h (
                      {result.pisos.weavingShiftDays.toFixed(2)} d) · {config.techosQty} techos ={' '}
                      {result.techos.weavingHoursTotal.toFixed(2)} h ({result.techos.weavingShiftDays.toFixed(2)} d)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TEJEDORAS HECHIZAS 2011 & BARRAS DE COBRE */}
          {paramTab === 'maquinas_2011' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {(
                [
                  {
                    key: 'bigWelder' as const,
                    spec: config.bigWelder,
                    rates: result.bigWelderRates,
                    subtitle: 'Pisos 1.20 × 2.40 m · Hechiza desde 2011',
                  },
                  {
                    key: 'smallWelder' as const,
                    spec: config.smallWelder,
                    rates: result.smallWelderRates,
                    subtitle: 'Techos 0.84 × 2.40 m · Hechiza desde 2011',
                  },
                ]
              ).map(({ key, spec, rates, subtitle }) => (
                <div
                  key={key}
                  className="p-3.5 bg-slate-50/70 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{spec.name}</div>
                      <div className="text-[11px] text-slate-500">{subtitle}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        Caja: {fmtPen(rates.cajaRatePerHour)}/h
                      </div>
                      <div className="text-sky-700 dark:text-sky-400 font-semibold">
                        Econ.: {fmtPen(rates.econRatePerHour)}/h
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Potencia Nom. (kW)</label>
                      <input
                        type="number"
                        step={0.5}
                        min={1}
                        value={spec.nominalKw}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], nominalKw: Math.max(1, Number(e.target.value) || 1) },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Factor Inef. Hechiza</label>
                      <input
                        type="number"
                        step={0.05}
                        min={1}
                        max={2.5}
                        value={spec.lowEfficiencyFactor}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              lowEfficiencyFactor: Math.max(1, Number(e.target.value) || 1),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Ciclo Encendido (%)</label>
                      <input
                        type="number"
                        step={5}
                        min={10}
                        max={100}
                        value={Math.round(spec.dutyCyclePct * 100)}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              dutyCyclePct: Math.max(0.1, Math.min(1, (Number(e.target.value) || 50) / 100)),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Juego Barras Cobre (S/)</label>
                      <input
                        type="number"
                        step={50}
                        min={0}
                        value={spec.copperSetCostPen}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              copperSetCostPen: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Vida Cobre (h)</label>
                      <input
                        type="number"
                        step={100}
                        min={200}
                        value={spec.copperLifeHours}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              copperLifeHours: Math.max(100, Number(e.target.value) || 3000),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Mant. 2011 (S/ / h)</label>
                      <input
                        type="number"
                        step={0.25}
                        min={0}
                        value={spec.maintenancePenPerHour}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              maintenancePenPerHour: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        Valor Reposición Moderna (S/ · Solo Económico)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={spec.replacementValuePen}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              replacementValuePen: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Pallet (S/ / malla)</label>
                      <input
                        type="number"
                        step={0.01}
                        min={0}
                        value={spec.palletWearPenPerUnit}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              palletWearPenPerUnit: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums pt-2 border-t border-slate-200 dark:border-slate-800 space-y-0.5">
                    <div>
                      Energía efectiva: {rates.effectiveKw.toFixed(2)} kW → {fmtPen(rates.energyPenPerHour)}/h · Mant.:{' '}
                      {fmtPen(rates.maintenancePenPerHour)}/h · Reserva mod.: {fmtPen(rates.replacementReservePenPerHour)}/h
                    </div>
                    <div>
                      Barras cobre ({spec.copperBarLengthCm}×{spec.copperBarWidthCm}×{spec.copperBarHeightCm} cm ={' '}
                      {rates.copperBarVolumeCm3} cm³ ≈ {rates.copperBarWeightKg} kg/barra × {spec.copperBarsPerSet} u):{' '}
                      {fmtPen(rates.copperPenPerHour)}/h
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: ESTADÍA VES, DESCARGA Y CARGA AL CAMIÓN */}
          {paramTab === 'logistica_estadia' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {/* Descarga */}
              <div className="space-y-2.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  1. Descarga del Material del Cliente
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
                      Viajes mat. Pisos (2 = 250 u)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.unloadTripsPisos}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          unloadTripsPisos: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
                      Viajes mat. Techos
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.unloadTripsTechos}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          unloadTripsTechos: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Minutos / viaje</label>
                    <input
                      type="number"
                      min={1}
                      value={config.unloadMinutesPerTrip}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          unloadMinutesPerTrip: Math.max(1, Number(e.target.value) || 10),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Personas · Tarifa fija (S/)</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min={1}
                        value={config.unloadWorkersCount}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            unloadWorkersCount: Math.max(1, Math.round(Number(e.target.value) || 3)),
                          }))
                        }
                        title="Personas por descarga"
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                      <input
                        type="number"
                        min={0}
                        step={5}
                        value={config.unloadFixedFeePerTripPen}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            unloadFixedFeePerTripPen: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        title="Tarifa fija adicional por viaje (S/)"
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  Base medida: 2 llegadas cubrieron 250 pisos → {config.unloadTripsPisos} viajes pisos +{' '}
                  {config.unloadTripsTechos} viajes techos ({((config.unloadTripsPisos + config.unloadTripsTechos) * config.unloadMinutesPerTrip * config.unloadWorkersCount / 60).toFixed(2)} HH).
                </div>
              </div>

              {/* Estadía y Almacenaje en Planta VES */}
              <div className="space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>2. Almacenaje y Estadía en Planta VES</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Días en planta</label>
                    <input
                      type="number"
                      min={0}
                      value={config.storageDaysTotal}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storageDaysTotal: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
                      Área m² (Auto: {result.storageAreaAutoM2})
                    </label>
                    <input
                      type="number"
                      step={1}
                      min={0}
                      placeholder={String(result.storageAreaAutoM2)}
                      value={config.storageAreaM2Override ?? ''}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storageAreaM2Override:
                            e.target.value === '' ? null : Math.max(1, Number(e.target.value)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Días libres cláusula</label>
                    <input
                      type="number"
                      min={0}
                      value={config.freeStorageDaysClause}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          freeStorageDaysClause: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Sobre-estadía (S//pallet·d)</label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={config.overstayFeePerPalletDayPen}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          overstayFeePerPalletDayPen: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {result.storageTotalPallets} pallets · {fmtPen(result.storageCostPerDayEconPen)}/día económico ({result.storageAreaEffectiveM2.toFixed(1)} m²)
                </div>
              </div>

              {/* Despachos y Regla <=250 vs >250 */}
              <div className="space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  3. Traslado 25 m y Carga (≤250 u: 3p · &gt;250 u: 4p)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Despacho del saldo pendiente</label>
                    <select
                      value={config.remainingDispatchGrouping}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          remainingDispatchGrouping: e.target.value as MeshDispatchGrouping,
                        }))
                      }
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="dos_camiones_separados">
                        2 viajes separados (234 pisos: 3p + 484 techos: 4p)
                      </option>
                      <option value="un_camion_grande">
                        1 camión consolidado ({result.pisos.pendingQty + result.techos.pendingQty} u: 4p)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Min. traslado 25 m/pal.</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.transfer25mMinutesPerPallet}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          transfer25mMinutesPerPallet: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {result.dispatchLegs.map((leg, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <span className="font-sans truncate">{leg.legLabel}</span>
                      <span className="shrink-0">
                        {leg.loadingMinutes.toFixed(0)}m × {leg.workersRequired}p ({leg.loadingHh.toFixed(2)} HH)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ENDEREZADORA, PULIDO FLAP, DOBLEZ Y PRECINTOS */}
          {paramTab === 'procesos_opcionales' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Enderezadora (Jorge · Traslado 5 m)
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {config.toggles.enderezadoraJorge ? 'ACTIVA' : 'OFF'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Horas / rollo 100 kg</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.5}
                      value={config.straightenerHoursPerRoll}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          straightenerHoursPerRoll: Math.max(0.5, Number(e.target.value) || 3.5),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">kg/piso · kg/techo</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step={0.1}
                        min={0.2}
                        value={config.wireKgPerPiso}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            wireKgPerPiso: Math.max(0.2, Number(e.target.value) || 2.2),
                          }))
                        }
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                      <input
                        type="number"
                        step={0.1}
                        min={0.2}
                        value={config.wireKgPerTecho}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            wireKgPerTecho: Math.max(0.2, Number(e.target.value) || 1.45),
                          }))
                        }
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Doblez en Plegadora (Rubén · 4–6 baj./piso · 2–3 baj./techo)
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {config.toggles.doblezPlegadora ? 'ACTIVO' : 'OFF'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Máquina de doblez</label>
                    <select
                      value={config.bendingMachineId}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          bendingMachineId: e.target.value as MeshBendingMachineId,
                        }))
                      }
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="plegadora_jfy">Plegadora JFY (CNC)</option>
                      <option value="plegadora_durma">Plegadora Durma</option>
                      <option value="dobladora_manual">Dobladora Manual (2 u)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Bajadas / hora</label>
                    <input
                      type="number"
                      min={10}
                      step={5}
                      value={config.bendingBendsPerHour}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          bendingBendsPerHour: Math.max(10, Number(e.target.value) || 90),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Bajadas / piso (4–6)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.bendingBendsPerPiso}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          bendingBendsPerPiso: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Bajadas / techo (2–3)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.bendingBendsPerTecho}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          bendingBendsPerTecho: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Operarios · Carga %</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min={1}
                        max={3}
                        value={config.bendingOperatorsCount}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            bendingOperatorsCount: Math.max(1, Math.min(3, Math.round(Number(e.target.value) || 1))),
                          }))
                        }
                        title="Operarios en plegadora (1 = solo Rubén; 2 = con ayudante)"
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                      <input
                        type="number"
                        min={10}
                        max={150}
                        step={5}
                        value={config.bendingEnergyLoadPct}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            bendingEnergyLoadPct: Math.max(10, Math.min(150, Number(e.target.value) || 100)),
                          }))
                        }
                        title="% de potencia eléctrica usada en alambre"
                        className="w-1/2 px-1.5 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {result.bendingSummary.machineName}: Máq. Caja {fmtPen(result.bendingSummary.operacionCajaHora)}/h · Econ.{' '}
                  {fmtPen(result.bendingSummary.tarifaTotalEconHora)}/h · Rubén Caja{' '}
                  {fmtPen(result.workerRates.rubenCaja)}/h
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Recorte 7 m & Pulido Flap (Ismael + Gilberto)
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {config.toggles.recorteCizalla || config.toggles.pulidoFlap ? 'ACTIVO' : 'OFF'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Recorte (u/h)</label>
                    <input
                      type="number"
                      min={10}
                      value={config.trimUnitsPerHourTwoWorkers}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          trimUnitsPerHourTwoWorkers: Math.max(10, Number(e.target.value) || 55),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Pulido (u/h)</label>
                    <input
                      type="number"
                      min={10}
                      value={config.polishUnitsPerHourTwoWorkers}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          polishUnitsPerHourTwoWorkers: Math.max(10, Number(e.target.value) || 45),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Flap / 100u</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.flapDiscsPer100Units}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          flapDiscsPer100Units: Math.max(0, Number(e.target.value) || 2.5),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pl-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Precintos Plásticos (4–6 por cada 10)
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {config.toggles.precintosEmpaque ? 'ACTIVO' : 'OFF'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Precintos / paq.</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={config.zipTiesPerBundle}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          zipTiesPerBundle: Math.max(1, Math.round(Number(e.target.value) || 5)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Costo prec. (S/)</label>
                    <input
                      type="number"
                      step={0.01}
                      min={0}
                      value={config.zipTieUnitCostPen}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          zipTieUnitCostPen: Math.max(0, Number(e.target.value) || 0.12),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Unid. / paq.</label>
                    <input
                      type="number"
                      min={1}
                      value={config.unitsPerBundle}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          unitsPerBundle: Math.max(1, Math.round(Number(e.target.value) || 10)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          MATRIZ DE COSTOS POR PROCESO (PISO DE CAJA VS. COSTO ECONÓMICO)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Desglose Económico por Etapa (Piso de Caja vs. Costo Económico Completo)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separación transparente entre desembolso efectivo real y costo económico completo con terreno VES y reserva de modernización de las máquinas 2011.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Total HH: {result.totals.totalLaborHh.toFixed(2)} h · Máquinas: {result.totals.totalWeavingHours.toFixed(2)} h tejido
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 px-3 text-left font-semibold">Paso</th>
                <th className="py-2 px-3 text-left font-semibold">Proceso y Detalle Operativo</th>
                <th className="py-2 px-2.5 text-right font-semibold">HH</th>
                <th className="py-2 px-2.5 text-right font-semibold">Caja Pisos</th>
                <th className="py-2 px-2.5 text-right font-semibold">Caja Techos</th>
                <th className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                  Total Caja
                </th>
                <th className="py-2 px-2.5 text-right font-semibold">Econ. Pisos</th>
                <th className="py-2 px-2.5 text-right font-semibold">Econ. Techos</th>
                <th className="py-2 px-3 text-right font-semibold text-sky-700 dark:text-sky-400">
                  Total Econ.
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {result.processRows.map((row) => (
                <tr
                  key={row.key}
                  className={
                    row.enabled
                      ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      : 'opacity-50 bg-slate-50/40 dark:bg-slate-950/30'
                  }
                >
                  <td className="py-2 px-3 text-slate-500 font-semibold">{row.stepNumber}</td>
                  <td className="py-2 px-3 font-sans">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {row.label}{' '}
                      {!row.enabled && (
                        <span className="text-[11px] font-mono text-slate-400">· OFF</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.responsible} · {row.detailNote}
                    </div>
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-600 dark:text-slate-300">
                    {row.hhTotal > 0 ? row.hhTotal.toFixed(2) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-600 dark:text-slate-300">
                    {fmtPen(row.cajaPisosPen)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-600 dark:text-slate-300">
                    {fmtPen(row.cajaTechosPen)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                    {fmtPen(row.cajaTotalPen)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-700 dark:text-slate-200">
                    {fmtPen(row.econPisosPen)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-700 dark:text-slate-200">
                    {fmtPen(row.econTechosPen)}
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-sky-700 dark:text-sky-400">
                    {fmtPen(row.econTotalPen)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100/90 dark:bg-slate-800/80 border-t border-slate-300 dark:border-slate-700 font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                <td colSpan={2} className="py-2.5 px-3 font-sans">
                  TOTAL LOTE ({result.pisos.qty} pisos + {result.techos.qty} techos = {result.totals.totalUnits} mallas)
                </td>
                <td className="py-2.5 px-2.5 text-right">{result.totals.totalLaborHh.toFixed(2)}</td>
                <td className="py-2.5 px-2.5 text-right">{fmtPen(result.pisos.totalCajaPen)}</td>
                <td className="py-2.5 px-2.5 text-right">{fmtPen(result.techos.totalCajaPen)}</td>
                <td className="py-2.5 px-2.5 text-right text-emerald-700 dark:text-emerald-400">
                  {fmtPen(result.totals.totalCajaPen)}
                </td>
                <td className="py-2.5 px-2.5 text-right">{fmtPen(result.pisos.totalEconPen)}</td>
                <td className="py-2.5 px-2.5 text-right">{fmtPen(result.techos.totalEconPen)}</td>
                <td className="py-2.5 px-3 text-right text-sky-700 dark:text-sky-400">
                  {fmtPen(result.totals.totalEconPen)}
                </td>
              </tr>
              <tr className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                <td colSpan={3} className="py-2 px-3 font-sans font-semibold">
                  COSTO UNITARIO POR MALLA
                </td>
                <td className="py-2 px-2.5 text-right">{fmtPen(result.pisos.unitCajaPen)}/piso</td>
                <td className="py-2 px-2.5 text-right">{fmtPen(result.techos.unitCajaPen)}/techo</td>
                <td className="py-2 px-2.5 text-right">—</td>
                <td className="py-2 px-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {fmtPen(result.pisos.unitEconPen)}/piso
                </td>
                <td className="py-2 px-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {fmtPen(result.techos.unitEconPen)}/techo
                </td>
                <td className="py-2 px-3 text-right">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* =====================================================================
          ALCANCE, EXCLUSIONES Y ARGUMENTARIO DE NEGOCIACIÓN
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
          <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Alcance y Exclusiones (Se copian automáticamente al PDF y Emisor)</span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Incluye:</div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400 list-disc pl-4">
                {result.scopeBullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Exclusiones y Condiciones:
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400 list-disc pl-4">
                {result.exclusionBullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
          <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Sustento Comercial para Defender la Subida de Tarifa</span>
          </div>
          <ul className="space-y-2 text-slate-600 dark:text-slate-300 list-disc pl-4 leading-relaxed">
            {result.negotiationArguments.map((arg, idx) => (
              <li key={idx}>{arg}</li>
            ))}
          </ul>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              Margen sobre venta = (Precio − Costo) / Precio
            </span>
            <span>
              Utilidad Caja a sugerido: {fmtPen(result.totals.profitCajaAtSuggestedPen)} ({result.totals.marginCajaAtSuggestedPct.toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
