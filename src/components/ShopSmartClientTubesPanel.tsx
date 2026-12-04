import React from 'react';
import { ArrowLeftRight, CheckCircle2, PackageCheck, SlidersHorizontal } from 'lucide-react';
import { EconomicCostMode } from '../utils/economicCostingEngine';
import {
  Contrato003ClientTubesConfig,
  Contrato003PlanMode,
  Contrato003ScenarioPoint,
  PanaderoContractSummary,
} from '../utils/shopSmartPanaderosEngine';

interface ShopSmartClientTubesPanelProps {
  clientTubesConfig: Contrato003ClientTubesConfig;
  onChangeClientTubes: (patch: Partial<Contrato003ClientTubesConfig>) => void;
  activePlanMode: Contrato003PlanMode;
  onSelectScenario: (planMode: Contrato003PlanMode, clientTubesEnabled: boolean) => void;
  summary003: PanaderoContractSummary;
  targetMarginPct: number;
  costMode: EconomicCostMode;
}

function formatPen(value: number, decimals: number = 2): string {
  return `S/ ${value.toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatSignedPen(value: number, decimals: number = 2): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}S/ ${Math.abs(value).toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export const ShopSmartClientTubesPanel: React.FC<ShopSmartClientTubesPanelProps> = ({
  clientTubesConfig,
  onChangeClientTubes,
  activePlanMode,
  onSelectScenario,
  summary003,
  targetMarginPct,
  costMode,
}) => {
  const ct = summary003.clientTubesSummary;
  if (!ct) return null;

  const isEnabled = clientTubesConfig.enabled;
  const activeScenarioKey: Contrato003ScenarioPoint['key'] =
    activePlanMode === 'plan_b_10dic'
      ? isEnabled
        ? 'plan_b_tubes'
        : 'plan_b_full'
      : isEnabled
      ? 'plan_a_tubes'
      : 'plan_a_full';

  return (
    <div
      data-testid="client-tubes-panel"
      className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3"
    >
      {/* Row 1: Orthogonal Material Supply Switcher (Applies to Plan A & Plan B) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Modalidad de suministro de tubos estructurales 003-2026-SS"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs"
          >
            <button
              type="button"
              data-testid="btn-material-full"
              onClick={() => onChangeClientTubes({ enabled: false })}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                !isEnabled
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              Material Todo Incluido (Estrumetal)
            </button>
            <button
              type="button"
              data-testid="btn-material-client-tubes"
              onClick={() => onChangeClientTubes({ enabled: true })}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isEnabled
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Opción 3 · Cliente aporta tubos (2×1 y 1×1)</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isEnabled
              ? `Maquila parcial activa · Retención ${clientTubesConfig.profitRetentionPct}% de ganancia del tubo · Recepción física: ${ct.totalDeliverBars} varillas (+${ct.tubeScrapPct}% merma)`
              : `Aplica sobre Plan A (23/12) y Plan B (10/12) · Retira S/ ${ct.tubesTotalCostRemovedPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} de tubos c/merma manteniendo custodia Almacén 1`}
          </span>
        </div>

        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
          Solo tubos 2×1 y 1×1 ({ct.totalNetBars} var. netas) · Resto BOM: Estrumetal
        </span>
      </div>

      {/* Row 2: Profit Retention Controls + Physical Delivery Guide + Break-even Insight (when enabled) */}
      {isEnabled && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
            {/* Left: Editable Profit Retention Slider + Quick Presets + Almacen 1 Toggle */}
            <div className="lg:col-span-5 p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="client-tubes-retention-pct"
                  className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>Retención de ganancia del tubo (%)</span>
                </label>
                <div className="flex items-center gap-1.5 font-mono tabular-nums">
                  <input
                    id="client-tubes-retention-pct"
                    data-testid="input-tubes-retention-pct"
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={clientTubesConfig.profitRetentionPct}
                    onChange={(e) =>
                      onChangeClientTubes({
                        profitRetentionPct: Math.min(
                          100,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-16 px-2 py-1 text-right font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-slate-500 font-semibold">%</span>
                </div>
              </div>

              <input
                type="range"
                aria-label="Porcentaje de retención de ganancia del tubo"
                min={0}
                max={100}
                step={5}
                value={clientTubesConfig.profitRetentionPct}
                onChange={(e) =>
                  onChangeClientTubes({ profitRetentionPct: Number(e.target.value) })
                }
                className="w-full accent-teal-600 cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="inline-flex items-center gap-1">
                  {[
                    { pct: 0, label: '0% Ceder toda' },
                    { pct: 50, label: '50% Reparto justo' },
                    { pct: 100, label: '100% Retener S/' },
                  ].map((preset) => (
                    <button
                      key={preset.pct}
                      type="button"
                      data-testid={`btn-retention-${preset.pct}`}
                      onClick={() => onChangeClientTubes({ profitRetentionPct: preset.pct })}
                      className={`px-2 py-1 text-[11px] rounded font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                        clientTubesConfig.profitRetentionPct === preset.pct
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300">
                  <input
                    id="client-tubes-almacen1-custody"
                    data-testid="checkbox-almacen1-custody"
                    type="checkbox"
                    checked={clientTubesConfig.keepAlmacen1Custody}
                    onChange={(e) =>
                      onChangeClientTubes({ keepAlmacen1Custody: e.target.checked })
                    }
                    className="rounded border-slate-400"
                  />
                  <span>Mantener custodia Almacén 1 VES (240 m² · +8%)</span>
                </label>
                <span className="font-mono font-semibold tabular-nums text-[11px] text-sky-700 dark:text-sky-400 whitespace-nowrap">
                  {formatPen(ct.almacen1CustodyRetainedPen)}
                </span>
              </div>
            </div>

            {/* Middle: Profit Retention Breakdown & Negotiation Break-Even */}
            <div className="lg:col-span-4 p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 flex flex-col justify-between space-y-2">
              <div className="font-display font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                <span>Reparto de Ganancia del Tubo</span>
                <span className="font-mono text-[10.5px] text-teal-700 dark:text-teal-400 whitespace-nowrap">
                  Mg. base: {ct.effectiveMarginOnSalePct.toFixed(1)}%
                </span>
              </div>

              <div className="space-y-1 font-mono tabular-nums text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-slate-600 dark:text-slate-400">
                    Costo tubos retirado (base + {ct.tubeScrapPct}% merma)
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    -{formatPen(ct.tubesTotalCostRemovedPen)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-slate-600 dark:text-slate-400">
                    Ganancia original del tubo ({targetMarginPct}% mg)
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {formatPen(ct.originalTubeProfitPen)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-teal-700 dark:text-teal-400 font-medium">
                    Ganancia retenida Estrumetal ({clientTubesConfig.profitRetentionPct}%)
                  </span>
                  <span className="font-bold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                    +{formatPen(ct.retainedTubeProfitPen)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-slate-600 dark:text-slate-400">
                    Ganancia cedida al cliente ({100 - clientTubesConfig.profitRetentionPct}%)
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    -{formatPen(ct.cededTubeProfitPen)}
                  </span>
                </div>
              </div>

              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[11px]">
                <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                  <span className="font-sans font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    Desc. factura (sin IGV):
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    -{formatPen(ct.clientTotalDiscountNoIgvPen)} (-{formatPen(ct.clientDiscountPerUnitAvgPen)}/u)
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1">
                  Punto de equilibrio Shop Smart: le conviene si compra las {ct.totalDeliverBars} varillas por menos de{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    {formatPen(ct.clientBreakEvenPerBarDeliverPen)}/var
                  </strong>{' '}
                  (equiv. {formatPen(ct.clientBreakEvenPerBarNetPen)}/var neta).
                </div>
              </div>
            </div>

            {/* Right: Physical Delivery Schedule for Almacén 1 VES (+6% scrap) */}
            <div className="lg:col-span-3 p-3 rounded border border-teal-500/30 bg-teal-500/5 flex flex-col justify-between space-y-2">
              <div className="font-display font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5 border-b border-teal-500/20 pb-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>Guía Física Almacén 1 VES</span>
              </div>

              <div className="space-y-1.5 text-[11px] font-mono tabular-nums">
                {ct.deliveryLines.map((dl) => (
                  <div key={dl.spec} className="space-y-0.5">
                    <div className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                      {dl.spec}
                    </div>
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>
                        {dl.netBars} netas + {dl.scrapBars} merma
                      </span>
                      <span className="font-bold text-teal-800 dark:text-teal-300 whitespace-nowrap">
                        {dl.totalDeliverBars} var.
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-1.5 border-t border-teal-500/20 text-[10.5px] text-teal-900 dark:text-teal-200 flex items-center justify-between font-mono tabular-nums">
                <span className="font-sans font-semibold">Total a ingresar ({ct.tubeScrapPct}% merma):</span>
                <span className="font-bold whitespace-nowrap">{ct.totalDeliverBars} varillas</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 3: 4-Way Commercial Comparison Matrix (Plan A/B × Todo Incluido / Tubos Cliente) */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <div className="flex items-center gap-1.5 font-display font-bold text-slate-900 dark:text-slate-100">
            <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Matriz Comercial de 4 Opciones (003-2026-SS · 108 muebles)</span>
          </div>
          <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            Base: {costMode === 'caja' ? 'Caja' : 'Económico VES'} · Margen {targetMarginPct}% · Retención tubos {clientTubesConfig.profitRetentionPct}% · Clic en columna para activar
          </span>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
          <table
            data-testid="four-way-matrix-table"
            className="w-full text-left border-collapse text-xs font-mono tabular-nums"
          >
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[10.5px] bg-slate-50 dark:bg-slate-800/70">
                <th className="py-2 px-3 font-sans font-semibold text-slate-600 dark:text-slate-300">
                  Indicador Comercial (108 u)
                </th>
                {ct.fourWayMatrix.map((sc) => {
                  const isActive = sc.key === activeScenarioKey;
                  return (
                    <th
                      key={sc.key}
                      className={`py-2 px-2.5 text-right whitespace-nowrap transition-colors ${
                        isActive
                          ? sc.clientTubesEnabled
                            ? 'bg-teal-500/15 text-teal-800 dark:text-teal-200'
                            : sc.planMode === 'plan_b_10dic'
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'bg-sky-500/15 text-sky-800 dark:text-sky-200'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`matrix-col-${sc.key}`}
                        onClick={() => onSelectScenario(sc.planMode, sc.clientTubesEnabled)}
                        className="w-full text-right cursor-pointer hover:underline focus:outline-none"
                      >
                        <div className="font-sans font-bold">
                          {sc.shortLabel}
                          {isActive ? ' ★' : ''}
                        </div>
                        <div className="text-[10px] font-normal opacity-80">
                          Entrega {sc.deliveryDateLabel}
                        </div>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-[11.5px]">
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                  Granel HB (81 u · Precio/u sin IGV)
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-2 px-2.5 text-right whitespace-nowrap ${
                      sc.key === activeScenarioKey
                        ? 'font-bold text-slate-900 dark:text-white bg-slate-500/5'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {formatPen(sc.granelUnitPricePen)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                  Empacados · Baguette HB (27 u · Precio/u)
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-2 px-2.5 text-right whitespace-nowrap ${
                      sc.key === activeScenarioKey
                        ? 'font-bold text-slate-900 dark:text-white bg-slate-500/5'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {formatPen(sc.baguetteUnitPricePen)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-300">
                  Costo Real de Caja / Económico VES
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-2 px-2.5 text-right whitespace-nowrap text-[11px] ${
                      sc.key === activeScenarioKey
                        ? 'text-slate-900 dark:text-slate-100 bg-slate-500/5'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {formatPen(sc.totalCajaPen, 0)} / {formatPen(sc.totalEconomicoPen, 0)}
                  </td>
                ))}
              </tr>
              <tr className="bg-slate-50/80 dark:bg-slate-800/40 font-bold">
                <td className="py-2 px-3 font-sans text-slate-900 dark:text-slate-100">
                  Venta Total Lote Sin IGV (108 u)
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-2 px-2.5 text-right whitespace-nowrap ${
                      sc.key === activeScenarioKey
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatPen(sc.totalSaleNoIgvPen)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-500">
                  Venta Total Con IGV (18%)
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-1.5 px-2.5 text-right whitespace-nowrap text-[11px] text-slate-600 dark:text-slate-400 ${
                      sc.key === activeScenarioKey ? 'bg-slate-500/5 font-semibold' : ''
                    }`}
                  >
                    {formatPen(sc.totalSaleWithIgvPen)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-600 dark:text-slate-300">
                  Utilidad Económica (S/ · % s/venta)
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-1.5 px-2.5 text-right whitespace-nowrap text-[11px] ${
                      sc.key === activeScenarioKey
                        ? 'bg-slate-500/5 font-semibold text-sky-700 dark:text-sky-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {formatPen(sc.totalProfitEconPen, 0)} · {sc.effectiveMarginEconPct.toFixed(1)}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-500">
                  Δ Factura vs Plan A Todo Incluido
                </td>
                {ct.fourWayMatrix.map((sc) => (
                  <td
                    key={sc.key}
                    className={`py-1.5 px-2.5 text-right whitespace-nowrap text-[11px] font-semibold ${
                      sc.deltaVsPlanAFullSalePen < 0
                        ? 'text-teal-700 dark:text-teal-400'
                        : sc.deltaVsPlanAFullSalePen > 0
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {sc.deltaVsPlanAFullSalePen === 0
                      ? 'Base'
                      : `${formatSignedPen(sc.deltaVsPlanAFullSalePen, 0)} (${
                          sc.deltaVsPlanAFullSalePct > 0 ? '+' : ''
                        }${sc.deltaVsPlanAFullSalePct.toFixed(1)}%)`}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
