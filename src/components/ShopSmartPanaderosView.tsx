import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  Flame,
  Send,
  ShieldAlert,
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
  Contrato003ClientTubesConfig,
  Contrato003ExpressConfig,
  Contrato003PlanMode,
  DEFAULT_CLIENT_TUBES_003_CONFIG,
  DEFAULT_EXPRESS_003_CONFIG,
  DEFAULT_SUPERVISION_002,
  DEFAULT_SUPERVISION_003,
  PanaderoContractSummary,
  PanaderoSupervisionConfig,
  PanaderoSupervisionShiftMode,
  createShopSmart002ExcelPreset,
  createShopSmart003ExcelPreset,
  evaluateContrato002Panaderos,
  evaluateContrato003Panaderos,
  evaluatePanaderosGanttSchedule,
} from '../utils/shopSmartPanaderosEngine';
import { ShopSmartPlanBExpressPanel } from './ShopSmartPlanBExpressPanel';
import { ShopSmartClientTubesPanel } from './ShopSmartClientTubesPanel';
import { ShopSmartDossierModal } from './ShopSmartDossierModal';
import { ShopSmartLockers257View } from './ShopSmartLockers257View';

interface ShopSmartPanaderosViewProps {
  parametrosPlanta: EstrumetalParametros;
  paramPintura: CelindiParamPintura;
  maquinas: EstrumetalMaquina[];
  onLoadIntoExcelSheet: (config: ExcelCostSheetConfig, label: string) => void;
  onSendToDirectQuoter: (payload: {
    clientName: string;
    clientRuc: string;
    concepto: string;
    items: QuotationLineItem[];
  }) => void;
}

const TASK_BAR_CLASSES: Record<string, string> = {
  oficina: 'bg-slate-500 text-white',
  corte: 'bg-sky-600 text-white',
  laser: 'bg-indigo-600 text-white',
  armado: 'bg-blue-600 text-white',
  soldado: 'bg-amber-600 text-white',
  acabado: 'bg-teal-600 text-white',
  pintura: 'bg-emerald-600 text-white',
  garruchas: 'bg-violet-600 text-white',
};

export const ShopSmartPanaderosView: React.FC<ShopSmartPanaderosViewProps> = ({
  parametrosPlanta,
  paramPintura,
  maquinas,
  onLoadIntoExcelSheet,
  onSendToDirectQuoter,
}) => {
  const [activeTab, setActiveTab] = useState<'003' | '002' | '257' | 'gantt'>('257');
  const [costMode, setCostMode] = useState<EconomicCostMode>(
    parametrosPlanta.Modo_costo_activo ?? 'economico'
  );
  const [targetMarginPct, setTargetMarginPct] = useState<number>(35);
  const [includePaint, setIncludePaint] = useState<boolean>(true);
  const [paintBakesMonthBasis, setPaintBakesMonthBasis] = useState<number>(41); // 23 reales + 18 de P2
  const [creditDays, setCreditDays] = useState<number>(30);
  const [applyCreditSurcharge, setApplyCreditSurcharge] = useState<boolean>(true);
  const [expandedBomId, setExpandedBomId] = useState<string | null>('003-granel-hb');
  const [sup002, setSup002] = useState<PanaderoSupervisionConfig>(DEFAULT_SUPERVISION_002);
  const [sup003PlanA, setSup003PlanA] = useState<PanaderoSupervisionConfig>(DEFAULT_SUPERVISION_003);
  const [sup003PlanB, setSup003PlanB] = useState<PanaderoSupervisionConfig>({
    ...DEFAULT_SUPERVISION_003,
    workDays: 14.0,
  });
  const [express003, setExpress003] = useState<Contrato003ExpressConfig>({
    ...DEFAULT_EXPRESS_003_CONFIG,
    planMode: 'plan_b_10dic',
  });
  const [clientTubes003, setClientTubes003] = useState<Contrato003ClientTubesConfig>({
    ...DEFAULT_CLIENT_TUBES_003_CONFIG,
    enabled: true,
  });
  const [showDossierModal, setShowDossierModal] = useState<boolean>(false);

  const activeSup003 = express003.planMode === 'plan_b_10dic' ? sup003PlanB : sup003PlanA;

  const summary002 = useMemo(
    () =>
      evaluateContrato002Panaderos(parametrosPlanta, paramPintura, maquinas, {
        costMode,
        targetMarginPct: targetMarginPct / 100,
        includePaint,
        paintOvenBakesMonthBasis: Math.max(23, paintBakesMonthBasis),
        creditDays,
        applyCreditSurcharge,
        supervision: sup002,
      }),
    [
      parametrosPlanta,
      paramPintura,
      maquinas,
      costMode,
      targetMarginPct,
      includePaint,
      paintBakesMonthBasis,
      creditDays,
      applyCreditSurcharge,
      sup002,
    ]
  );

  const summary003 = useMemo(
    () =>
      evaluateContrato003Panaderos(parametrosPlanta, paramPintura, maquinas, {
        costMode,
        targetMarginPct: targetMarginPct / 100,
        includePaint,
        paintOvenBakesMonthBasis: Math.max(23, paintBakesMonthBasis),
        creditDays,
        applyCreditSurcharge,
        supervision: activeSup003,
        expressConfig: express003,
        clientTubes: clientTubes003,
      }),
    [
      parametrosPlanta,
      paramPintura,
      maquinas,
      costMode,
      targetMarginPct,
      includePaint,
      paintBakesMonthBasis,
      creditDays,
      applyCreditSurcharge,
      activeSup003,
      express003,
      clientTubes003,
    ]
  );

  const gantt = useMemo(
    () =>
      evaluatePanaderosGanttSchedule(
        express003.planMode,
        express003.crewMode,
        express003.holidayPolicy
      ),
    [express003.planMode, express003.crewMode, express003.holidayPolicy]
  );

  const currentSummary: PanaderoContractSummary = activeTab === '002' ? summary002 : summary003;
  const activeSupCfg = activeTab === '002' ? sup002 : activeSup003;
  const updateActiveSup = (patch: Partial<PanaderoSupervisionConfig>) => {
    if (activeTab === '002') {
      setSup002((prev) => ({ ...prev, ...patch }));
    } else if (express003.planMode === 'plan_b_10dic') {
      setSup003PlanB((prev) => ({ ...prev, ...patch }));
    } else {
      setSup003PlanA((prev) => ({ ...prev, ...patch }));
    }
  };
  const updateExpress003 = (patch: Partial<Contrato003ExpressConfig>) => {
    setExpress003((prev) => ({ ...prev, ...patch }));
  };
  const updateClientTubes003 = (patch: Partial<Contrato003ClientTubesConfig>) => {
    setClientTubes003((prev) => ({ ...prev, ...patch }));
  };
  const handleSelectScenario003 = (
    planMode: Contrato003PlanMode,
    clientTubesEnabled: boolean
  ) => {
    setExpress003((prev) => ({ ...prev, planMode }));
    setClientTubes003((prev) => ({ ...prev, enabled: clientTubesEnabled }));
  };

  const handleLoadExcel = (summary: PanaderoContractSummary) => {
    const preset =
      summary.contractId === '002-2026-SS'
        ? createShopSmart002ExcelPreset(summary)
        : createShopSmart003ExcelPreset(summary);
    onLoadIntoExcelSheet(preset, summary.contractId);
  };

  const handleEmitQuotation = (summary: PanaderoContractSummary) => {
    const isPlanB = summary.planMode === 'plan_b_10dic';
    const ct = summary.clientTubesSummary;
    const isClientTubes = Boolean(ct?.config.enabled);
    const items: QuotationLineItem[] = summary.models.map((m, idx) => ({
      id: `ss-pan-${summary.contractId}-${idx}-${Date.now()}`,
      cantidad: m.qty,
      precio: m.unitPriceFinalWithCreditPen,
      nombre: m.name.toUpperCase(),
      detalle: [
        isClientTubes && ct
          ? `Modalidad Maquila Parcial de Tubos: cliente suministra en planta VES ${ct.deliveryLines[0].totalDeliverBars} varillas de tubo 2"×1"×1.2mm + ${ct.deliveryLines[1].totalDeliverBars} varillas de tubo 1"×1.2mm (total ${ct.totalDeliverBars} varillas incl. ${ct.tubeScrapPct}% merma de corte). Ángulos, platinas, planchas, bisagras, alambre y garruchas provistos por Estrumetal.`
          : `Estructura metálica en tubo estructural y plancha cortada en láser según plano Shop Smart (${summary.contractId}).`,
        includePaint
          ? 'Incluye pintura electrostática al horno (Celindi Industrial) aplicada antes de la instalación de garruchas.'
          : 'Fabricación metálica base (sin pintura electrostática).',
        isPlanB
          ? 'Modalidad Exprés: entrega programada al Jueves 10/12/2026 (jornada extendida 5 HE + sábados completos + feriados 08 y 09/12).'
          : `Ventana de entrega programada: ${summary.scheduleWindow}.`,
        `Plazo de pago considerado: ${creditDays === 0 ? 'Contado' : `Crédito ${creditDays} días`}.`,
      ],
      familia: 'Muebles Panaderos Retail',
    }));

    const modeSuffix = [
      isPlanB ? 'PLAN B EXPRÉS · ENTREGA 10/12' : null,
      isClientTubes ? 'TUBOS APORTADOS POR CLIENTE' : null,
    ]
      .filter(Boolean)
      .join(' · ');

    onSendToDirectQuoter({
      clientName: 'SHOP SMART RETAIL SUPPLY S.A.C.',
      clientRuc: '20608124591',
      concepto: modeSuffix
        ? `FABRICACIÓN DE MUEBLES PANADEROS — CONTRATO MARCO ${summary.contractId} (${modeSuffix})`
        : `FABRICACIÓN DE MUEBLES PANADEROS — CONTRATO MARCO ${summary.contractId}`,
      items,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Contract Switcher & Interactive Controls */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${
            activeTab !== 'gantt' ? 'border-b border-slate-200 dark:border-slate-800 pb-3' : ''
          }`}
        >
          <div>
            <div className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
              Shop Smart Retail Supply S.A.C. · Auditoría Económica + Motor Unificado (1,403.86 m² VES · Sin Doble Planilla ni Doble Luz)
            </div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {activeTab === '257'
                ? 'Cotización COT-257-2026: 30 Lockers para Colegio (Piloto + Serie Confirmada 200 u)'
                : 'Producción Muebles Panaderos: Contrato Marco 002-2026-SS (Confirmado) & 003-2026-SS (Por Cotizar)'}
            </h3>
          </div>

          {/* 4-View Switcher */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              data-testid="tab-shopsmart-257"
              onClick={() => setActiveTab('257')}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === '257'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              COT-257 · Lockers Colegio (30 u)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('003')}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === '003'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              P2 · 003-2026-SS (Por Cotizar · 108 u)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('002')}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === '002'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              P1 · 002-2026-SS (Cot 246 · 20 u)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gantt')}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'gantt'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Cronograma Gantt ({express003.planMode === 'plan_b_10dic' ? '20/11 → 10/12' : '20/11 → 23/12'})
              </span>
            </button>
            <button
              type="button"
              data-testid="btn-open-dossier-pdf"
              onClick={() => setShowDossierModal(true)}
              className="px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap bg-teal-600 hover:bg-teal-500 text-white"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF Márgenes (248·251·249·250)</span>
            </button>
          </div>
        </div>

        {/* Interactive Costing Parameters (shared by COT-257, 003, and 002 tabs) */}
        {activeTab !== 'gantt' && (
          <div
            className={`grid grid-cols-2 sm:grid-cols-3 ${
              activeTab === '257' ? 'lg:grid-cols-5' : 'lg:grid-cols-6'
            } gap-2.5 text-xs`}
          >
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Base de Costo</label>
              <select
                value={costMode}
                onChange={(e) => setCostMode(e.target.value as EconomicCostMode)}
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="economico">Económico (VES)</option>
                <option value="caja">Caja (Sin VES)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Margen s/Venta (%)</label>
              <input
                type="number"
                min={10}
                max={65}
                step={1}
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Math.min(65, Math.max(10, Number(e.target.value) || 35)))}
                className="w-full px-2 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Horneadas/Mes (23+18 P2)</label>
              <input
                type="number"
                min={23}
                max={104}
                value={paintBakesMonthBasis}
                onChange={(e) => setPaintBakesMonthBasis(Math.min(104, Math.max(23, Number(e.target.value) || 41)))}
                className="w-full px-2 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Crédito Shop Smart</label>
              <select
                value={creditDays}
                onChange={(e) => setCreditDays(Number(e.target.value))}
                className="w-full px-2 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              >
                <option value={0}>Contado / 50-50</option>
                <option value={15}>Crédito 15 días</option>
                <option value={30}>Crédito 30 días</option>
                <option value={45}>Crédito 45 días</option>
              </select>
            </div>

            <div className="flex flex-col justify-center gap-1.5 px-1">
              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={includePaint}
                  onChange={(e) => setIncludePaint(e.target.checked)}
                  className="rounded border-slate-400"
                />
                <span>Incluir Pintura Celindi</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={applyCreditSurcharge}
                  onChange={(e) => setApplyCreditSurcharge(e.target.checked)}
                  className="rounded border-slate-400"
                />
                <span>Recargo Financiero</span>
              </label>
            </div>

            {(activeTab === '003' || activeTab === '002') && (
              <div className="flex flex-col justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => handleLoadExcel(currentSummary)}
                  className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span>Abrir en Excel 3 Zonas</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleEmitQuotation(currentSummary)}
                  className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Emitir Cotización PDF →</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* MOI Plant Supervision Strip (Alexander Mejía · CHA S/ 12.80/h · Default ON en Contrato 002-2026-SS) */}
        {(activeTab === '003' || activeTab === '002') && (
          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={activeSupCfg.enabled}
                  onChange={(e) => updateActiveSup({ enabled: e.target.checked })}
                  className="rounded border-slate-400"
                />
                <span>Supervisión MOI: {activeSupCfg.supervisorName}</span>
              </label>
              <span className="font-mono text-[11px] text-slate-500">
                CHA S/ {activeSupCfg.hourlyRatePen.toFixed(2)}/h (Planilla_mes · sin duplicar CIF)
              </span>
            </div>

            {activeSupCfg.enabled && (
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px]">
                <label className="flex items-center gap-1 text-slate-500">
                  <span className="font-sans">Turno:</span>
                  <select
                    aria-label="Turno de supervisión"
                    value={activeSupCfg.shiftMode}
                    onChange={(e) =>
                      updateActiveSup({ shiftMode: e.target.value as PanaderoSupervisionShiftMode })
                    }
                    className="px-1.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  >
                    <option value="normal_8_5h">Normal 8.5h (S/ {(activeSupCfg.hourlyRatePen * 8.5).toFixed(2)}/d)</option>
                    <option value="d_he_9_5h">D+HE 9.5h (S/ {(activeSupCfg.hourlyRatePen * 9.75).toFixed(2)}/d)</option>
                    <option value="d_the_11_5h">D+THE 11.5h (S/ {(activeSupCfg.hourlyRatePen * 12.35).toFixed(2)}/d)</option>
                  </select>
                </label>

                <label className="flex items-center gap-1 text-slate-500">
                  <span className="font-sans">Días:</span>
                  <input
                    type="number"
                    aria-label="Días de supervisión"
                    min={0.25}
                    max={30}
                    step={0.25}
                    value={activeSupCfg.workDays}
                    onChange={(e) =>
                      updateActiveSup({ workDays: Math.max(0.25, Number(e.target.value) || 0.5) })
                    }
                    className="w-16 px-1.5 py-1 text-right bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="flex items-center gap-1 text-slate-500">
                  <span className="font-sans">Dedic.:</span>
                  <select
                    aria-label="Porcentaje de dedicación del supervisor"
                    value={activeSupCfg.dedicationPct}
                    onChange={(e) => updateActiveSup({ dedicationPct: Number(e.target.value) })}
                    className="px-1.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  >
                    <option value={100}>100% (Exclusivo)</option>
                    <option value={75}>75%</option>
                    <option value={50}>50% (Compartido)</option>
                    <option value={25}>25%</option>
                  </select>
                </label>

                <span className="px-2 py-1 bg-amber-500/10 border border-amber-500/30 rounded font-bold text-amber-700 dark:text-amber-300">
                  +S/ {currentSummary.totalSupervisionMoiPen.toFixed(2)} (+S/ {currentSummary.supervision.perUnitAvgPen.toFixed(2)}/u)
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================
          COT-257-2026 — 30 LOCKERS PARA COLEGIO (PILOTO + SERIE 200 u)
         =================================================================== */}
      {activeTab === '257' && (
        <ShopSmartLockers257View
          parametrosPlanta={parametrosPlanta}
          paramPintura={paramPintura}
          maquinas={maquinas}
          costMode={costMode}
          targetMarginPct={targetMarginPct}
          includePaint={includePaint}
          paintOvenBakesMonthBasis={Math.max(23, paintBakesMonthBasis)}
          creditDays={creditDays}
          applyCreditSurcharge={applyCreditSurcharge}
          onLoadIntoExcelSheet={onLoadIntoExcelSheet}
          onSendToDirectQuoter={onSendToDirectQuoter}
        />
      )}

      {/* ===================================================================
          CONTRACT VIEW (003-2026-SS or 002-2026-SS)
         =================================================================== */}
      {(activeTab === '003' || activeTab === '002') && (
        <div className="space-y-4">
          {/* Option 3: Client-Supplied Tubes (Maquila Parcial) + 4-Scenario Commercial Matrix */}
          {activeTab === '003' && (
            <ShopSmartClientTubesPanel
              clientTubesConfig={clientTubes003}
              onChangeClientTubes={updateClientTubes003}
              activePlanMode={express003.planMode}
              onSelectScenario={handleSelectScenario003}
              summary003={summary003}
              targetMarginPct={targetMarginPct}
              costMode={costMode}
            />
          )}

          {/* Plan A (23/12) vs Plan B Exprés (10/12 · 5 HE hasta 10 pm) Switcher & Comparator */}
          {activeTab === '003' && (
            <ShopSmartPlanBExpressPanel
              expressConfig={express003}
              onChangeExpressConfig={updateExpress003}
              summary003={summary003}
              targetMarginPct={targetMarginPct}
              costMode={costMode}
              onOpenGanttPlanB={() => {
                updateExpress003({ planMode: 'plan_b_10dic' });
                setActiveTab('gantt');
              }}
            />
          )}

          {/* Executive KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono tabular-nums text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Excel Original (Sin Pintura)</div>
              <div className="text-base font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                S/ {currentSummary.excelTotalSinPinturaPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                {currentSummary.totalUnits} u · {currentSummary.shiftFormulaLabel.split('·')[0]}
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Costo Real de Caja</div>
              <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                S/ {currentSummary.correctedTotalCajaPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                {includePaint ? 'Caja + Pintura' : 'Sin pintura'}
                {currentSummary.totalSupervisionMoiPen > 0
                  ? ` + MOI Sup. S/ ${currentSummary.totalSupervisionMoiPen.toFixed(0)}`
                  : ''}
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Costo Económico (Con VES)</div>
              <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                S/ {currentSummary.correctedTotalEconomicoPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                Ind. S/ {currentSummary.indirectRateCajaWithoutPayrollHh.toFixed(2)} + Local S/ {currentSummary.plantRentRateHh.toFixed(2)}/h
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500 flex items-center gap-1">
                <Flame className="w-3 h-3 text-emerald-500" />
                <span>Pintura Celindi ({currentSummary.totalPaintBakes} horn.)</span>
              </div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                S/ {currentSummary.totalPaintEconomicoPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                Caja: S/ {currentSummary.totalPaintCajaPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} · Antes de garruchas
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Venta Sugerida (Sin IGV)</div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                S/ {currentSummary.totalSaleNoIgvPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                Con IGV: S/ {currentSummary.totalSaleWithIgvPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Utilidad Neta ({costMode === 'caja' ? 'Caja' : 'Econ.'})</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                S/{' '}
                {(costMode === 'caja'
                  ? currentSummary.totalProfitCajaPen
                  : currentSummary.totalProfitEconomicaPen
                ).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </div>
              <div className="font-sans text-[10px] text-slate-500 mt-0.5">
                Caja: S/ {currentSummary.totalProfitCajaPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} · {currentSummary.totalDirectHours} HH
              </div>
            </div>
          </div>

          {/* Model-by-Model Cost & Pricing Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                {currentSummary.title} — Comparativo Unitario y por Lote (Clic en fila para ver BOM + Merma + Almacén 1)
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {currentSummary.scheduleWindow}
              </span>
            </div>

            <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-[10.5px] text-slate-500">
                  <th className="py-2.5 px-3 font-sans font-semibold">Modelo / Mueble</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Cant.</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Excel Orig./u</th>
                  <th className="py-2.5 px-2 text-right font-semibold">MO Real</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Mat+Mer+Alm1</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Máq (Pos+Op)</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Ind+VES</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Pint. Celindi</th>
                  <th className="py-2.5 px-2 text-right font-semibold text-amber-600 dark:text-amber-400">Caja / u</th>
                  <th className="py-2.5 px-2 text-right font-semibold text-sky-600 dark:text-sky-400">Econ. / u</th>
                  <th className="py-2.5 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                    Precio Sug. / u
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {currentSummary.models.map((m) => {
                  const isExpanded = expandedBomId === m.id;
                  return (
                    <React.Fragment key={m.id}>
                      <tr
                        onClick={() => setExpandedBomId(isExpanded ? null : m.id)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span>{m.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold">{m.qty}</td>
                        <td className="py-2.5 px-2 text-right text-slate-500">
                          S/ {m.excelUnitSinPinturaPen.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <div>S/ {m.correctedLaborPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}</div>
                          {m.correctedSupervisionMoiPen > 0 && (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400">
                              +Sup. {m.correctedSupervisionMoiPen.toFixed(0)}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          S/{' '}
                          {(
                            m.correctedMaterialBasePen +
                            m.correctedScrapPen +
                            m.correctedAlmacen1Pen
                          ).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          S/{' '}
                          {(
                            m.correctedMachinePosesionPen + m.correctedMachineOperacionPen
                          ).toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          S/{' '}
                          {(m.correctedIndirectsCajaPen + m.correctedPlantRentPen).toLocaleString(
                            'es-PE',
                            { maximumFractionDigits: 0 }
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right text-emerald-600 dark:text-emerald-400">
                          S/ {m.paintTotalEconomicoPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-amber-600 dark:text-amber-400">
                          S/ {m.unitCostCajaPen.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-sky-600 dark:text-sky-400">
                          S/ {m.unitCostEconomicoPen.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          <div>S/ {m.unitPriceFinalWithCreditPen.toFixed(2)}</div>
                          <div className="text-[10px] font-normal text-slate-500">
                            Lote: S/ {m.lotSaleNoIgvPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/90 dark:bg-slate-800/30">
                          <td colSpan={11} className="p-3">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
                              <div className="lg:col-span-7 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 p-2.5">
                                <div className="font-sans font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                  <span className="whitespace-nowrap">Desglose BOM Material Directo ({m.bomLines.length} ítems)</span>
                                  <span className="font-mono text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span className="whitespace-nowrap">Base: S/ {m.correctedMaterialBasePen.toFixed(2)}</span>
                                    <span>·</span>
                                    <span className="whitespace-nowrap">Merma: +S/ {m.correctedScrapPen.toFixed(2)}</span>
                                    <span>·</span>
                                    <span className="whitespace-nowrap">Alm.1 (+8%): +S/ {m.correctedAlmacen1Pen.toFixed(2)}</span>
                                  </span>
                                </div>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                                  {m.bomLines.map((b) => (
                                    <div key={b.id} className="py-1 flex items-center justify-between gap-2">
                                      <span
                                        className={`font-sans ${
                                          b.suppliedByClient
                                            ? 'text-teal-700 dark:text-teal-400'
                                            : 'text-slate-700 dark:text-slate-300'
                                        }`}
                                      >
                                        {b.name} ({b.qty} {b.unit}
                                        {b.suppliedByClient
                                          ? ` · Aportado por cliente +${currentSummary.clientTubesSummary?.tubeScrapPct ?? 8}% merma`
                                          : ` × S/ ${b.unitPricePen.toFixed(2)}`}
                                        )
                                      </span>
                                      <span
                                        className={`font-mono font-semibold whitespace-nowrap ${
                                          b.suppliedByClient
                                            ? 'text-teal-700 dark:text-teal-400'
                                            : 'text-slate-900 dark:text-slate-100'
                                        }`}
                                      >
                                        {b.suppliedByClient ? (
                                          <>
                                            <span className="line-through text-slate-400 mr-1.5 font-normal">
                                              S/ {(b.qty * b.unitPricePen).toFixed(2)}
                                            </span>
                                            S/ 0.00
                                          </>
                                        ) : (
                                          `S/ ${(b.qty * b.unitPricePen).toFixed(2)}`
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="lg:col-span-5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 p-2.5 space-y-1.5 font-sans">
                                <div className="font-bold text-slate-800 dark:text-slate-200">
                                  Descomposición Unitaria Real ({m.qty} u · {m.directHoursTotal} HH)
                                </div>
                                <div className="grid grid-cols-2 gap-1 text-[11px] font-mono">
                                  <span className="font-sans text-slate-500">MO Directa Real:</span>
                                  <span className="text-right">S/ {(m.correctedLaborPen / m.qty).toFixed(2)} / u</span>
                                  {m.correctedSupervisionMoiPen > 0 && (
                                    <>
                                      <span className="font-sans text-amber-600 dark:text-amber-400">
                                        Supervisión MOI ({currentSummary.supervision.supervisorName.split(' ')[0]}):
                                      </span>
                                      <span className="text-right text-amber-600 dark:text-amber-400">
                                        S/ {(m.correctedSupervisionMoiPen / m.qty).toFixed(2)} / u
                                      </span>
                                    </>
                                  )}
                                  {(m.correctedExpressExtraCajaPen || 0) > 0 && (
                                    <>
                                      <span className="font-sans text-amber-700 dark:text-amber-300">
                                        Exprés 10/12 (Cena 10 pm + Feriados 3×):
                                      </span>
                                      <span className="text-right text-amber-700 dark:text-amber-300">
                                        S/ {((m.correctedExpressExtraCajaPen || 0) / m.qty).toFixed(2)} / u
                                      </span>
                                    </>
                                  )}
                                  <span className="font-sans text-slate-500">Máquinas (Pos. + Op.):</span>
                                  <span className="text-right">S/ {((m.correctedMachinePosesionPen + m.correctedMachineOperacionPen) / m.qty).toFixed(2)} / u</span>
                                  <span className="font-sans text-slate-500">Indirectos Limpios (S/ {currentSummary.indirectRateCajaWithoutPayrollHh}/h):</span>
                                  <span className="text-right">S/ {(m.correctedIndirectsCajaPen / m.qty).toFixed(2)} / u</span>
                                  <span className="font-sans text-slate-500">Alquiler Planta VES (S/ {currentSummary.plantRentRateHh}/h):</span>
                                  <span className="text-right">S/ {(m.correctedPlantRentPen / m.qty).toFixed(2)} / u</span>
                                  <span className="font-sans text-slate-500">Pintura Celindi ({m.paintBakesAllocated} horn.):</span>
                                  <span className="text-right text-emerald-600 dark:text-emerald-400">S/ {(m.paintTotalEconomicoPen / m.qty).toFixed(2)} / u</span>
                                  {(m.clientTubesUnitRetentionPen || 0) > 0 && (
                                    <>
                                      <span className="font-sans text-teal-700 dark:text-teal-400">
                                        Retención ganancia tubos ({currentSummary.clientTubesSummary?.config.profitRetentionPct}%):
                                      </span>
                                      <span className="text-right text-teal-700 dark:text-teal-400">
                                        +S/ {(m.clientTubesUnitRetentionPen || 0).toFixed(2)} / u
                                      </span>
                                    </>
                                  )}
                                  <span className="font-sans text-slate-500">Markup +35% (=25.9% mg):</span>
                                  <span className="text-right text-amber-600 dark:text-amber-400">S/ {m.unitPriceMarkup35Pen.toFixed(2)} / u</span>
                                  <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                                    Precio Lista ({targetMarginPct}% mg{m.creditSurchargePct > 0 ? ` + ${(m.creditSurchargePct * 100).toFixed(1)}% fin` : ''}):
                                  </span>
                                  <span className="text-right font-bold text-emerald-600 dark:text-emerald-400">
                                    S/ {m.unitPriceFinalWithCreditPen.toFixed(2)} / u
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Forensic Audit of User's Original Excel Errors */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  Auditoría Forense del Excel Original ({currentSummary.contractId}): Errores Detectados y Correcciones Aplicadas
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {currentSummary.auditFindings.length} hallazgos auditados
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {currentSummary.auditFindings.map((f) => (
                <div
                  key={f.id}
                  className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      {f.severity === 'critico' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span>{f.title}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold shrink-0 text-slate-700 dark:text-slate-200">
                      {f.deltaPen >= 0 ? '+' : ''}S/ {f.deltaPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                    {f.column} · Excel: S/ {f.excelOriginalPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} → Corregido: S/ {f.correctedPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {f.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          JOINT INDUSTRIAL GANTT CALENDAR (PLAN A 23/12 OR PLAN B EXPRÉS 10/12)
         =================================================================== */}
      {activeTab === 'gantt' && (
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                {gantt.planMode === 'plan_b_10dic'
                  ? 'Calendario Plan B Exprés · Sábados 1.0d completos · Feriados 08/12 y 09/12 trabajados (FM = Feriado Movido · 3× = Pago Legal Triple) · Domingo = 0'
                  : 'Reglas de Calendario Planta VES · Sábado = 0.5 día (4.25h celeste claro) · Domingo = 0 (gris) · Feriados Perú: Mar 08/12 y Mié 09/12'}
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {gantt.planMode === 'plan_b_10dic'
                  ? 'Cronograma Maestro Conjunto (Plan B Exprés): P1 (20/11 → 28/11) + P2 (25/11 → Meta Jue 10/12)'
                  : 'Cronograma Maestro Conjunto (Plan A): P1 (002-2026-SS: 20/11 → 28/11) + P2 (003-2026-SS: 25/11 → 23/12 mediodía)'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div
                role="group"
                aria-label="Seleccionar plan en cronograma Gantt"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => updateExpress003({ planMode: 'plan_a_23dic' })}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                    gantt.planMode === 'plan_a_23dic'
                      ? 'bg-slate-900 dark:bg-sky-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  Gantt Plan A (23/12)
                </button>
                <button
                  type="button"
                  onClick={() => updateExpress003({ planMode: 'plan_b_10dic' })}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                    gantt.planMode === 'plan_b_10dic'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  Gantt Plan B (10/12 Exprés)
                </button>
              </div>

              {gantt.planMode === 'plan_b_10dic' && (
                <div
                  role="group"
                  aria-label="Dotación de Armado y Soldadura en Gantt Plan B"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => updateExpress003({ crewMode: 'base_2_ops' })}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                      express003.crewMode === 'base_2_ops'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    2 pers. (desborda 15/12)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateExpress003({ crewMode: 'paralelo_3_ops' })}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap ${
                      express003.crewMode === 'paralelo_3_ops'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    3 pers. paralelo (cierra 10/12)
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-3">
              <span><strong className="text-sky-500">■</strong> Día completo</span>
              <span><strong className="text-sky-300">■</strong> ½ día (4.25h)</span>
              <span><strong className="text-slate-400">■</strong> Domingo (descanso)</span>
              <span><strong className="text-red-500">■</strong> Feriado 08/12 y 09/12</span>
              {gantt.planMode === 'plan_b_10dic' && (
                <>
                  <span><strong className="text-amber-600 dark:text-amber-400">FM</strong> Feriado movido</span>
                  <span><strong className="text-red-600 dark:text-red-400">3×</strong> Feriado triple legal</span>
                  <span><strong className="text-emerald-600 dark:text-emerald-400">★ 10/12</strong> Meta entrega Plan B</span>
                </>
              )}
            </div>
            {gantt.planMode === 'plan_b_10dic' && summary003.expressComparison && (
              <span
                className={`font-sans font-semibold ${
                  summary003.expressComparison.capacityCheck.isFeasibleForDec10
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {summary003.expressComparison.capacityCheck.estimatedFinishLabel}
              </span>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
            <table className="border-collapse text-[10.5px] font-mono tabular-nums min-w-[1160px] w-full">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700">
                  <th className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-800 py-2 px-2.5 text-left font-sans font-bold min-w-[260px] border-r border-slate-200 dark:border-slate-700">
                    Pedido · Etapa / Responsable
                  </th>
                  <th className="py-2 px-1.5 text-right font-semibold border-r border-slate-200 dark:border-slate-700 min-w-[46px]">
                    Días
                  </th>
                  {gantt.days.map((d) => {
                    const isDeliveryTarget =
                      gantt.planMode === 'plan_b_10dic' && d.isoDate === gantt.deliveryTargetIso;
                    return (
                      <th
                        key={d.isoDate}
                        title={
                          isDeliveryTarget
                            ? 'Meta de entrega Plan B: Jue 10/12'
                            : d.holidayName
                            ? `Feriado: ${d.holidayName}`
                            : d.labelShort
                        }
                        className={`py-1.5 px-0.5 text-center border-r border-slate-200 dark:border-slate-800 min-w-[30px] ${
                          isDeliveryTarget
                            ? 'bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 font-bold'
                            : d.type === 'holiday'
                            ? 'bg-red-500/20 text-red-700 dark:text-red-300 font-bold'
                            : d.type === 'sunday'
                            ? 'bg-slate-200/80 dark:bg-slate-800/90 text-slate-400'
                            : d.type === 'saturday'
                            ? 'bg-sky-200/50 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <div className="text-[9px] leading-none">
                          {isDeliveryTarget ? '★' : d.weekdayShort.slice(0, 2)}
                        </div>
                        <div className="text-[10.5px] font-bold mt-0.5">{d.dayNum}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {gantt.tasks.map((task) => {
                  const barCls = TASK_BAR_CLASSES[task.colorGroup] || 'bg-sky-600 text-white';
                  const isOverduePlanB =
                    gantt.planMode === 'plan_b_10dic' &&
                    task.contractId === '003-2026-SS' &&
                    task.endDateIso > gantt.deliveryTargetIso;
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-700 font-sans">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                          <span
                            className={`font-mono text-[10px] mr-1.5 ${
                              task.contractId === '002-2026-SS'
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {task.contractId === '002-2026-SS' ? 'P1' : 'P2'}
                          </span>
                          {task.stage}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {task.owner} · Fin:{' '}
                          <span className={isOverduePlanB ? 'text-red-600 dark:text-red-400 font-bold' : ''}>
                            {task.endDateIso.slice(5)}
                            {task.endIsHalfDay ? ' (mediodía)' : ''}
                          </span>
                          {task.shiftTag ? ` · ${task.shiftTag}` : ''}
                        </div>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-bold text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700">
                        {task.workDays.toFixed(1)}
                      </td>
                      {gantt.days.map((d) => {
                        const alloc = task.dailyAllocations[d.isoDate] || 0;
                        const isHoliday = d.type === 'holiday';
                        const isSunday = d.type === 'sunday';
                        const isSat = d.type === 'saturday';
                        const isDeliveryTarget =
                          gantt.planMode === 'plan_b_10dic' && d.isoDate === gantt.deliveryTargetIso;
                        const cellLabel =
                          alloc > 0 && isHoliday && task.holidayCellBadge
                            ? task.holidayCellBadge
                            : alloc > 0 && alloc <= 0.5
                            ? '½'
                            : alloc > 0 && isSat && task.workSaturdaysFull
                            ? '1d'
                            : '';

                        return (
                          <td
                            key={d.isoDate}
                            className={`p-0.5 border-r border-slate-200/70 dark:border-slate-800/70 text-center ${
                              isDeliveryTarget
                                ? 'bg-emerald-500/15'
                                : isHoliday
                                ? 'bg-red-500/15'
                                : isSunday
                                ? 'bg-slate-200/60 dark:bg-slate-800/70'
                                : isSat
                                ? 'bg-sky-100/50 dark:bg-sky-950/30'
                                : ''
                            }`}
                          >
                            {alloc > 0 ? (
                              <div
                                title={`${task.stage} · ${d.labelShort} (${
                                  alloc <= 0.5 ? '0.5d = 4.25h' : task.shiftTag ? `1.0d · ${task.shiftTag}` : '1.0d'
                                }${isHoliday && task.holidayCellBadge ? ` · Feriado ${task.holidayCellBadge}` : ''})`}
                                className={`h-5 rounded-xs flex items-center justify-center text-[9px] font-bold ${
                                  alloc <= 0.5
                                    ? 'bg-sky-300/90 dark:bg-sky-400/80 text-slate-900 w-1/2 mx-auto'
                                    : isHoliday && task.holidayCellBadge === '3×'
                                    ? 'bg-red-600 text-white w-full'
                                    : isHoliday && task.holidayCellBadge === 'FM'
                                    ? 'bg-amber-600 text-white w-full'
                                    : `${barCls} w-full`
                                }`}
                              >
                                {cellLabel}
                              </div>
                            ) : isHoliday ? (
                              <span className="text-[9px] text-red-500 font-bold">F</span>
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Combined P1 + P2 Production Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">P1 · 002-2026-SS (Confirmado · 20 u)</div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                Caja S/ {summary002.correctedTotalCajaPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} · Econ. S/ {summary002.correctedTotalEconomicoPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
              <div className="font-sans text-[11px] text-slate-500 mt-0.5">
                Vie 20/11 → Sáb 28/11 mediodía · {summary002.totalPaintBakes} horneadas Celindi
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">
                P2 · 003-2026-SS ({express003.planMode === 'plan_b_10dic' ? 'Plan B Exprés 10/12' : 'Plan A 23/12'} · 108 u)
              </div>
              <div className="text-sm font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                Caja S/ {summary003.correctedTotalCajaPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} · Econ. S/ {summary003.correctedTotalEconomicoPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
              </div>
              <div className="font-sans text-[11px] text-slate-500 mt-0.5">
                {summary003.scheduleWindow} · {summary003.totalPaintBakes} horneadas
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-sans text-[11px] text-slate-500">Carga Total Planta Nov–Dic (128 muebles)</div>
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                Venta Total: S/ {(summary002.totalSaleNoIgvPen + summary003.totalSaleNoIgvPen).toLocaleString('es-PE', { maximumFractionDigits: 0 })} + IGV
              </div>
              <div className="font-sans text-[11px] text-slate-500 mt-0.5">
                {(summary002.totalDirectHours + summary003.totalDirectHours).toFixed(1)} HH directas · {summary002.totalPaintBakes + summary003.totalPaintBakes} horneadas
              </div>
            </div>
          </div>
        </div>
      )}

      <ShopSmartDossierModal
        open={showDossierModal}
        onClose={() => setShowDossierModal(false)}
      />
    </div>
  );
};

export default ShopSmartPanaderosView;
