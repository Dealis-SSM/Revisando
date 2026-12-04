import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Send,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_PARAMETROS_ESTRUMETAL,
  EstrumetalMaquina,
  EstrumetalParametros,
} from '../utils/gristDataLoader';
import { ExcelCostSheetConfig } from '../utils/excelProductionCosting';
import { QuotationLineItem } from '../utils/quotationSkillEngine';
import {
  buildPoultryMeshExcelPreset,
  createPoultryMeshPreset,
  evaluatePoultryMeshService,
  fmtPen0,
  fmtPen2,
  PoultryMeshOrderConfig,
  PoultryMeshPresetId,
  PoultryMeshProcessToggles,
} from '../utils/poultryMeshServiceEngine';
import { downloadPoultryMeshPdf } from '../utils/poultryMeshServicePdf';

interface PoultryMeshServiceViewProps {
  parametrosPlanta?: EstrumetalParametros;
  maquinas?: EstrumetalMaquina[];
  onLoadIntoExcelSheet: (preset: ExcelCostSheetConfig, label: string) => void;
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

type DetailTabId = 'pisos' | 'techos' | 'maquinas';

export const PoultryMeshServiceView: React.FC<PoultryMeshServiceViewProps> = ({
  parametrosPlanta = DEFAULT_PARAMETROS_ESTRUMETAL,
  maquinas = [],
  onLoadIntoExcelSheet,
  onSendToDirectQuoter,
}) => {
  const [config, setConfig] = useState<PoultryMeshOrderConfig>(() =>
    createPoultryMeshPreset('pedido_actual_484')
  );
  const [detailTab, setDetailTab] = useState<DetailTabId>('pisos');
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  const evalRes = useMemo(
    () => evaluatePoultryMeshService(config, parametrosPlanta, maquinas),
    [config, parametrosPlanta, maquinas]
  );

  const handleSelectPreset = (presetId: PoultryMeshPresetId) => {
    setConfig(createPoultryMeshPreset(presetId));
    setPdfFeedback(null);
  };

  const toggleProcess = (key: keyof PoultryMeshProcessToggles) => {
    setConfig((prev) => ({
      ...prev,
      processes: {
        ...prev.processes,
        [key]: !prev.processes[key],
      },
    }));
  };

  const updateNum = (field: keyof PoultryMeshOrderConfig, raw: string) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    setConfig((prev) => ({
      ...prev,
      [field]: Math.max(0, parsed),
    }));
  };

  const handleDownloadPdf = () => {
    const out = downloadPoultryMeshPdf(evalRes);
    setPdfFeedback(`PDF generado: ${out.filename} (${out.pageCount} hojas A4)`);
  };

  const handleSendToQuoter = () => {
    const { pisos, techos } = evalRes;
    const scopeNote = [
      config.processes.enderezadoCorte
        ? 'Incluye descarga, enderezado desde rollo y tejido'
        : 'Servicio de tejido sobre varillas enderezadas y cortadas provistas por el cliente',
      config.processes.recorteCizallaYFlap ? 'recorte + pulido lateral' : 'sin pulido lateral',
      config.processes.doblezMallas
        ? `doblez en plegadora (${config.doblecesPorPiso} baj./piso, ${config.doblecesPorTecho} baj./techo)`
        : 'sin doblez en plegadora',
    ].join(', ') + '.';

    const items: QuotationLineItem[] = [];
    if (pisos.qty > 0) {
      items.push({
        id: `malla-piso-${Date.now()}`,
        cantidad: pisos.qty,
        precio: pisos.recommendedUnitNoIgv,
        nombre: `SERVICIO DE FABRICACIÓN DE MALLA DE PISO (${pisos.dimensionsLabel})`,
        detalle: [
          scopeNote,
          `Lote total: ${pisos.qty} unidades (${pisos.deliveredQty} retirados + ${pisos.pendingQty} pendientes). Incluye descarga, custodia hasta ${config.diasGraciaEstadia} días y carga al camión.`,
        ],
        familia: 'Mallas Avícolas',
      });
    }
    if (techos.qty > 0) {
      items.push({
        id: `malla-techo-${Date.now() + 1}`,
        cantidad: techos.qty,
        precio: techos.recommendedUnitNoIgv,
        nombre: `SERVICIO DE FABRICACIÓN DE MALLA DE TECHO (${techos.dimensionsLabel})`,
        detalle: [
          scopeNote,
          `Lote total: ${techos.qty} unidades (ritmo ${techos.ratePerDay.toFixed(0)} u/día). Incluye descarga, custodia hasta ${config.diasGraciaEstadia} días y carga al camión.`,
        ],
        familia: 'Mallas Avícolas',
      });
    }

    onSendToDirectQuoter({
      clientName: config.clientName,
      clientRuc: '',
      concepto: `SERVICIO DE FABRICACIÓN DE MALLAS AVÍCOLAS (${pisos.qty} PISOS + ${techos.qty} TECHOS)`,
      items,
    });
  };

  const handleLoadExcel = () => {
    const preset = buildPoultryMeshExcelPreset(evalRes);
    onLoadIntoExcelSheet(
      preset,
      `Servicio Mallas Avícolas (${evalRes.pisos.qty} Pisos + ${evalRes.techos.qty} Techos)`
    );
  };

  const { pisos, techos, totals, chronometer, rates, tiers } = evalRes;

  const processChecklist: Array<{
    key: keyof PoultryMeshProcessToggles;
    label: string;
    detail: string;
  }> = [
    {
      key: 'descargaMaterial',
      label: 'Descarga de varillas/rollos',
      detail: `${config.descargaMinPorViaje} min × ${config.descargaPersonas} pers`,
    },
    {
      key: 'enderezadoCorte',
      label: 'Enderezado + traslado 5 m',
      detail: `Jorge · 100 kg / ${config.enderezadoraHorasPorRollo100Kg} h`,
    },
    {
      key: 'tejidoSoldadura',
      label: 'Tejido en soldadora 2011',
      detail: `${config.operarioTejedora === 'geiser' ? 'Geiser' : 'Gustavo'} + sup. Jorge`,
    },
    {
      key: 'recorteCizallaYFlap',
      label: 'Traslado 7 m + Cizalla + Flap',
      detail: 'Ismael & Gilberto (pulido)',
    },
    {
      key: 'doblezMallas',
      label: 'Doblez en plegadora (Rubén)',
      detail: `${config.doblecesPorPiso} baj./piso (4–6) · ${config.doblecesPorTecho} baj./techo (2–3) @ ${config.doblecesPorHora}/h`,
    },
    {
      key: 'enzunchadoPrecintos',
      label: 'Precintos plásticos',
      detail: `${config.precintosPorPaquete10} und / 10 mallas`,
    },
    {
      key: 'estadiaAlmacenaje',
      label: 'Estadía en planta VES',
      detail: `${config.areaOcupadaPisosM2 + config.areaOcupadaTechosM2} m² × ${config.diasEstadiaEnPlanta} d`,
    },
    {
      key: 'trasladoYCargaCamion',
      label: 'Traslado 25 m + Carga camión',
      detail: '1 min/paq · 3 pers <=250 / 4 >250',
    },
  ];

  const activeStageModel = detailTab === 'techos' ? techos : pisos;

  return (
    <div data-testid="poultry-mesh-service-view" className="space-y-4 text-xs">
      {/* Top Action Header */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Línea Mallas Avícolas (Ponedoras y Levante) · Planta VES 1,403.86 m² · Máquinas Hechizas 2011
          </div>
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100">
            Cotizador de Servicio de Mallas: Pisos y Techos para Terceros
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              data-testid="btn-mesh-preset-actual"
              onClick={() => handleSelectPreset('pedido_actual_484')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.presetId === 'pedido_actual_484'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              Pedido Actual: 484 + 484 (Varillas Listas)
            </button>
            <button
              type="button"
              data-testid="btn-mesh-preset-completo"
              onClick={() => handleSelectPreset('servicio_completo_rollo')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.presetId === 'servicio_completo_rollo'
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              Servicio Completo (Rollo + Flap + Doblez)
            </button>
          </div>

          <button
            type="button"
            data-testid="btn-mesh-download-pdf"
            onClick={handleDownloadPdf}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar PDF (2 Hojas A4)</span>
          </button>

          <button
            type="button"
            data-testid="btn-mesh-send-excel"
            onClick={handleLoadExcel}
            className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded font-medium text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Hoja Excel</span>
          </button>

          <button
            type="button"
            data-testid="btn-mesh-send-quoter"
            onClick={handleSendToQuoter}
            className="px-3 py-2 bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white rounded font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Cotizador PDF</span>
          </button>
        </div>
      </div>

      {pdfFeedback && (
        <div
          data-testid="mesh-pdf-status"
          className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-800 dark:text-emerald-300 font-medium flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pdfFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setPdfFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 4 Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-teal-500/60 rounded-lg">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Piso {pisos.dimensionsLabel} · Tarifa Recomendada
          </div>
          <div
            data-testid="kpi-piso-price"
            className="text-xl font-bold text-teal-700 dark:text-teal-400 mt-1"
          >
            {fmtPen2(pisos.recommendedUnitNoIgv)}{' '}
            <span className="text-xs font-normal text-slate-500">/ piso s/IGV</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Caja: {fmtPen2(pisos.unitCajaPen)} · Econ. VES: {fmtPen2(pisos.unitEconPen)}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-teal-500/60 rounded-lg">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Techo {techos.dimensionsLabel} · Tarifa Recomendada
          </div>
          <div
            data-testid="kpi-techo-price"
            className="text-xl font-bold text-teal-700 dark:text-teal-400 mt-1"
          >
            {fmtPen2(techos.recommendedUnitNoIgv)}{' '}
            <span className="text-xs font-normal text-slate-500">/ techo s/IGV</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Caja: {fmtPen2(techos.unitCajaPen)} · Econ. VES: {fmtPen2(techos.unitEconPen)}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Total Pedido ({totals.totalUnits} mallas · {totals.totalWeavingDays.toFixed(1)} días)
          </div>
          <div
            data-testid="kpi-total-sale"
            className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1"
          >
            {fmtPen2(totals.recommendedSubtotalNoIgv)}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Con IGV: {fmtPen2(totals.recommendedTotalWithIgv)} · Detr. 12%: {fmtPen0(totals.detraccion12Pen)}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            Utilidad Real (Económica VES vs. Caja)
          </div>
          <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {fmtPen0(totals.recommendedProfitEconPen)}{' '}
            <span className="text-xs font-semibold">({totals.recommendedProfitEconPct.toFixed(1)}%)</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Caja: {fmtPen0(totals.recommendedProfitCajaPen)} ({totals.recommendedProfitCajaPct.toFixed(1)}%) · Costo Econ: {fmtPen0(totals.totalEconPen)}
          </div>
        </div>
      </div>

      {/* Main Split: Left Configurator (5 cols) | Right Strategic Pricing & Audit (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Real Plant Inputs & Process Switches */}
        <div className="lg:col-span-5 space-y-4">
          {/* Process Scope Checkboxes */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>1. Alcance de Procesos Incluidos</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">Activa/desactiva etapas</span>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {processChecklist.map((item) => {
                const checked = config.processes[item.key];
                return (
                  <label
                    key={item.key}
                    className="py-2 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        data-testid={`toggle-${item.key}`}
                        checked={checked}
                        onChange={() => toggleProcess(item.key)}
                        className="w-4 h-4 accent-teal-600 rounded cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div
                          className={`font-medium truncate ${
                            checked
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-400 dark:text-slate-500 line-through'
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-500">{item.detail}</div>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[10.5px] font-semibold shrink-0 ${
                        checked
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {checked ? 'INCLUIDO' : 'CLIENTE'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Chronometer & Order Quantities */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>2. Pedido y Cronómetro Real de Planta</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Pisos total (1.20×2.40m)</label>
                <input
                  type="number"
                  value={config.pisosQty}
                  onChange={(e) => updateNum('pisosQty', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Techos total (0.84×2.40m)</label>
                <input
                  type="number"
                  value={config.techosQty}
                  onChange={(e) => updateNum('techosQty', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Pisos ya retirados</label>
                <input
                  type="number"
                  value={config.pisosYaEntregados}
                  onChange={(e) => updateNum('pisosYaEntregados', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Techos / día (máq. menor)</label>
                <input
                  type="number"
                  value={config.techosPorDia}
                  onChange={(e) => updateNum('techosPorDia', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Measured Run Breakdown: Jue 10:30 -> Lun 15:30 */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Muestra Pisos ({config.pisosMuestraQty} u · Jue 10:30 → Lun 15:30)
                </span>
                <span className="font-mono text-teal-700 dark:text-teal-400 font-bold">
                  {chronometer.measuredHours.toFixed(1)} h = {chronometer.pisosPerDay.toFixed(1)}/día
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500">Jue (h)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={config.pisosMuestraJuevesH}
                    onChange={(e) => updateNum('pisosMuestraJuevesH', e.target.value)}
                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Vie (h)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={config.pisosMuestraViernesH}
                    onChange={(e) => updateNum('pisosMuestraViernesH', e.target.value)}
                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Sáb (h)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={config.pisosMuestraSabadoH}
                    onChange={(e) => updateNum('pisosMuestraSabadoH', e.target.value)}
                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500">Lun (h)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={config.pisosMuestraLunesH}
                    onChange={(e) => updateNum('pisosMuestraLunesH', e.target.value)}
                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="text-[10.5px] font-mono text-slate-500">
                Ritmo real: {chronometer.pisosPerHour.toFixed(2)} pisos/h ({chronometer.minutesPerPiso.toFixed(2)} min/u) · 484 pisos = {pisos.weavingHours.toFixed(1)} h ({pisos.weavingDays.toFixed(2)} d)
              </div>
            </div>

            {/* Storage Days & Target Margin & Machine Power */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Estadía en planta (días)</label>
                <input
                  type="number"
                  value={config.diasEstadiaEnPlanta}
                  onChange={(e) => updateNum('diasEstadiaEnPlanta', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Margen Econ. Objetivo (%)</label>
                <input
                  type="number"
                  min={10}
                  max={70}
                  value={Math.round(config.margenObjetivoEconomicoPct * 100)}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    if (!Number.isNaN(pct) && pct >= 5 && pct <= 75) {
                      setConfig((prev) => ({ ...prev, margenObjetivoEconomicoPct: pct / 100 }));
                    }
                  }}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Potencia Máq. Pisos (kW)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.tejedoraPisosKw}
                  onChange={(e) => updateNum('tejedoraPisosKw', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Potencia Máq. Techos (kW)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.tejedoraTechosKw}
                  onChange={(e) => updateNum('tejedoraTechosKw', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Bending Parameters (JFY · Rubén) */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10.5px] text-slate-500 mb-1">Bajadas / piso (4–6)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.doblecesPorPiso}
                  onChange={(e) => updateNum('doblecesPorPiso', e.target.value)}
                  className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10.5px] text-slate-500 mb-1">Bajadas / techo (2–3)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.doblecesPorTecho}
                  onChange={(e) => updateNum('doblecesPorTecho', e.target.value)}
                  className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10.5px] text-slate-500 mb-1">Ritmo JFY (baj./h)</label>
                <input
                  type="number"
                  step="5"
                  value={config.doblecesPorHora}
                  onChange={(e) => updateNum('doblecesPorHora', e.target.value)}
                  className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Legacy Price Reality Check */}
          <div className="p-4 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800/70 rounded-lg space-y-2.5">
            <div className="font-display font-bold text-sm text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Comparador: ¿Cuánto les cobras hoy vs. tarifa justa?</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-amber-800 dark:text-amber-300 mb-1">
                  Tu precio actual Piso (s/IGV)
                </label>
                <input
                  type="number"
                  step="0.25"
                  value={config.precioActualClientePisoPen}
                  onChange={(e) => updateNum('precioActualClientePisoPen', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-800 rounded font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-amber-800 dark:text-amber-300 mb-1">
                  Tu precio actual Techo (s/IGV)
                </label>
                <input
                  type="number"
                  step="0.25"
                  value={config.precioActualClienteTechoPen}
                  onChange={(e) => updateNum('precioActualClienteTechoPen', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-800 rounded font-mono tabular-nums"
                />
              </div>
            </div>
            <p className="text-[11.5px] text-amber-900 dark:text-amber-200 leading-relaxed">
              {totals.annualizedOpportunityLossNote}
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Strategic Tariff Matrix + Process Audit Table */}
        <div className="lg:col-span-7 space-y-4">
          {/* 3-Tier Commercial Pricing Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <span className="font-display font-bold text-xs">
                Matriz Estratégica de Tarifas ({pisos.qty} Pisos + {techos.qty} Techos)
              </span>
              <span className="font-mono text-[10.5px] text-slate-300">
                Incluye reposición máquinas 2011 · alquiler VES · estadía {config.diasEstadiaEnPlanta}d
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono tabular-nums text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 font-sans text-[10.5px] text-slate-600 dark:text-slate-300">
                    <th className="py-2 px-3">Escenario de Tarifa</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">Piso s/IGV</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">Techo s/IGV</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">Venta s/IGV</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">Total c/IGV</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">Gan. Caja</th>
                    <th className="py-2 px-3 text-right whitespace-nowrap">Gan. Econ.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {tiers.map((t) => (
                    <tr
                      key={t.id}
                      className={
                        t.id === 'recomendado'
                          ? 'bg-teal-50/70 dark:bg-teal-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2 px-3 font-sans">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{t.name}</div>
                        <div className="text-[10.5px] text-slate-500">{t.subtitle}</div>
                      </td>
                      <td className="py-2 px-2 text-right font-bold whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {fmtPen2(t.pisoUnitNoIgv)}
                      </td>
                      <td className="py-2 px-2 text-right font-bold whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {fmtPen2(t.techoUnitNoIgv)}
                      </td>
                      <td className="py-2 px-2 text-right font-semibold whitespace-nowrap">{fmtPen2(t.subtotalNoIgv)}</td>
                      <td className="py-2 px-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {fmtPen2(t.totalWithIgv)}
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap text-amber-700 dark:text-amber-400">
                        {fmtPen0(t.profitCajaPen)} ({t.profitCajaPct.toFixed(0)}%)
                      </td>
                      <td className="py-2 px-3 text-right font-bold whitespace-nowrap text-teal-700 dark:text-teal-400">
                        {fmtPen0(t.profitEconPen)} ({t.profitEconPct.toFixed(1)}%)
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-amber-50/80 dark:bg-amber-950/25 text-amber-900 dark:text-amber-300">
                    <td className="py-2 px-3 font-sans">
                      <div className="font-bold">Referencia: Tu precio actual sin subir</div>
                      <div className="text-[10.5px] opacity-85">Subvenciona máquina 2011 y alquiler VES</div>
                    </td>
                    <td className="py-2 px-2 text-right font-bold whitespace-nowrap">
                      {fmtPen2(config.precioActualClientePisoPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-bold whitespace-nowrap">
                      {fmtPen2(config.precioActualClienteTechoPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-bold whitespace-nowrap">
                      {fmtPen2(totals.legacySubtotalNoIgv)}
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      {fmtPen2(totals.legacySubtotalNoIgv * 1.18)}
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      {fmtPen0(totals.legacySubtotalNoIgv - totals.totalCajaPen)}
                    </td>
                    <td className="py-2 px-3 text-right font-bold whitespace-nowrap">
                      {fmtPen0(totals.legacyProfitEconPen)} ({totals.legacyProfitEconPct.toFixed(1)}%)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {/* Partial Delivery Billing Strip */}
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px]">
              <span>
                <span className="font-sans text-slate-500">Ya retirado ({pisos.deliveredQty} pisos): </span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {fmtPen2(totals.entregadoSubtotalNoIgv)} s/IGV
                </strong>{' '}
                <span className="text-slate-500">({fmtPen2(totals.entregadoTotalWithIgv)} c/IGV)</span>
              </span>
              <span>
                <span className="font-sans text-slate-500">
                  Saldo ({pisos.pendingQty} pisos + {techos.qty} techos):{' '}
                </span>
                <strong className="text-teal-700 dark:text-teal-400">
                  {fmtPen2(totals.pendienteSubtotalNoIgv)} s/IGV
                </strong>{' '}
                <span className="text-slate-500">({fmtPen2(totals.pendienteTotalWithIgv)} c/IGV)</span>
              </span>
            </div>
          </div>

          {/* Process-by-Process Cost Audit Tabs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="tab-mesh-detail-pisos"
                  onClick={() => setDetailTab('pisos')}
                  className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    detailTab === 'pisos'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  Pisos ({pisos.qty} u · {fmtPen2(pisos.unitEconPen)}/u)
                </button>
                <button
                  type="button"
                  data-testid="tab-mesh-detail-techos"
                  onClick={() => setDetailTab('techos')}
                  className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    detailTab === 'techos'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  Techos ({techos.qty} u · {fmtPen2(techos.unitEconPen)}/u)
                </button>
                <button
                  type="button"
                  data-testid="tab-mesh-detail-maquinas"
                  onClick={() => setDetailTab('maquinas')}
                  className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    detailTab === 'maquinas'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Wrench className="w-3 h-3" />
                  <span>Máquinas 2011 &amp; Cobre</span>
                </button>
              </div>
              <span className="font-mono text-[10.5px] text-slate-500">
                Geiser: S/ {rates.geiserCha.toFixed(2)}/h · Rubén: S/ {rates.rubenCha.toFixed(2)}/h · Jorge: S/ {rates.jorgeCha.toFixed(2)}/h · VES: S/ {rates.alquilerPlantaMetalHh.toFixed(2)}/HH
              </span>
            </div>

            {detailTab !== 'maquinas' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono tabular-nums text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 font-sans text-[10.5px] text-slate-500">
                      <th className="py-2 px-3">Etapa / Costo Real</th>
                      <th className="py-2 px-2 text-right">Horas</th>
                      <th className="py-2 px-2 text-right">Costo Caja</th>
                      <th className="py-2 px-3 text-right">Costo Econ. VES</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {activeStageModel.stages.map((st) => (
                      <tr
                        key={st.id}
                        className={
                          st.active
                            ? ''
                            : 'bg-slate-50/70 dark:bg-slate-950/50 text-slate-400 dark:text-slate-600'
                        }
                      >
                        <td className="py-1.5 px-3 font-sans">
                          <div className="font-semibold">
                            {st.stage}{' '}
                            {!st.active && <span className="font-mono text-[10px]">(Excluido)</span>}
                          </div>
                          <div className="text-[10px] opacity-80">
                            {st.responsible} · {st.note}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right whitespace-nowrap">
                          {st.hours > 0 ? `${st.hours.toFixed(2)} h` : '-'}
                        </td>
                        <td className="py-1.5 px-2 text-right whitespace-nowrap">
                          {fmtPen2(st.cajaPen)}
                        </td>
                        <td className="py-1.5 px-3 text-right font-semibold whitespace-nowrap">
                          {fmtPen2(st.econPen)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-teal-50/70 dark:bg-teal-950/35 font-bold text-slate-900 dark:text-slate-100">
                      <td className="py-2 px-3 font-sans">
                        TOTAL {activeStageModel.label} ({activeStageModel.qty} u) · Unitario:{' '}
                        {fmtPen2(activeStageModel.unitCajaPen)} caja / {fmtPen2(activeStageModel.unitEconPen)} econ.
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        {activeStageModel.directLaborHoursTotal.toFixed(1)} HH
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">{fmtPen2(activeStageModel.totalCajaPen)}</td>
                      <td className="py-2 px-3 text-right whitespace-nowrap text-teal-700 dark:text-teal-400">
                        {fmtPen2(activeStageModel.totalEconPen)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono tabular-nums">
                  <div className="p-3 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded space-y-1">
                    <div className="font-sans font-bold text-slate-900 dark:text-slate-100">
                      Tejedora Pisos (Hechiza 2011 · 1.20×2.40 m)
                    </div>
                    <div>Energía ({config.tejedoraPisosKw} kW × S/ {config.tarifaEnergiaKwh}): {fmtPen2(rates.energiaHoraPisos)}/h</div>
                    <div>Mantenimiento + Barras Cu ({rates.pesoBarraCobreKg} kg/u): {fmtPen2(config.mantHoraPisosPen + rates.cobreHoraPisos)}/h</div>
                    <div>Fondo Reposición ({fmtPen0(config.tejedoraPisosValorReposicionPen)} / 10a @ 45%): {fmtPen2(rates.posesionHoraPisos)}/h</div>
                    <div className="pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-teal-700 dark:text-teal-400">
                      Tarifa Horaria Económica: {fmtPen2(rates.energiaHoraPisos + config.mantHoraPisosPen + rates.cobreHoraPisos + rates.posesionHoraPisos)}/h
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded space-y-1">
                    <div className="font-sans font-bold text-slate-900 dark:text-slate-100">
                      Tejedora Techos (Hechiza 2011 menor · 0.84×2.40 m)
                    </div>
                    <div>Energía ({config.tejedoraTechosKw} kW × S/ {config.tarifaEnergiaKwh}): {fmtPen2(rates.energiaHoraTechos)}/h</div>
                    <div>Mantenimiento + Barras Cu ({rates.pesoBarraCobreKg} kg/u): {fmtPen2(config.mantHoraTechosPen + rates.cobreHoraTechos)}/h</div>
                    <div>Fondo Reposición ({fmtPen0(config.tejedoraTechosValorReposicionPen)} / 10a @ 45%): {fmtPen2(rates.posesionHoraTechos)}/h</div>
                    <div className="pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-teal-700 dark:text-teal-400">
                      Tarifa Horaria Económica: {fmtPen2(rates.energiaHoraTechos + config.mantHoraTechosPen + rates.cobreHoraTechos + rates.posesionHoraTechos)}/h
                    </div>
                  </div>
                </div>
                <p className="text-[11.5px] leading-relaxed">
                  <strong>Por qué cobrar Fondo de Reposición aunque sean de 2011:</strong> Las barras de cobre electrolítico de 20×2.5×2.5 cm ({rates.pesoBarraCobreKg} kg cada una) duran años pero su reposición cuesta ~S/ 1,500–2,100 por juego, y los transformadores hechizos consumen más kW que una soldadora moderna con inversor. Cobrar únicamente la caja eléctrica y la planilla regala la capacidad de tu planta a terceros (competidores) y te impide financiar la futura máquina automática más rápida.
                </p>
              </div>
            )}
          </div>

          {/* Commercial Clauses Ready for Client */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
            <div className="font-display font-bold text-xs text-slate-900 dark:text-slate-100">
              Cláusulas Recomendadas para Cotización (Estadía, Calidad, Carga y Detracción SUNAT)
            </div>
            <ul className="space-y-1.5 text-[11.5px] text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
              {evalRes.commercialClauses.map((clause, idx) => (
                <li key={idx}>{clause}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
