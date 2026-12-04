import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { EconomicCostMode } from '../utils/economicCostingEngine';
import {
  Contrato003ExpressConfig,
  ExpressCrewMode,
  ExpressHolidayPolicy,
  PanaderoContractSummary,
} from '../utils/shopSmartPanaderosEngine';

interface ShopSmartPlanBExpressPanelProps {
  expressConfig: Contrato003ExpressConfig;
  onChangeExpressConfig: (patch: Partial<Contrato003ExpressConfig>) => void;
  summary003: PanaderoContractSummary;
  targetMarginPct: number;
  costMode: EconomicCostMode;
  onOpenGanttPlanB: () => void;
}

function formatSignedPen(value: number, decimals: number = 2): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}S/ ${Math.abs(value).toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatPen(value: number, decimals: number = 2): string {
  return `S/ ${value.toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export const ShopSmartPlanBExpressPanel: React.FC<ShopSmartPlanBExpressPanelProps> = ({
  expressConfig,
  onChangeExpressConfig,
  summary003,
  targetMarginPct,
  costMode,
  onOpenGanttPlanB,
}) => {
  const isPlanB = expressConfig.planMode === 'plan_b_10dic';
  const comp = summary003.expressComparison;

  return (
    <div
      data-testid="plan-b-express-panel"
      className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3"
    >
      {/* Row 1: Plan A vs Plan B Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Escenario de entrega Contrato 003-2026-SS"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-xs"
          >
            <button
              type="button"
              onClick={() => onChangeExpressConfig({ planMode: 'plan_a_23dic' })}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                !isPlanB
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              Plan A · Entrega 23/12 (3 HE · 20.5d)
            </button>
            <button
              type="button"
              onClick={() => onChangeExpressConfig({ planMode: 'plan_b_10dic' })}
              className={`px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isPlanB
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Plan B · Entrega 10/12 Exprés (5 HE · 10 pm)</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isPlanB
              ? '14.0d operativos · Sábados 1.0d + Feriados 08 y 09/12 trabajados · Comparativa activa vs Plan A'
              : 'Activa Plan B para simular entrega el Jue 10/12 con Armado/Soldadura hasta las 10:00 pm'}
          </span>
        </div>

        {isPlanB && (
          <button
            type="button"
            onClick={onOpenGanttPlanB}
            className="px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Ver Gantt Plan B (10/12) →</span>
          </button>
        )}
      </div>

      {/* Row 2: Plan B Express Interactive Parameters */}
      {isPlanB && comp && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div>
              <label
                htmlFor="planb-holiday-policy"
                className="block text-[10.5px] text-slate-500 mb-0.5"
              >
                Política Feriados 08/12 y 09/12
              </label>
              <select
                id="planb-holiday-policy"
                value={expressConfig.holidayPolicy}
                onChange={(e) =>
                  onChangeExpressConfig({
                    holidayPolicy: e.target.value as ExpressHolidayPolicy,
                  })
                }
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="arm_sold_movido_resto_triple">
                  Arm/Sold Movido (FM) + Resto Triple 3×
                </option>
                <option value="todos_triple">Todo el equipo Feriado Triple 3×</option>
                <option value="todos_movido">Todo el equipo Feriado Movido (FM)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="planb-night-allowance"
                className="block text-[10.5px] text-slate-500 mb-0.5"
              >
                Cena / Movilidad 10 pm (S//pers/día)
              </label>
              <input
                id="planb-night-allowance"
                type="number"
                min={0}
                max={80}
                step={5}
                value={expressConfig.nightAllowancePerManDayPen}
                onChange={(e) =>
                  onChangeExpressConfig({
                    nightAllowancePerManDayPen: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-2 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="planb-fatigue-pct"
                className="block text-[10.5px] text-slate-500 mb-0.5"
              >
                Caída Eficiencia por Fatiga (%)
              </label>
              <input
                id="planb-fatigue-pct"
                type="number"
                min={0}
                max={25}
                step={1}
                value={expressConfig.fatiguePenaltyPct}
                onChange={(e) =>
                  onChangeExpressConfig({
                    fatiguePenaltyPct: Math.min(25, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-2 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="planb-crew-mode"
                className="block text-[10.5px] text-slate-500 mb-0.5"
              >
                Dotación Armado / Soldadura (5 HE)
              </label>
              <select
                id="planb-crew-mode"
                value={expressConfig.crewMode}
                onChange={(e) =>
                  onChangeExpressConfig({
                    crewMode: e.target.value as ExpressCrewMode,
                  })
                }
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="base_2_ops">Equipo base (2 pers. · Eslander + Rodrigo)</option>
                <option value="paralelo_3_ops">Paralelo con 1 apoyo (3 pers. · cierra 10/12)</option>
              </select>
            </div>
          </div>

          {/* Row 3: Honest Capacity Feasibility Banner */}
          <div
            className={`p-3 rounded border text-xs flex flex-wrap items-center justify-between gap-2.5 ${
              comp.capacityCheck.isFeasibleForDec10
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-500/10 border-red-500/30 text-red-900 dark:text-red-200'
            }`}
          >
            <div className="flex items-start gap-2 max-w-4xl">
              {comp.capacityCheck.isFeasibleForDec10 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {comp.capacityCheck.isFeasibleForDec10
                    ? `Factibilidad Física Confirmada (3 operarios en paralelo) · ${comp.capacityCheck.estimatedFinishLabel}`
                    : `Alerta de Capacidad Física para el Jue 10/12 (2 operarios) · ${comp.capacityCheck.estimatedFinishLabel}`}
                </div>
                <div className="font-mono tabular-nums text-[11px] opacity-90">
                  Armado + F.PM + Soldadura requieren {comp.capacityCheck.requiredProductiveHh.toFixed(1)} HH productivas ({comp.capacityCheck.requiredClockHh.toFixed(1)} HH reloj con -{expressConfig.fatiguePenaltyPct}% fatiga = {comp.capacityCheck.armSoldManDays13_5h.toFixed(1)} d-h de 13.5h) · Ventana Sáb 28/11 tarde → Mié 09/12 ({comp.capacityCheck.availableWorkDaysWindow}d × {comp.capacityCheck.crewCount} pers. × {comp.capacityCheck.effectiveHhPerPersonDay.toFixed(2)} HH útiles/d) ={' '}
                  <strong>{comp.capacityCheck.availableProductiveHh.toFixed(1)} HH disponibles</strong> (
                  {comp.capacityCheck.hhGap >= 0 ? '+' : ''}
                  {comp.capacityCheck.hhGap.toFixed(1)} HH).
                </div>
              </div>
            </div>

            {!comp.capacityCheck.isFeasibleForDec10 && (
              <button
                type="button"
                data-testid="btn-simulate-3-ops"
                onClick={() => onChangeExpressConfig({ crewMode: 'paralelo_3_ops' })}
                className="px-2.5 py-1.5 text-[11px] font-semibold bg-white dark:bg-slate-900 text-red-700 dark:text-red-300 border border-red-400/50 rounded hover:bg-red-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>Simular con 1 apoyo paralelo (3 pers.)</span>
              </button>
            )}
          </div>

          {/* Row 4: Side-by-Side Comparator (Plan A 23/12 vs Plan B 10/12) + 6 Cost Drivers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
            {/* Left: Comparative Price & Cost Matrix */}
            <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded overflow-x-auto">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                  Comparativo Directo: Plan A (23/12) vs Plan B (10/12)
                </span>
                <span className="font-mono text-[10.5px] text-slate-500 whitespace-nowrap">
                  Base: {costMode === 'caja' ? 'Caja' : 'Económico VES'} · Margen {targetMarginPct}%
                </span>
              </div>

              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[10.5px] text-slate-500 bg-white dark:bg-slate-900">
                    <th className="py-2 px-3 font-sans font-semibold">Indicador / Modelo</th>
                    <th className="py-2 px-2 text-right font-semibold whitespace-nowrap">Plan A (23/12)</th>
                    <th className="py-2 px-2 text-right font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      Plan B (10/12)
                    </th>
                    <th className="py-2 px-2 text-right font-semibold whitespace-nowrap">Δ Soles</th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">Δ %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-[11.5px]">
                  {comp.deltas.byModel.map((md) => {
                    const cleanName = md.name
                      .replace(/^Mueble\s+Panader[íi]a\s*/i, '')
                      .replace(/^[-–—]\s*/, '')
                      .replace(/\s*[-–—]\s*/g, ' · ')
                      .trim();
                    return (
                      <tr key={md.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                          {cleanName} ({md.qty} u · Precio/u)
                        </td>
                        <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatPen(md.planAUnitPricePen)}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                          {formatPen(md.planBUnitPricePen)}
                        </td>
                        <td className="py-2 px-2 text-right font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatSignedPen(md.deltaUnitPricePen)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {md.deltaUnitPricePct >= 0 ? '+' : ''}
                          {md.deltaUnitPricePct.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-300">
                      Costo Real de Caja (108 u)
                    </td>
                    <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatPen(comp.planA.totalCajaPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatPen(summary003.correctedTotalCajaPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {formatSignedPen(comp.deltas.cajaPen)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {comp.deltas.cajaPct >= 0 ? '+' : ''}
                      {comp.deltas.cajaPct.toFixed(1)}%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-300">
                      Costo Económico con VES (108 u)
                    </td>
                    <td className="py-2 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatPen(comp.planA.totalEconomicoPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                      {formatPen(summary003.correctedTotalEconomicoPen)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {formatSignedPen(comp.deltas.economicoPen)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {comp.deltas.economicoPct >= 0 ? '+' : ''}
                      {comp.deltas.economicoPct.toFixed(1)}%
                    </td>
                  </tr>
                  <tr className="bg-amber-500/5 font-bold">
                    <td className="py-2 px-3 font-sans text-slate-900 dark:text-slate-100">
                      Venta Total Lote Sin IGV (108 u)
                    </td>
                    <td className="py-2 px-2 text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatPen(comp.planA.totalSaleNoIgvPen)}
                    </td>
                    <td className="py-2 px-2 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatPen(summary003.totalSaleNoIgvPen)}
                    </td>
                    <td className="py-2 px-2 text-right text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {formatSignedPen(comp.deltas.saleNoIgvPen)}
                    </td>
                    <td className="py-2 px-3 text-right text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {comp.deltas.saleNoIgvPct >= 0 ? '+' : ''}
                      {comp.deltas.saleNoIgvPct.toFixed(1)}%
                    </td>
                  </tr>
                  <tr className="text-[11px]">
                    <td className="py-1.5 px-3 font-sans text-slate-500">
                      Venta Total Con IGV (18%) · Δ prom./u sin IGV
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-500 whitespace-nowrap">
                      {formatPen(comp.planA.totalSaleWithIgvPen)}
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-700 dark:text-slate-200 font-semibold whitespace-nowrap">
                      {formatPen(summary003.totalSaleWithIgvPen)}
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatSignedPen(comp.deltas.saleWithIgvPen)}
                    </td>
                    <td className="py-1.5 px-3 text-right text-slate-500 whitespace-nowrap">
                      {formatSignedPen(comp.deltas.saleNoIgvPerUnitPen)}/u
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right: Exact 6 Cost Drivers Waterfall */}
            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded p-3 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between space-y-2 text-xs">
              <div>
                <div className="font-display font-bold text-slate-900 dark:text-slate-100 pb-1.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <span>Desglose Exacto del Diferencial</span>
                  <span className="font-mono text-[10.5px] text-slate-500">
                    +{comp.deltas.directHoursDelta.toFixed(1)} HH reloj
                  </span>
                </div>

                <div className="mt-2 space-y-1.5 font-mono tabular-nums text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-slate-600 dark:text-slate-300">
                      1. MO 5 HE (10 pm) + fatiga (-{expressConfig.fatiguePenaltyPct}%)
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatSignedPen(comp.drivers.labor5HeAndFatigueDeltaPen)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-slate-600 dark:text-slate-300">
                      2. Cena y movilidad 10 pm ({comp.capacityCheck.armSoldManDays13_5h.toFixed(1)} d-h × S/ {expressConfig.nightAllowancePerManDayPen})
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatSignedPen(comp.drivers.nightAllowancePen)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-slate-600 dark:text-slate-300">
                      3. Feriados 08 y 09/12 (Acabado/Pint./Sup. 3×)
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatSignedPen(comp.drivers.holidaySurchargeRestoPen)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-slate-600 dark:text-slate-300">
                      4. Feriados 08 y 09/12 (Armado/Soldado)
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {comp.drivers.holidaySurchargeArmSoldPen > 0
                        ? formatSignedPen(comp.drivers.holidaySurchargeArmSoldPen)
                        : 'S/ 0.00 (Movido)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-emerald-700 dark:text-emerald-400">
                      5. Ahorro días Supervisión MOI ({summary003.supervision.workDays}d vs 20.5d)
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatSignedPen(comp.drivers.supervisionDaysDeltaPen)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-slate-600 dark:text-slate-300">
                      6. Ind. Limpios (+{comp.deltas.directHoursDelta.toFixed(1)} HH) + Alquiler VES
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatSignedPen(comp.drivers.fatigueIndirectsCajaDeltaPen, 0)} /{' '}
                      {formatSignedPen(comp.drivers.fatigueVesRentDeltaPen, 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 text-[11px]">
                <div className="flex items-center justify-between font-mono font-bold text-slate-900 dark:text-slate-100">
                  <span className="font-sans">Δ Total Caja / Δ Total Económico:</span>
                  <span>
                    {formatSignedPen(comp.deltas.cajaPen, 0)} /{' '}
                    <span className="text-sky-700 dark:text-sky-400">
                      {formatSignedPen(comp.deltas.economicoPen, 0)}
                    </span>
                  </span>
                </div>
                {comp.drivers.deferredHolidayLiabilityPen > 0 && (
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                    Nota: Los feriados movidos generan un pasivo diferido de{' '}
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {formatPen(comp.drivers.deferredHolidayLiabilityPen)}
                    </span>{' '}
                    en descansos pagados futuros (no duplicado en caja).
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopSmartPlanBExpressPanel;
