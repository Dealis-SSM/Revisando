import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Download,
  FileSpreadsheet,
  Flame,
  Layers,
  RotateCcw,
  Send,
  Sliders,
  Wrench,
} from 'lucide-react';
import {
  CelindiParamPintura,
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
  EstrumetalMaquina,
  EstrumetalParametros,
} from '../utils/gristDataLoader';
import { ExcelCostSheetConfig } from '../utils/excelProductionCosting';
import { QuotationLineItem } from '../utils/quotationSkillEngine';
import {
  buildLockerCot257ExcelPreset,
  buildLockerCot257QuoterPayload,
  createDefaultLockerCot257Config,
  evaluateLockerCot257,
  fmtPen0,
  fmtPen2,
  LockerCot257Config,
  LockerCot257ScenarioId,
  round2,
} from '../utils/lockerCot257Engine';
import { downloadLockerCot257Pdf } from '../utils/lockerCot257Pdf';

interface LockerCot257ViewProps {
  parametrosPlanta?: EstrumetalParametros;
  paramPintura?: CelindiParamPintura;
  maquinas?: EstrumetalMaquina[];
  onLoadIntoExcelSheet: (preset: ExcelCostSheetConfig, label: string) => void;
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

type DetailTab = 'resumen' | 'procesos' | 'jfy' | 'materiales';

export const LockerCot257View: React.FC<LockerCot257ViewProps> = ({
  parametrosPlanta = DEFAULT_PARAMETROS_ESTRUMETAL,
  paramPintura = DEFAULT_PARAM_PINTURA,
  maquinas = [],
  onLoadIntoExcelSheet,
  onSendToDirectQuoter,
}) => {
  const [config, setConfig] = useState<LockerCot257Config>(() =>
    createDefaultLockerCot257Config(parametrosPlanta, paramPintura)
  );
  const [detailTab, setDetailTab] = useState<DetailTab>('resumen');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const evalRes = useMemo(
    () => evaluateLockerCot257(config, parametrosPlanta, paramPintura, maquinas),
    [config, parametrosPlanta, paramPintura, maquinas]
  );

  const { active, piloto30, serie200, programa230, investments, rates, laserHelperDelta } = evalRes;

  const updateConfig = <K extends keyof LockerCot257Config>(
    key: K,
    value: LockerCot257Config[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleUpdateJfyPart = (
    partId: string,
    field: 'runHoursBase30' | 'setupMinutes',
    value: number
  ) => {
    setConfig((prev) => ({
      ...prev,
      jfyParts: prev.jfyParts.map((p) =>
        p.id === partId ? { ...p, [field]: Math.max(0, value) } : p
      ),
    }));
  };

  const handleUpdateBomItem = (
    itemId: string,
    field: 'qtyBase30' | 'unitPriceSinIgvPen',
    value: number
  ) => {
    setConfig((prev) => ({
      ...prev,
      bomItems: prev.bomItems.map((b) =>
        b.id === itemId ? { ...b, [field]: Math.max(0, value) } : b
      ),
    }));
  };

  const handleReset = () => {
    setConfig(createDefaultLockerCot257Config(parametrosPlanta, paramPintura));
    setFeedbackMsg('Parámetros originales de COT-257-2026 restablecidos (30 piloto + 200 confirmados).');
  };

  const handleDownloadPdf = () => {
    const out = downloadLockerCot257Pdf(evalRes);
    setFeedbackMsg(`PDF generado: ${out.filename} (${out.pageCount} páginas A4).`);
  };

  const handleSendToExcel = () => {
    const preset = buildLockerCot257ExcelPreset(evalRes);
    onLoadIntoExcelSheet(preset, `${config.quoteCode} (${active.label})`);
  };

  const handleSendToQuoter = () => {
    const payload = buildLockerCot257QuoterPayload(evalRes);
    onSendToDirectQuoter(payload);
  };

  const scenarioOptions: Array<{ id: LockerCot257ScenarioId; label: string; sub: string }> = [
    { id: 'piloto_30', label: `Piloto ${config.pilotQty} und`, sub: 'Prueba inicial' },
    { id: 'serie_200', label: `Serie ${config.confirmedFollowUpQty} und`, sub: '+2 meses' },
    {
      id: 'programa_230',
      label: `Programa ${config.pilotQty + config.confirmedFollowUpQty} und`,
      sub: 'Total 2 corridas',
    },
  ];

  const marginPresets = [20, 25, 30, 35, 40];

  const costBreakdownRows = [
    {
      label: 'Materiales Directos (BOM s/IGV)',
      caja: active.materialsCajaPen,
      econ: active.materialsEconPen,
      note: config.incluirRecargoAlmacen1
        ? `+${(rates.recargoAlmacen1Pct * 100).toFixed(1)}% custodia Almacén 1 VES`
        : 'Sin recargo Almacén 1',
    },
    {
      label: 'Consumibles (Oxígeno O₂ + Discos Flap)',
      caja: active.totalConsumablesPen,
      econ: active.totalConsumablesPen,
      note: `${round2(config.laserBalonesO2Base30 * (active.qty / 30))} balones O₂ · ${round2(config.pulidoDiscosFlapBase30 * (active.qty / 30))} discos flap`,
    },
    {
      label: 'Mano de Obra Directa (7 Etapas)',
      caja: active.totalLaborPen,
      econ: active.totalLaborPen,
      note: `${active.totalDirectHh.toFixed(1)} HH totales`,
    },
    {
      label: 'Uso de Máquinas + Horno Celindi',
      caja: active.totalMachineCajaPen,
      econ: round2(active.totalMachineCajaPen + active.totalMachinePosesionPen + active.alquilerPinturaEconPen),
      note: `Op. Caja + Posesión Grist (${fmtPen2(active.totalMachinePosesionPen)}) + Alq. Pintura (${fmtPen2(active.alquilerPinturaEconPen)})`,
    },
    {
      label: 'Indirectos Limpios + Alquiler Planta VES',
      caja: active.indirectosCajaPen,
      econ: round2(active.indirectosCajaPen + active.alquilerPlantaMetalEconPen),
      note: `Ind. S/ ${rates.indirectosLimpiosHh.toFixed(2)}/HH + Alq. VES S/ ${rates.alquilerPlantaMetalHh.toFixed(2)}/HH`,
    },
    {
      label: 'Amortización Electrodos + Químicos Tinas',
      caja: round2(active.electrodosAmortPen + active.tinasQuimicosAmortPen),
      econ: round2(active.electrodosAmortPen + active.tinasQuimicosAmortPen),
      note: `Electrodos ${fmtPen2(active.electrodosAmortPen)} + Tinas PT-0201/0301 ${fmtPen2(active.tinasQuimicosAmortPen)}`,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Header & Primary Actions */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-sky-700 dark:text-sky-400 font-semibold">
              <span>{config.quoteCode}</span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span>{config.clientName}</span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-500 dark:text-slate-400 font-sans font-normal">
                Todos los insumos base SIN IGV · Capacidad horno {config.lockersPorHorneadaCompleta} lockers/horneada
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {config.projectTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="cot257-download-pdf"
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF A4 (2 pág.)</span>
            </button>
            <button
              type="button"
              data-testid="cot257-send-excel"
              onClick={handleSendToExcel}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Abrir en Hoja Excel</span>
            </button>
            <button
              type="button"
              data-testid="cot257-send-quoter"
              onClick={handleSendToQuoter}
              className="px-3 py-1.5 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enviar a Cotizador PDF</span>
            </button>
          </div>
        </div>

        {/* Scenario Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {scenarioOptions.map((opt) => {
              const isActive = config.activeScenario === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`cot257-scenario-${opt.id}`}
                  onClick={() => updateConfig('activeScenario', opt.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`ml-1.5 text-[11px] font-normal ${isActive ? 'text-sky-100' : 'text-slate-400'}`}>
                    ({opt.sub})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums whitespace-nowrap">
              Láser: <strong className="text-slate-800 dark:text-slate-200">{config.incluirAyudanteLaser ? 'José + Ayudante' : 'Solo José'}</strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              Horno: <strong className="text-slate-800 dark:text-slate-200">{active.bakesUsed} horn.</strong>
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 whitespace-nowrap cursor-pointer"
              title="Restablecer valores por defecto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restablecer</span>
            </button>
          </div>
        </div>
      </div>

      {feedbackMsg && (
        <div className="px-3.5 py-2 bg-sky-500/10 border border-sky-500/30 rounded text-xs text-sky-900 dark:text-sky-200 flex items-center justify-between gap-2">
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-sky-700 dark:text-sky-300 hover:underline font-medium shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-lg min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Precio Sugerido s/IGV ({Math.round(config.margenObjetivoEconomicoPct * 100)}% Econ.)
          </div>
          <div
            data-testid="cot257-kpi-unit-price"
            className="mt-1 font-mono tabular-nums text-xl font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap"
          >
            {fmtPen2(active.recommendedUnitSinIgvPen)} <span className="text-xs font-normal text-slate-400">/u</span>
          </div>
          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap">Lote {active.qty} u: <strong>{fmtPen2(active.recommendedSubtotalSinIgvPen)}</strong></span>
            <span className="text-slate-400">·</span>
            <span className="whitespace-nowrap">c/IGV {fmtPen2(active.recommendedTotalConIgvPen)}</span>
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Costo Unitario Económico VES
          </div>
          <div
            data-testid="cot257-kpi-unit-econ"
            className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            {fmtPen2(active.unitEconPen)} <span className="text-xs font-normal text-slate-400">/u</span>
          </div>
          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap">Caja: <strong>{fmtPen2(active.unitCajaPen)}</strong>/u</span>
            <span className="text-slate-400">·</span>
            <span className="whitespace-nowrap">Util. Econ.: <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{fmtPen0(active.recommendedProfitEconPen)}</span></span>
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Carga Planta · Cuello JFY (Rubén)
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {active.totalDirectHh.toFixed(1)} <span className="text-xs font-normal text-slate-400">HH</span>
          </div>
          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap">JFY: <strong>{active.jfyTotalHours.toFixed(2)} h</strong> ({active.jfyDaysEquiv.toFixed(2)} d)</span>
            <span className="text-slate-400">·</span>
            <span className="whitespace-nowrap">Horno: <strong>{active.bakesUsed}</strong> horn.</span>
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-800/80 rounded-lg min-w-0">
          <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Tesorería Día 1 (Capex + Piloto)</span>
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
            {fmtPen0(investments.day1CashRequiredPen)}
          </div>
          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap">Capex {fmtPen0(investments.capexUpfrontTotalPen)}</span>
            <span className="text-slate-400">·</span>
            <span className="whitespace-nowrap">Amort. lote: <strong>{fmtPen2(active.electrodosAmortPen + active.tinasQuimicosAmortPen)}</strong></span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Controls & Live Simulators */}
        <div className="lg:col-span-4 space-y-3">
          {/* Operational Toggles */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                Controles de Planta y Simulación
              </h3>
            </div>

            {/* Laser Helper Toggle (User specifically requested ON by default with selector to remove) */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    Ayudante en Corte Láser (2 días)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    José + 1 ayudante (S/ {rates.ayudanteCha.toFixed(2)}/h)
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="cot257-toggle-laser-helper"
                  onClick={() => updateConfig('incluirAyudanteLaser', !config.incluirAyudanteLaser)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    config.incluirAyudanteLaser
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {config.incluirAyudanteLaser ? 'ACTIVADO' : 'SIN AYUDANTE'}
                </button>
              </div>
              <div className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
                Impacto ayudante ({active.qty} u): {laserHelperDelta.hhSavedWhenOff.toFixed(1)} HH · {fmtPen2(laserHelperDelta.econSavedWhenOff)} ({fmtPen2(laserHelperDelta.unitEconDeltaPen)}/locker)
              </div>

              <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-300">Tarifa José Láser:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateConfig('joseLaserChaMode', 'grist_jose')}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                      config.joseLaserChaMode === 'grist_jose'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    S/ {config.joseLaserCustomCha.toFixed(2)}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig('joseLaserChaMode', 'especialista_laser')}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                      config.joseLaserChaMode === 'especialista_laser'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Esp. S/ {rates.alexanderCha.toFixed(2)}
                  </button>
                </div>
              </div>
            </div>

            {/* Celindi Half-Bake Toggle */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    Horno Celindi ({config.lockersPorHorneadaCompleta} lockers/horn.)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    30 lockers = {config.horneadaCompartida ? '0.5 horneada compartida' : '1.0 horneada dedicada'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="cot257-toggle-half-bake"
                  onClick={() => updateConfig('horneadaCompartida', !config.horneadaCompartida)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    config.horneadaCompartida
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                  }`}
                >
                  {config.horneadaCompartida ? '0.5 COMPARTIDA' : '1.0 DEDICADA'}
                </button>
              </div>
            </div>

            {/* Margin Target */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-800 dark:text-slate-200">
                  Margen Objetivo Económico VES
                </label>
                <span className="font-mono tabular-nums font-bold text-sky-700 dark:text-sky-400">
                  {Math.round(config.margenObjetivoEconomicoPct * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {marginPresets.map((pct) => {
                  const selected = Math.round(config.margenObjetivoEconomicoPct * 100) === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => updateConfig('margenObjetivoEconomicoPct', pct / 100)}
                      className={`py-1 rounded font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Almacén 1 toggle */}
            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">
                Incluir custodia Almacén 1 VES (+8.0% en Econ.)
              </span>
              <input
                type="checkbox"
                checked={config.incluirRecargoAlmacen1}
                onChange={(e) => updateConfig('incluirRecargoAlmacen1', e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
            </label>
          </div>

          {/* Capex & Amortization Parameters */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3 text-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                Inversiones y Amortización (s/IGV)
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Electrodos Punta (und)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={config.electrodosQty}
                  onChange={(e) => updateConfig('electrodosQty', Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Precio Electrodo (S/)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={config.electrodoPrecioSinIgvPen}
                  onChange={(e) =>
                    updateConfig('electrodoPrecioSinIgvPen', Math.max(0, Number(e.target.value)))
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Amortizar Electrodos en (lockers totales)
                </label>
                <input
                  type="number"
                  min={1}
                  step={10}
                  value={config.electrodosAmortizarEnLockers}
                  onChange={(e) =>
                    updateConfig('electrodosAmortizarEnLockers', Math.max(1, Number(e.target.value)))
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
                <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  Total {fmtPen2(investments.electrodosTotalSinIgvPen)} → <strong>{fmtPen2(investments.electrodosAmortUnitPen)}/locker</strong>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Tinas PT-0201/0301 (US$)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={config.tinasQuimicosUsdSinIgv}
                  onChange={(e) =>
                    updateConfig('tinasQuimicosUsdSinIgv', Math.max(0, Number(e.target.value)))
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Tipo de Cambio (PEN/USD)
                </label>
                <input
                  type="number"
                  min={1}
                  step={0.01}
                  value={config.tipoCambioUsd}
                  onChange={(e) =>
                    updateConfig('tipoCambioUsd', Math.max(1, Number(e.target.value)))
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Horneadas Anuales Celindi (base amortización)
                </label>
                <input
                  type="number"
                  min={12}
                  step={12}
                  value={config.horneadasAnualesCelindi}
                  onChange={(e) =>
                    updateConfig('horneadasAnualesCelindi', Math.max(1, Number(e.target.value)))
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono tabular-nums text-xs"
                />
                <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  Total {fmtPen2(investments.tinasTotalPenSinIgv)} → <strong>{fmtPen2(investments.tinasAmortPerBakePen)}/horneada</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Audit Workspace with 4 Sub-tabs */}
        <div className="lg:col-span-8 space-y-3">
          {/* Sub-tab Navigation */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {[
              { id: 'resumen' as const, label: 'Resumen y Márgenes', icon: Layers },
              { id: 'procesos' as const, label: 'Ruta 7 Procesos', icon: Wrench },
              { id: 'jfy' as const, label: 'Doblez JFY (10 Piezas)', icon: Sliders },
              { id: 'materiales' as const, label: 'Materiales (BOM) y Caja Día 1', icon: Box },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = detailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`cot257-subtab-${tab.id}`}
                  onClick={() => setDetailTab(tab.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: RESUMEN EJECUTIVO, COMPARATIVA 30 VS 200 Y MARGENES */}
          {detailTab === 'resumen' && (
            <div className="space-y-3">
              {/* Pilot 30 vs Serie 200 vs Programa 230 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Comparativa: Piloto 30 und vs. Serie Confirmada 200 und vs. Programa 230 und
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    Dilución de setup JFY ({piloto30.jfySetupHours.toFixed(2)} h fijas)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Escenario</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Cant.</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Horno</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">HH Planta</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Caja/u</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Econ. VES/u</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">P. Venta s/IGV</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Total s/IGV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                      {[piloto30, serie200, programa230].map((sc) => {
                        const isCur = sc.scenarioId === active.scenarioId;
                        return (
                          <tr
                            key={sc.scenarioId}
                            onClick={() => updateConfig('activeScenario', sc.scenarioId)}
                            className={`cursor-pointer transition-colors ${
                              isCur
                                ? 'bg-sky-50/80 dark:bg-sky-950/30 font-semibold'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="px-3 py-2 font-sans text-slate-900 dark:text-slate-100">
                              {sc.label}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">{sc.qty}</td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">{sc.bakesUsed.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">{sc.totalDirectHh.toFixed(1)} h</td>
                            <td className="px-3 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                              {fmtPen2(sc.unitCajaPen)}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap text-slate-900 dark:text-slate-100 font-semibold">
                              {fmtPen2(sc.unitEconPen)}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400 font-bold">
                              {fmtPen2(sc.recommendedUnitSinIgvPen)}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap text-slate-900 dark:text-slate-100 font-bold">
                              {fmtPen2(sc.recommendedSubtotalSinIgvPen)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Margin Matrix */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Escalera de Precios y Márgenes — {active.label}
                  </h3>
                  <span className="text-[11px] text-slate-500">Clic en una fila para adoptar el margen</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Nivel Comercial</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Unit. s/IGV</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Total s/IGV</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Total c/IGV</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Util. Caja</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Util. Econ. VES</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                      {active.tiers.map((t) => (
                        <tr
                          key={t.id}
                          onClick={() => updateConfig('margenObjetivoEconomicoPct', t.targetEconMarginPct / 100)}
                          className={`cursor-pointer transition-colors ${
                            t.isSelectedTarget
                              ? 'bg-sky-50/80 dark:bg-sky-950/30 font-semibold'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="px-3 py-2 font-sans">
                            <div className="text-slate-900 dark:text-slate-100 font-semibold">{t.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                              {t.subtitle}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400 font-bold">
                            {fmtPen2(t.unitPriceSinIgvPen)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            {fmtPen2(t.lotSubtotalSinIgvPen)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-slate-500 dark:text-slate-400">
                            {fmtPen2(t.lotTotalConIgvPen)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            {fmtPen0(t.profitCajaPen)} ({t.profitCajaPct.toFixed(1)}%)
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-emerald-700 dark:text-emerald-400 font-bold">
                            {fmtPen0(t.profitEconPen)} ({t.profitEconPct.toFixed(1)}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cost Waterfall Summary */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Estructura de Costo del Lote ({active.qty} und · Caja vs. Económico VES)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Rubro</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Caja Lote</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Econ. Lote</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Econ. / u</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                      {costBreakdownRows.map((row) => (
                        <tr key={row.label}>
                          <td className="px-3 py-2 font-sans">
                            <div className="text-slate-900 dark:text-slate-100 font-medium">{row.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.note}</div>
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {fmtPen2(row.caja)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100">
                            {fmtPen2(row.econ)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {fmtPen2(row.econ / active.qty)}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-slate-500">
                            {((row.econ / Math.max(1, active.totalEconPen)) * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold">
                        <td className="px-3 py-2 font-sans text-slate-900 dark:text-slate-100">
                          TOTAL COSTO ({active.qty} LOCKERS)
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">{fmtPen2(active.totalCajaPen)}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                          {fmtPen2(active.totalEconPen)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                          {fmtPen2(active.unitEconPen)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">100.0%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: RUTA 7 PROCESOS */}
          {detailTab === 'procesos' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Ruta Industrial de 7 Procesos — {active.label}
                  </h3>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tarifas reales de máquinas Grist (Operación + Posesión) y planilla Estrumetal
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span>O₂ (balones / 30u):</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={config.laserBalonesO2Base30}
                      onChange={(e) =>
                        updateConfig('laserBalonesO2Base30', Math.max(0, Number(e.target.value)))
                      }
                      className="w-14 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono text-right"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span>Flap (u / 30u):</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={config.pulidoDiscosFlapBase30}
                      onChange={(e) =>
                        updateConfig('pulidoDiscosFlapBase30', Math.max(0, Number(e.target.value)))
                      }
                      className="w-14 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono text-right"
                    />
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-center px-2.5 py-2 font-semibold">#</th>
                      <th className="text-left px-3 py-2 font-semibold">Proceso / Equipo</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">H. Máq.</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">HH</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">MOD + Cons.</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Caja</th>
                      <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Econ. VES</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                    {active.stages.map((st) => (
                      <tr key={st.id}>
                        <td className="px-2.5 py-2 text-center font-bold text-slate-400">{st.stepNumber}</td>
                        <td className="px-3 py-2 font-sans">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{st.stage}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {st.crewLabel} · {st.note}
                          </div>
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {st.machineHours > 0 ? `${st.machineHours.toFixed(1)} h` : '—'}
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap font-semibold">
                          {st.laborHh.toFixed(1)} h
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {fmtPen2(st.laborPen + st.consumablesPen)}
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap">
                          {fmtPen2(st.totalCajaPen)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap font-bold text-slate-900 dark:text-slate-100">
                          {fmtPen2(st.totalEconPen)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold">
                      <td className="px-2.5 py-2 text-center">—</td>
                      <td className="px-3 py-2 font-sans text-slate-900 dark:text-slate-100">
                        TOTAL CONVERSIÓN DIRECTA (7 PROCESOS)
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {active.totalMachineHours.toFixed(1)} h
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {active.totalDirectHh.toFixed(1)} h
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {fmtPen2(active.totalLaborPen + active.totalConsumablesPen)}
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {fmtPen2(active.stages.reduce((s, x) => s + x.totalCajaPen, 0))}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                        {fmtPen2(active.stages.reduce((s, x) => s + x.totalEconPen, 0))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: DOBLEZ JFY — 10 PIEZAS (SOLO RUBEN) */}
          {detailTab === 'jfy' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Desglose Doblez CNC JFY — Solo Rubén Torres (10 Piezas)
                  </h3>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cada operación tiene 10 min de setup fijo sin importar el tamaño del lote · Tarifa JFY: Op S/ {rates.machines.jfy.op.toFixed(2)} + Pos S/ {rates.machines.jfy.pos.toFixed(2)}/h + Rubén S/ {rates.rubenCha.toFixed(2)}/h
                  </div>
                </div>
                <div className="font-mono tabular-nums text-xs font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                  {active.jfyRunHours.toFixed(2)} h corrida + {active.jfySetupHours.toFixed(2)} h setup = {active.jfyTotalHours.toFixed(2)} h ({active.jfyDaysEquiv.toFixed(2)} d)
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-center px-2.5 py-2 font-semibold">#</th>
                      <th className="text-left px-3 py-2 font-semibold">Pieza</th>
                      <th className="text-center px-2 py-2 font-semibold whitespace-nowrap">Dob.</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Setup (min)</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Base 30u (h)</th>
                      <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Total {active.qty}u</th>
                      <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Costo Econ. JFY</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                    {active.jfyParts.map((part, idx) => {
                      const rawPart = config.jfyParts.find((x) => x.id === part.id)!;
                      return (
                        <tr key={part.id}>
                          <td className="px-2.5 py-1.5 text-center text-slate-400">{idx + 1}</td>
                          <td className="px-3 py-1.5 font-sans">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{part.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{part.note}</div>
                          </td>
                          <td className="px-2 py-1.5 text-center text-slate-600 dark:text-slate-300">
                            {part.bendsPerPiece !== null ? `${part.bendsPerPiece}` : '—'}
                          </td>
                          <td className="px-2.5 py-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={rawPart.setupMinutes}
                              onChange={(e) =>
                                handleUpdateJfyPart(part.id, 'setupMinutes', Number(e.target.value))
                              }
                              className="w-14 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right font-mono text-xs"
                            />
                          </td>
                          <td className="px-2.5 py-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              step={0.1}
                              value={round2(rawPart.runHoursBase30)}
                              onChange={(e) =>
                                handleUpdateJfyPart(part.id, 'runHoursBase30', Number(e.target.value))
                              }
                              className="w-16 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right font-mono text-xs"
                            />
                          </td>
                          <td className="px-2.5 py-1.5 text-right whitespace-nowrap font-semibold">
                            {part.totalHours.toFixed(2)} h
                          </td>
                          <td className="px-3 py-1.5 text-right whitespace-nowrap font-bold text-slate-900 dark:text-slate-100">
                            {fmtPen2(part.totalEconPen)}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold">
                      <td className="px-2.5 py-2 text-center">—</td>
                      <td className="px-3 py-2 font-sans text-slate-900 dark:text-slate-100">
                        TOTAL PLEGADORA JFY (10 PIEZAS · {active.lotRunsCount} CORRIDA{active.lotRunsCount > 1 ? 'S' : ''})
                      </td>
                      <td className="px-2 py-2 text-center">37+</td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {active.jfySetupHours.toFixed(2)} h
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">
                        {piloto30.jfyRunHours.toFixed(2)} h
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                        {active.jfyTotalHours.toFixed(2)} h
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                        {fmtPen2(active.jfyParts.reduce((s, p) => s + p.totalEconPen, 0))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 4: MATERIALES (BOM s/IGV) Y TESORERIA DIA 1 */}
          {detailTab === 'materiales' && (
            <div className="space-y-3">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Materiales Directos (Todos los precios SIN IGV)
                  </h3>
                  <span className="font-mono text-xs text-slate-500">
                    Escenario: {active.qty} lockers
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Material</th>
                        <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Cant. / 30u</th>
                        <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">P. Unit s/IGV</th>
                        <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Cant. {active.qty}u</th>
                        <th className="text-right px-2.5 py-2 font-semibold whitespace-nowrap">Subt. Caja</th>
                        <th className="text-right px-3 py-2 font-semibold whitespace-nowrap">Total Econ.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                      {active.bomLines.map((b) => {
                        const raw = config.bomItems.find((x) => x.id === b.id)!;
                        return (
                          <tr key={b.id}>
                            <td className="px-3 py-2 font-sans">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">{b.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">{b.note}</div>
                            </td>
                            <td className="px-2.5 py-2 text-right">
                              <input
                                type="number"
                                min={0}
                                step={0.25}
                                value={raw.qtyBase30}
                                onChange={(e) =>
                                  handleUpdateBomItem(b.id, 'qtyBase30', Number(e.target.value))
                                }
                                className="w-16 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right font-mono text-xs"
                              />
                            </td>
                            <td className="px-2.5 py-2 text-right">
                              <input
                                type="number"
                                min={0}
                                step={0.1}
                                value={raw.unitPriceSinIgvPen}
                                onChange={(e) =>
                                  handleUpdateBomItem(b.id, 'unitPriceSinIgvPen', Number(e.target.value))
                                }
                                className="w-20 px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right font-mono text-xs"
                              />
                            </td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap text-slate-600 dark:text-slate-300">
                              {b.qtyLot.toFixed(2)} {b.unitLabel}
                            </td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap">
                              {fmtPen2(b.subtotalCajaPen)}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap font-bold text-slate-900 dark:text-slate-100">
                              {fmtPen2(b.subtotalEconPen)}
                            </td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold">
                        <td colSpan={4} className="px-3 py-2 font-sans text-slate-900 dark:text-slate-100">
                          TOTAL MATERIALES DIRECTOS ({active.qty} UND · {fmtPen2(active.materialsCajaPen / active.qty)}/u Caja)
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap">
                          {fmtPen2(active.materialsCajaPen)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap text-sky-700 dark:text-sky-400">
                          {fmtPen2(active.materialsEconPen)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Day-1 Cashflow vs Amortization Audit */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-800/80 rounded-lg space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Control de Tesorería Día 1 vs. Costo Amortizado</span>
                  </h3>
                  <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                    Venta piloto cubre {investments.pilotRevenueRecoversPctOfDay1.toFixed(1)}% del desembolso Día 1
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 font-mono tabular-nums">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded">
                    <div className="font-sans text-[11px] text-slate-500">3 Electrodos Punta (s/IGV)</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {fmtPen2(investments.electrodosTotalSinIgvPen)}
                    </div>
                    <div className="font-sans text-[11px] text-slate-500 mt-0.5">
                      Amortizado en {config.electrodosAmortizarEnLockers} u = {fmtPen2(investments.electrodosAmortUnitPen)}/u
                    </div>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded">
                    <div className="font-sans text-[11px] text-slate-500">Tinas PT-0201 y PT-0301</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {fmtPen2(investments.tinasTotalPenSinIgv)} (US$ {investments.tinasTotalUsdSinIgv.toLocaleString('en-US')})
                    </div>
                    <div className="font-sans text-[11px] text-slate-500 mt-0.5">
                      {config.horneadasAnualesCelindi} horn./año = {fmtPen2(investments.tinasAmortPerBakePen)}/horn.
                    </div>
                  </div>
                  <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800 rounded">
                    <div className="font-sans text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                      Caja Total Día 1 (Capex + Piloto)
                    </div>
                    <div className="text-sm font-bold text-amber-800 dark:text-amber-300 mt-0.5">
                      {fmtPen2(investments.day1CashRequiredPen)}
                    </div>
                    <div className="font-sans text-[11px] text-amber-700/90 dark:text-amber-400/90 mt-0.5">
                      Compras piloto: {fmtPen2(investments.pilotDirectPurchasesPen)} (Mat.+O₂+Flap)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
