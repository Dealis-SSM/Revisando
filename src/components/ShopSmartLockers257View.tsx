import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  Download,
  FileSpreadsheet,
  Flame,
  Package,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CelindiParamPintura,
  EstrumetalMaquina,
  EstrumetalParametros,
} from '../utils/gristDataLoader';
import { EconomicCostMode } from '../utils/economicCostingEngine';
import { ExcelCostSheetConfig } from '../utils/excelProductionCosting';
import { QuotationLineItem } from '../utils/quotationSkillEngine';
import {
  LockerBomItem,
  LockerElectrodeAmortMode,
  LockerOvenBillingMode,
  LockerTinasAmortMode,
  Lockers257Config,
  buildLockers257Csv,
  createDefaultLockers257Config,
  createLockers257ExcelPreset,
  evaluateLockers257Quote,
} from '../utils/shopSmartLockers257Engine';
import { exportLockers257Pdf } from '../utils/shopSmartLockers257PdfExport';

export interface ShopSmartLockers257ViewProps {
  parametrosPlanta: EstrumetalParametros;
  paramPintura: CelindiParamPintura;
  maquinas: EstrumetalMaquina[];
  costMode: EconomicCostMode;
  targetMarginPct: number;
  includePaint: boolean;
  paintOvenBakesMonthBasis: number;
  creditDays: number;
  applyCreditSurcharge: boolean;
  onLoadIntoExcelSheet: (config: ExcelCostSheetConfig, label: string) => void;
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

type EditorSectionTab = 'bom' | 'doblez_jfy' | 'procesos_planta';

const STORAGE_KEY = 'forjaerp_shopsmart_cot257_lockers_v1';

const fmtPen = (n: number): string =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ShopSmartLockers257View: React.FC<ShopSmartLockers257ViewProps> = ({
  parametrosPlanta,
  paramPintura,
  maquinas,
  costMode,
  targetMarginPct,
  includePaint,
  paintOvenBakesMonthBasis,
  creditDays,
  applyCreditSurcharge,
  onLoadIntoExcelSheet,
  onSendToDirectQuoter,
}) => {
  const [config, setConfig] = useState<Lockers257Config>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Lockers257Config>;
        const base = createDefaultLockers257Config(parametrosPlanta);
        return {
          ...base,
          ...parsed,
          bomItems:
            Array.isArray(parsed.bomItems) && parsed.bomItems.length > 0
              ? parsed.bomItems
              : base.bomItems,
          bendingOps:
            Array.isArray(parsed.bendingOps) && parsed.bendingOps.length > 0
              ? parsed.bendingOps
              : base.bendingOps,
        };
      }
    } catch {
      // Fallback to default config
    }
    return createDefaultLockers257Config(parametrosPlanta);
  });

  const [editorTab, setEditorTab] = useState<EditorSectionTab>('bom');
  const [includeInternalPdfSheet, setIncludeInternalPdfSheet] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Non-fatal
    }
  }, [config]);

  const result = useMemo(
    () =>
      evaluateLockers257Quote(config, parametrosPlanta, paramPintura, maquinas, {
        costMode,
        targetMarginPct: targetMarginPct / 100,
        includePaint,
        paintOvenBakesMonthBasis: Math.max(10, paintOvenBakesMonthBasis),
        creditDays,
        applyCreditSurcharge,
      }),
    [
      config,
      parametrosPlanta,
      paramPintura,
      maquinas,
      costMode,
      targetMarginPct,
      includePaint,
      paintOvenBakesMonthBasis,
      creditDays,
      applyCreditSurcharge,
    ]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleReset = () => {
    setConfig(createDefaultLockers257Config(parametrosPlanta));
    showToast('Valores originales de COT-257-2026 (30 lockers) restaurados.');
  };

  const handleAddBomItem = () => {
    const newItem: LockerBomItem = {
      id: `bom-custom-${Date.now()}`,
      name: 'Accesorio / Insumo adicional',
      unit: 'und',
      qtyFor30: 30,
      unitPricePen: 0,
      family: 'ferreteria',
      note: 'Agregado manualmente',
    };
    setConfig((prev) => ({ ...prev, bomItems: [...prev.bomItems, newItem] }));
  };

  const handleRemoveBomItem = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      bomItems: prev.bomItems.filter((item) => item.id !== id),
    }));
  };

  const handleUpdateBomItem = (id: string, patch: Partial<LockerBomItem>) => {
    setConfig((prev) => ({
      ...prev,
      bomItems: prev.bomItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleUpdateBendingOp = (
    id: string,
    patch: Partial<{ partName: string; bendsPerUnit: number; runMinutesFor30: number; setupMinutesFixed: number; note: string }>
  ) => {
    setConfig((prev) => ({
      ...prev,
      bendingOps: prev.bendingOps.map((op) => (op.id === id ? { ...op, ...patch } : op)),
    }));
  };

  const handleExportCsv = () => {
    const csv = buildLockers257Csv(config, result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.quoteCode}_ShopSmart_${result.qty}Lockers.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Costeo COT-257 exportado a CSV.');
  };

  const handleExportPdf = () => {
    exportLockers257Pdf(config, result, creditDays, includeInternalPdfSheet);
    showToast(
      includeInternalPdfSheet
        ? 'PDF COT-257 descargado (Comercial + Sustento Interno).'
        : 'PDF comercial COT-257 descargado.'
    );
  };

  const handleOpenExcel = () => {
    const preset = createLockers257ExcelPreset(config, result, targetMarginPct);
    onLoadIntoExcelSheet(preset, `${config.quoteCode} (${result.qty} Lockers)`);
  };

  const handleSendToEmitter = () => {
    const item: QuotationLineItem = {
      id: `cot-257-lockers-${Date.now()}`,
      cantidad: result.qty,
      precio: result.unitPriceFinalPen,
      nombre: config.productName.toUpperCase(),
      detalle: [
        'Fabricación integral con material provisto por Estrumetal: plancha LAF 1.0 mm, detalles en LAF 0.6 mm y bisagras 1" 1/2.',
        'Procesos de guillotina, corte láser CNC, troquelado en prensa excéntrica (tarjetero y bisagras), plegado de precisión en JFY (10 componentes), armado con soldadura por punto y pulido.',
        includePaint
          ? 'Acabado con pretratamiento químico y pintura electrostática al horno color RAL 7035 Gofrado.'
          : 'Entrega en crudo sin pintura electrostática.',
        `Serie proyectada ${result.totalConfirmedSeriesQty} und (${result.qty} piloto + ${config.confirmedFutureQty} confirmadas en 2 meses). Adelanto sugerido: ${result.recommendedAdvancePct}% (${fmtPen(result.recommendedAdvancePen)}).`,
      ],
      familia: 'Lockers y Mobiliario Escolar',
    };

    onSendToDirectQuoter({
      clientName: config.clientName,
      clientRuc: config.clientRuc,
      concepto: `${config.quoteCode} — FABRICACIÓN DE ${result.qty} LOCKERS METÁLICOS PARA COLEGIO`,
      items: [item],
    });
  };

  return (
    <div className="space-y-4">
      {/* =====================================================================
          CABECERA COT-257, SIMULADOR 30 u ↔ 200 u Y ACCIONES
         ===================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                {config.quoteCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{config.clientName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">RUC {config.clientRuc}</span>
              <span aria-hidden="true">·</span>
              <span>Serie confirmada: {result.totalConfirmedSeriesQty} u ({config.baseBatchQty} piloto + {config.confirmedFutureQty} en 2 meses)</span>
            </div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100">
              Lockers Metálicos para Colegio — Cotización Piloto y Escala de Serie
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Simulador rápido Piloto 30 u vs Serie 200 u */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, qty: 30 }))}
                className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.qty === 30
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Lote Piloto (30 u)
              </button>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, qty: config.confirmedFutureQty || 200 }))}
                className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.qty === (config.confirmedFutureQty || 200)
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Simular Serie ({config.confirmedFutureQty} u)
              </button>
            </div>

            <div className="flex items-center gap-1 text-xs">
              <label className="text-slate-500 dark:text-slate-400">Cant.:</label>
              <input
                type="number"
                min={1}
                value={config.qty}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    qty: Math.max(1, Math.round(Number(e.target.value) || 30)),
                  }))
                }
                className="w-16 px-2 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={handleReset}
              title="Restaurar parámetros base COT-257"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded border border-slate-200 dark:border-slate-700 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF COT-257</span>
            </button>

            <button
              type="button"
              onClick={handleOpenExcel}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel 3 Zonas</span>
            </button>

            <button
              type="button"
              onClick={handleSendToEmitter}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Emitir Cotización PDF →</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeInternalPdfSheet}
              onChange={(e) => setIncludeInternalPdfSheet(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-sky-600"
            />
            <span>Incluir Hoja 2 interna (BOM, 10 dobleces JFY y auditoría de caja) al exportar PDF</span>
          </label>
          {toastMsg && (
            <div className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{toastMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          4 KPIs EJECUTIVOS (PRECIO · COSTO · PLANTA · LIQUIDEZ DE ARRANQUE)
         ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Precio Sugerido ({targetMarginPct}% mg · {creditDays === 0 ? 'Contado' : `Créd. ${creditDays}d`})
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-sky-600 dark:text-sky-400">
              {fmtPen(result.unitPriceFinalPen)}
            </span>
            <span className="text-xs text-slate-500">/ locker</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Lote {result.qty} u: {fmtPen(result.lotSaleNoIgvPen)} + IGV = {fmtPen(result.lotSaleWithIgvPen)}
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Costo Económico Completo vs. Piso de Caja
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {fmtPen(result.unitCostEconPen)}
            </span>
            <span className="text-xs text-emerald-700 dark:text-emerald-400">
              / Caja {fmtPen(result.unitCostCajaPen)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Lote Econ.: {fmtPen(result.totalCostEconPen)} · Util. Econ.: {fmtPen(result.profitEconPen)} ({result.marginEconPct.toFixed(1)}%)
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Carga Real de Planta ({result.qty} lockers)
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            {result.totalDirectHh.toFixed(1)} HH
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            JFY: {result.bendingTotalHours.toFixed(2)} h (incl. {result.bendingSetupHoursTotal.toFixed(2)} h setup) · Horno: {result.paintBakesEffective.toFixed(2)} hda.
          </div>
        </div>

        <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800/80 rounded-lg">
          <div className="font-sans text-xs text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Desembolso Inicial de Arranque (Caja Hoy)</span>
          </div>
          <div className="mt-1 text-xl font-bold text-amber-900 dark:text-amber-200">
            {fmtPen(result.upfrontDirectCashOutlayPen)}
          </div>
          <div className="mt-1 text-xs text-amber-800 dark:text-amber-300">
            Adelanto mín. sugerido: {result.recommendedAdvancePct}% ({fmtPen(result.recommendedAdvancePen)})
          </div>
        </div>
      </div>

      {/* =====================================================================
          BLOQUE CENTRAL (2 COLUMNAS): HABILITACIONES DE SERIE + CONTROLES OPERATIVOS
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch text-xs">
        {/* Columna Izquierda (7 cols): Electrodos Punta + Tinas Químicas PT-0201 / PT-0301 */}
        <div className="xl:col-span-7 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Habilitaciones de Arranque: Electrodos Punta + Tinas PT-0201 / PT-0301</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Separa la amortización competitiva en el precio unitario del desembolso real de caja que necesitas hoy antes de producir.
              </p>
            </div>
            <div className="font-mono text-right tabular-nums">
              <div className="text-[11px] text-slate-500">Desembolso CapEx</div>
              <div className="font-bold text-amber-700 dark:text-amber-400">
                {fmtPen(result.electrodesUpfrontPen + (includePaint ? result.tinasUpfrontPen : 0))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* 3 Electrodos Punta */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  1. Electrodos Punta (Soldadura Punto)
                </span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {fmtPen(result.electrodesUpfrontPen)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Cant. und</label>
                  <input
                    type="number"
                    min={0}
                    value={config.electrodeCount}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        electrodeCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">S/ c/u</label>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={config.electrodeUnitPricePen}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        electrodeUnitPricePen: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Serie +2m (u)</label>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={config.confirmedFutureQty}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        confirmedFutureQty: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Política de amortización</label>
                <select
                  value={config.electrodeAmortMode}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      electrodeAmortMode: e.target.value as LockerElectrodeAmortMode,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                >
                  <option value="serie_confirmada">
                    Prorrateo Serie Confirmada ({result.totalConfirmedSeriesQty} u → S/ {(result.electrodesUpfrontPen / result.totalConfirmedSeriesQty).toFixed(2)}/u)
                  </option>
                  <option value="lote_actual_100">
                    Cargar 100% al Lote Actual ({result.qty} u → S/ {(result.electrodesUpfrontPen / result.qty).toFixed(2)}/u)
                  </option>
                  <option value="personalizado">Porcentaje personalizado (%)</option>
                </select>
              </div>

              {config.electrodeAmortMode === 'personalizado' && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">% cargado a este lote:</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.electrodeCustomPct}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        electrodeCustomPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-20 px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              )}

              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] tabular-nums">
                <span className="text-slate-500 font-sans">Imputado a este lote:</span>
                <span className="font-bold text-sky-700 dark:text-sky-400">
                  {fmtPen(result.electrodesAllocatedPen)} ({fmtPen(result.electrodesAllocatedPen / result.qty)}/u)
                </span>
              </div>
            </div>

            {/* 3 Tinas Químicas PT-0201 y PT-0301 */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  2. Tinas Químicas (PT-0201 y PT-0301)
                </span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {fmtPen(result.tinasUpfrontPen)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Costo (USD)</label>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={config.tinasReactivationUsd}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        tinasReactivationUsd: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">T.C. S//USD</label>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    step={0.01}
                    value={config.exchangeRateUsdPen}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        exchangeRateUsdPen: Math.max(1, Number(e.target.value) || 3.67),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Vida (horneadas)</label>
                  <input
                    type="number"
                    min={5}
                    step={10}
                    value={config.tinasLifeBakes}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        tinasLifeBakes: Math.max(1, Math.round(Number(e.target.value) || 100)),
                      }))
                    }
                    className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Política de amortización</label>
                <select
                  value={config.tinasAmortMode}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      tinasAmortMode: e.target.value as LockerTinasAmortMode,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                >
                  <option value="vida_util_horneadas">
                    Vida útil del baño ({result.paintBakesEffective.toFixed(2)}/{config.tinasLifeBakes} horneadas)
                  </option>
                  <option value="serie_confirmada">
                    Prorrateo Serie Lockers ({result.totalConfirmedSeriesQty} u → S/ {(result.tinasUpfrontPen / result.totalConfirmedSeriesQty).toFixed(2)}/u)
                  </option>
                  <option value="lote_actual_100">
                    Cargar 100% al Piloto ({result.qty} u → S/ {(result.tinasUpfrontPen / result.qty).toFixed(2)}/u)
                  </option>
                  <option value="excluir">Excluir del precio (CapEx general planta)</option>
                </select>
              </div>

              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] tabular-nums">
                <span className="text-slate-500 font-sans">Imputado a este lote:</span>
                <span className="font-bold text-sky-700 dark:text-sky-400">
                  {fmtPen(result.tinasAllocatedPen)} ({fmtPen(result.tinasAllocatedPen / result.qty)}/u)
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
            <span>
              <strong>Nota de Tesorería:</strong> Aunque amortices las tinas y electrodos para ganar la serie de {result.totalConfirmedSeriesQty} lockers, hoy debes desembolsar{' '}
              <strong className="font-mono">{fmtPen(result.upfrontDirectCashOutlayPen)}</strong> en compras + reactivación (BOM {fmtPen(result.bomDirectTotalPen)} + O₂/Flap {fmtPen(result.totalConsumablesPen)} + Electrodos {fmtPen(result.electrodesUpfrontPen)} + Tinas {fmtPen(includePaint ? result.tinasUpfrontPen : 0)}).
            </span>
          </div>
        </div>

        {/* Columna Derecha (5 cols): Sensibilidad Láser/Horno + Comparativa 30 u vs 200 u */}
        <div className="xl:col-span-5 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3.5">
          <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
            <h4 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Decisiones Operativas y Escala (30 u vs. {config.confirmedFutureQty} u)</span>
            </h4>
          </div>

          {/* Toggle Ayudante Láser con José */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded space-y-2">
            <label className="flex items-start justify-between gap-2 cursor-pointer">
              <span className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={config.includeLaserHelper}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, includeLaserHelper: e.target.checked }))
                  }
                  className="mt-0.5 rounded border-slate-400 text-sky-600"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    Incluir 1 Ayudante con José en Láser (2 días)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Impacto exacto: +{fmtPen(result.laserHelperDeltaCajaPen)} caja / +{fmtPen(result.laserHelperDeltaEconPen)} econ. (+{fmtPen(result.laserHelperDeltaPerUnitEconPen)}/locker)
                  </span>
                </span>
              </span>
              <span className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-400 shrink-0">
                {config.includeLaserHelper ? 'ACTIVO' : 'OFF'}
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Precio balón O₂ (S/ · {config.laserOxygenCylindersFor30} bal./30u)
                </label>
                <input
                  type="number"
                  min={0}
                  step={2}
                  value={config.oxygenCylinderPricePen}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      oxygenCylinderPricePen: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-2 py-1 font-mono text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Horno Celindi ({config.paintOvenCapacityUnits} u/horneada)
                </label>
                <select
                  value={config.ovenBillingMode}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      ovenBillingMode: e.target.value as LockerOvenBillingMode,
                    }))
                  }
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                >
                  <option value="proporcional_mitad">
                    Proporcional ({result.paintBakesProportional.toFixed(2)} horneada · mitad)
                  </option>
                  <option value="horneada_completa_min">
                    Horno exclusivo (mín. {Math.max(1, Math.ceil(result.paintBakesProportional))} horneada)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Comparativa automática Piloto 30 u vs Serie 200 u */}
          {result.series200Preview && (
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded space-y-2 font-mono tabular-nums">
              <div className="font-sans flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Economía de Escala: Lote Actual vs. Serie {result.series200Preview.qty} u
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                  {result.series200Preview.savingsPerUnitEconPen > 0
                    ? `-${fmtPen(result.series200Preview.savingsPerUnitEconPen)}/u en serie`
                    : 'Base serie activa'}
                </span>
              </div>

              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-1 text-left font-sans">Métrica / Locker</th>
                    <th className="py-1 text-right">Actual ({result.qty} u)</th>
                    <th className="py-1 text-right text-sky-700 dark:text-sky-400">
                      Serie ({result.series200Preview.qty} u)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  <tr>
                    <td className="py-1 font-sans text-slate-600 dark:text-slate-300">Costo Caja / u</td>
                    <td className="py-1 text-right">{fmtPen(result.unitCostCajaPen)}</td>
                    <td className="py-1 text-right">{fmtPen(result.series200Preview.unitCostCajaPen)}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-600 dark:text-slate-300">Costo Económico / u</td>
                    <td className="py-1 text-right font-semibold">{fmtPen(result.unitCostEconPen)}</td>
                    <td className="py-1 text-right font-semibold">{fmtPen(result.series200Preview.unitCostEconPen)}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-600 dark:text-slate-300">Precio Venta ({targetMarginPct}%)</td>
                    <td className="py-1 text-right font-bold text-slate-900 dark:text-slate-100">
                      {fmtPen(result.unitPriceFinalPen)}
                    </td>
                    <td className="py-1 text-right font-bold text-sky-700 dark:text-sky-400">
                      {fmtPen(result.series200Preview.unitPriceFinalPen)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-600 dark:text-slate-300">Doblez JFY / Horneadas</td>
                    <td className="py-1 text-right">
                      {result.bendingTotalHours.toFixed(1)}h · {result.paintBakesEffective.toFixed(2)} hda
                    </td>
                    <td className="py-1 text-right">
                      {result.series200Preview.bendingTotalHours.toFixed(1)}h · {result.series200Preview.paintBakesEffective.toFixed(2)} hda
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          EDITOR TÉCNICO EN 3 PESTAÑAS (BOM · 10 DOBLECES JFY · PARÁMETROS RUTA)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'bom', label: `1. Materiales BOM (${config.bomItems.length} ítems)`, icon: Package },
                {
                  id: 'doblez_jfy',
                  label: `2. Doblez JFY Rubén (10 piezas · ${result.bendingTotalHours.toFixed(2)} h)`,
                  icon: Wrench,
                },
                { id: 'procesos_planta', label: '3. Tiempos de Guillotina, Láser, Prensa, Armado y Pintura', icon: Calculator },
              ] as Array<{ id: EditorSectionTab; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    editorTab === tab.id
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
          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
            Base de entrada: 30 und · Escalado automático ×{result.scaleFactor.toFixed(2)}
          </span>
        </div>

        <div className="p-4">
          {/* TAB 1: BOM DE MATERIALES DIRECTOS */}
          {editorTab === 'bom' && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-slate-500 dark:text-slate-400">
                  Cantidades base para <strong>30 lockers</strong> (se escalan automáticamente si cambias el lote). En modo Económico se suma Almacén 1.
                </p>
                <button
                  type="button"
                  onClick={handleAddBomItem}
                  className="px-2.5 py-1 text-xs font-medium text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Material</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2 px-2.5 text-left font-semibold">Material / Insumo</th>
                      <th className="py-2 px-2 text-left font-semibold">Unid.</th>
                      <th className="py-2 px-2 text-right font-semibold">Cant. (p/ 30 u)</th>
                      <th className="py-2 px-2 text-right font-semibold">Cant. Lote ({result.qty})</th>
                      <th className="py-2 px-2 text-right font-semibold">P. Unit. (S/)</th>
                      <th className="py-2 px-2 text-right font-semibold">Caja (S/)</th>
                      <th className="py-2 px-2.5 text-right font-semibold text-sky-700 dark:text-sky-400">Econ. (+Alm.1)</th>
                      <th className="py-2 px-2 text-center font-semibold w-9" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                    {result.bomLines.map((line) => (
                      <tr key={line.id}>
                        <td className="py-1.5 px-2.5 font-sans">
                          <input
                            type="text"
                            value={line.name}
                            onChange={(e) => handleUpdateBomItem(line.id, { name: e.target.value })}
                            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-medium"
                          />
                          {line.note && (
                            <div className="text-[11px] text-slate-500 mt-0.5">{line.note}</div>
                          )}
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={line.unit}
                            onChange={(e) => handleUpdateBomItem(line.id, { unit: e.target.value })}
                            className="w-16 px-1.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded font-sans text-slate-700 dark:text-slate-200"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            type="number"
                            step={0.25}
                            min={0}
                            value={line.qtyFor30}
                            onChange={(e) =>
                              handleUpdateBomItem(line.id, {
                                qtyFor30: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-2 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-600 dark:text-slate-300">
                          {line.scaledQty.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            type="number"
                            step={0.1}
                            min={0}
                            value={line.unitPricePen}
                            onChange={(e) =>
                              handleUpdateBomItem(line.id, {
                                unitPricePen: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-24 px-2 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-700 dark:text-slate-200">
                          {fmtPen(line.baseCostPen)}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-semibold text-sky-700 dark:text-sky-400">
                          {fmtPen(line.econCostPen)}
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveBomItem(line.id)}
                            title="Eliminar línea"
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100/80 dark:bg-slate-800/70 font-mono font-bold tabular-nums">
                      <td colSpan={5} className="py-2 px-2.5 font-sans text-slate-900 dark:text-slate-100">
                        TOTAL MATERIALES DIRECTOS BOM ({fmtPen(result.bomDirectTotalPen / result.qty)}/locker caja)
                      </td>
                      <td className="py-2 px-2 text-right text-emerald-700 dark:text-emerald-400">
                        {fmtPen(result.bomDirectTotalPen)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-sky-700 dark:text-sky-400">
                        {fmtPen(result.bomEconTotalPen)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: DESGLOSE 10 PIEZAS DE DOBLEZ JFY (RUBÉN + 10 MIN SETUP FIJO) */}
          {editorTab === 'doblez_jfy' && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                <span>
                  Estimación de <strong>Rubén Torres</strong> en <strong>Plegadora JFY</strong> para 30 lockers. Los <strong>10 min de setup</strong> por pieza permanecen fijos sin importar el tamaño del lote.
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {result.bendingRunHoursTotal.toFixed(2)} h doblado + {result.bendingSetupHoursTotal.toFixed(2)} h setup ={' '}
                  {result.bendingTotalHours.toFixed(2)} h ({result.bendingTotalBends.toLocaleString('es-PE')} dobleces)
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2 px-2.5 text-left font-semibold">Pieza / Componente</th>
                      <th className="py-2 px-2 text-right font-semibold">Dob./u</th>
                      <th className="py-2 px-2 text-right font-semibold">Min. Doblado (30u)</th>
                      <th className="py-2 px-2 text-right font-semibold">Setup Fijo (min)</th>
                      <th className="py-2 px-2 text-right font-semibold">Horas Lote ({result.qty})</th>
                      <th className="py-2 px-2 text-right font-semibold">Caja (S/)</th>
                      <th className="py-2 px-2.5 text-right font-semibold text-sky-700 dark:text-sky-400">Econ. (S/)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                    {result.bendingOps.map((op) => (
                      <tr key={op.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-1.5 px-2.5 font-sans">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{op.partName}</div>
                          {op.note && <div className="text-[11px] text-slate-500">{op.note}</div>}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            value={op.bendsPerUnit}
                            onChange={(e) =>
                              handleUpdateBendingOp(op.id, {
                                bendsPerUnit: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-14 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            step={5}
                            value={op.runMinutesFor30}
                            onChange={(e) =>
                              handleUpdateBendingOp(op.id, {
                                runMinutesFor30: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            step={5}
                            value={op.setupMinutesFixed}
                            onChange={(e) =>
                              handleUpdateBendingOp(op.id, {
                                setupMinutesFixed: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right font-semibold text-slate-900 dark:text-slate-100">
                          {op.totalHours.toFixed(2)} h
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-600 dark:text-slate-300">
                          {fmtPen(op.cajaCostPen)}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-semibold text-sky-700 dark:text-sky-400">
                          {fmtPen(op.econCostPen)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100/80 dark:bg-slate-800/70 font-mono font-bold tabular-nums">
                      <td className="py-2 px-2.5 font-sans text-slate-900 dark:text-slate-100">
                        TOTAL DOBLEZ JFY ({result.bendingOps.length} piezas)
                      </td>
                      <td className="py-2 px-2 text-right">
                        {result.bendingOps.reduce((a, o) => a + o.bendsPerUnit, 0)}/u
                      </td>
                      <td className="py-2 px-2 text-right">
                        {result.bendingRunHoursTotal.toFixed(2)} h
                      </td>
                      <td className="py-2 px-2 text-right">
                        {result.bendingSetupHoursTotal.toFixed(2)} h
                      </td>
                      <td className="py-2 px-2 text-right text-slate-900 dark:text-slate-100">
                        {result.bendingTotalHours.toFixed(2)} h
                      </td>
                      <td className="py-2 px-2 text-right text-emerald-700 dark:text-emerald-400">
                        {fmtPen(result.processRows.find((r) => r.key === 'doblez_jfy')?.cajaTotalPen || 0)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-sky-700 dark:text-sky-400">
                        {fmtPen(result.processRows.find((r) => r.key === 'doblez_jfy')?.econTotalPen || 0)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PARÁMETROS DE PROCESOS RESTANTES */}
          {editorTab === 'procesos_planta' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {/* Guillotina y Láser */}
              <div className="space-y-2.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Guillotina & Láser Juggernaut (base 30 u)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Guillotina (días)</label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.guillotineDaysFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          guillotineDaysFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Láser (días)</label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.laserDaysFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          laserDaysFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Balones O₂ (p/30u)</label>
                    <input
                      type="number"
                      min={0}
                      value={config.laserOxygenCylindersFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          laserOxygenCylindersFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Jornada (h/día)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={4}
                      max={12}
                      value={config.shiftHoursPerDay}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          shiftHoursPerDay: Math.max(4, Number(e.target.value) || 8.5),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>

              {/* Prensa Excéntrica y Soldadura Punto */}
              <div className="space-y-2.5 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-3 md:pt-0 md:pl-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Prensa Excéntrica & Soldadura Punto (30 u)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Tarjetero (h)</label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.pressTarjeteroHoursFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pressTarjeteroHoursFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Bisagras plancha (h)</label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.pressBisagrasHoursFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          pressBisagrasHoursFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Sold. Punto (días)</label>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      value={config.spotWeldDaysFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          spotWeldDaysFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Pers. Armado</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={config.spotWeldWorkers}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          spotWeldWorkers: Math.max(1, Math.round(Number(e.target.value) || 3)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>

              {/* Pulido, Pintura y Supervisión */}
              <div className="space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pl-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Pulido Flap & Pintura Celindi (30 u)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Pulido (h · 2 pers.)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.polishHoursFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          polishHoursFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Discos Flap (S/ {config.flapDiscUnitPricePen.toFixed(2)})</label>
                    <input
                      type="number"
                      min={0}
                      value={config.flapDiscsFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          flapDiscsFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Cap. Horno (lockers)</label>
                    <input
                      type="number"
                      min={1}
                      value={config.paintOvenCapacityUnits}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          paintOvenCapacityUnits: Math.max(1, Math.round(Number(e.target.value) || 60)),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">MO Pintor (h p/30u)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={config.paintLaborHoursFor30}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          paintLaborHoursFor30: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1.5 font-mono text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 cursor-pointer pt-1 text-[11px] text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={config.includeSupervisionMoi}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, includeSupervisionMoi: e.target.checked }))
                    }
                    className="rounded border-slate-400 text-sky-600"
                  />
                  <span>Incluir Supervisión MOI ({config.supervisionWorkDays} d · {config.supervisionDedicationPct}%)</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          MATRIZ CONSOLIDADA DE COSTOS (BOM + 7 PROCESOS + MOI + HABILITACIONES)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Matriz de Costeo Completo {config.quoteCode} (Piso de Caja vs. Costo Económico)</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Incluye posesión real de máquinas (Durma, Juggernaut, Prensa, JFY, Punto), Almacén 1, Alquiler VES y Horno Celindi ({result.paintBakesEffective.toFixed(2)} horneada).
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Total HH: {result.totalDirectHh.toFixed(2)} h · Máquinas: {result.totalMachineHours.toFixed(2)} h
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 px-3 text-left font-semibold">Paso</th>
                <th className="py-2 px-3 text-left font-semibold">Rubro / Proceso de Planta</th>
                <th className="py-2 px-2 text-right font-semibold">HH</th>
                <th className="py-2 px-2 text-right font-semibold">Máq. h</th>
                <th className="py-2 px-2 text-right font-semibold">MO / Cons.</th>
                <th className="py-2 px-2 text-right font-semibold">Posesión</th>
                <th className="py-2 px-2 text-right font-semibold">Alq. VES</th>
                <th className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                  Total Caja
                </th>
                <th className="py-2 px-3 text-right font-semibold text-sky-700 dark:text-sky-400">
                  Total Econ.
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {/* Fila consolidada BOM */}
              <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td className="py-2 px-3 text-slate-500 font-semibold">BOM</td>
                <td className="py-2 px-3 font-sans">
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    Materiales Directos (LAF 1.0mm, 0.6mm, Bisagras 1&quot;1/2, RAL 7035 Gofrado)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {result.bomLines.length} ítems · {fmtPen(result.bomDirectTotalPen / result.qty)}/locker caja + Almacén 1 ({fmtPen(result.bomAlmacen1Pen)})
                  </div>
                </td>
                <td className="py-2 px-2 text-right text-slate-400">—</td>
                <td className="py-2 px-2 text-right text-slate-400">—</td>
                <td className="py-2 px-2 text-right text-slate-700 dark:text-slate-200">
                  {fmtPen(result.bomDirectTotalPen)}
                </td>
                <td className="py-2 px-2 text-right text-slate-400">—</td>
                <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                  {fmtPen(result.bomAlmacen1Pen)}
                </td>
                <td className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                  {fmtPen(result.bomDirectTotalPen)}
                </td>
                <td className="py-2 px-3 text-right font-semibold text-sky-700 dark:text-sky-400">
                  {fmtPen(result.bomEconTotalPen)}
                </td>
              </tr>

              {/* 7 Procesos + MOI + Habilitaciones */}
              {result.processRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2 px-3 text-slate-500 font-semibold">{row.stepNumber}</td>
                  <td className="py-2 px-3 font-sans">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{row.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.responsible} · {row.detailNote}
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                    {row.hhTotal > 0 ? row.hhTotal.toFixed(2) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                    {row.machineHours > 0 ? row.machineHours.toFixed(2) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                    {fmtPen(row.laborCajaPen + row.machineOpCajaPen + row.consumablesPen)}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                    {row.machinePosesionPen > 0 ? fmtPen(row.machinePosesionPen) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                    {row.plantRentPen > 0 ? fmtPen(row.plantRentPen) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                    {fmtPen(row.cajaTotalPen)}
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
                  TOTAL LOTE {config.quoteCode} ({result.qty} LOCKERS)
                </td>
                <td className="py-2.5 px-2 text-right">{result.totalDirectHh.toFixed(2)}</td>
                <td className="py-2.5 px-2 text-right">{result.totalMachineHours.toFixed(2)}</td>
                <td colSpan={3} className="py-2.5 px-2 text-right text-[11px] font-normal text-slate-500">
                  Base activa: {costMode === 'caja' ? 'Piso de Caja' : 'Económico VES'}
                </td>
                <td className="py-2.5 px-2.5 text-right text-emerald-700 dark:text-emerald-400">
                  {fmtPen(result.totalCostCajaPen)}
                </td>
                <td className="py-2.5 px-3 text-right text-sky-700 dark:text-sky-400">
                  {fmtPen(result.totalCostEconPen)}
                </td>
              </tr>
              <tr className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                <td colSpan={7} className="py-2 px-3 font-sans font-semibold">
                  COSTO UNITARIO POR LOCKER ({result.qty} u) · VENTA SUGERIDA: {fmtPen(result.unitPriceFinalPen)} + IGV
                </td>
                <td className="py-2 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                  {fmtPen(result.unitCostCajaPen)}/u
                </td>
                <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {fmtPen(result.unitCostEconPen)}/u
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ShopSmartLockers257View;
