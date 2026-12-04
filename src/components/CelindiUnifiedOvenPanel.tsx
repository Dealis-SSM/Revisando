import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Gauge,
  HelpCircle,
  Sliders,
} from 'lucide-react';
import {
  CelindiParamPintura,
  EstrumetalMaquina,
  EstrumetalParametros,
} from '../utils/gristDataLoader';
import {
  DataConfidenceStatus,
  calculateUnifiedCelindiOvenEconomics,
} from '../utils/economicCostingEngine';

interface MeasurementField {
  key: keyof Pick<
    CelindiParamPintura,
    | 'GLP_horneada'
    | 'Quimicos_horneada'
    | 'Energia_horneada'
    | 'EPP_horneada'
    | 'Consumibles_horneada'
    | 'Recargo_decapado'
  >;
  label: string;
  unitHint: string;
  defaultStatus: DataConfidenceStatus;
  notes: string;
}

const PLANT_MEASUREMENT_FIELDS: MeasurementField[] = [
  {
    key: 'GLP_horneada',
    label: 'Gas GLP por horneada (2h ciclo)',
    unitHint: 'S/ / horneada',
    defaultStatus: 'medido',
    notes: 'Basado en rendimiento balón/tanque de 45 kg (S/ 23.83–35.00 según carga).',
  },
  {
    key: 'Quimicos_horneada',
    label: 'Químicos Pretratamiento (Pharus / Triple Cuba)',
    unitHint: 'S/ / horneada',
    defaultStatus: 'medido',
    notes: 'Factura Pharus + reposición mensual de cubas.',
  },
  {
    key: 'Energia_horneada',
    label: 'Energía Eléctrica Horno + Cabina + Extractor',
    unitHint: 'S/ / horneada',
    defaultStatus: 'supuesto',
    notes: 'Pendiente validar con pinza amperimétrica durante 2h de horneado.',
  },
  {
    key: 'EPP_horneada',
    label: 'EPP Operadores Pintura (Filtros / Guantes / Traje)',
    unitHint: 'S/ / horneada',
    defaultStatus: 'supuesto',
    notes: 'Prorrateo estimado sobre consumos mensuales de almacén.',
  },
  {
    key: 'Consumibles_horneada',
    label: 'Consumibles Colgado (Alambre / Ganchos / Limpieza)',
    unitHint: 'S/ / horneada',
    defaultStatus: 'supuesto',
    notes: 'Estimar pesando consumo real de alambre de colgado en 10 horneadas.',
  },
  {
    key: 'Recargo_decapado',
    label: 'Recargo Decapado / Remoción de Pintura Previa',
    unitHint: 'S/ / horneada',
    defaultStatus: 'supuesto',
    notes: 'Validar consumo de decapante + HH reales en piezas G2–G4.',
  },
];

interface CelindiUnifiedOvenPanelProps {
  paramPintura: CelindiParamPintura;
  paramPlanta: EstrumetalParametros;
  maquinas: EstrumetalMaquina[];
  unifiedTarifaHh: number;
  onUpdateParamPintura?: (updated: CelindiParamPintura) => void;
}

export const CelindiUnifiedOvenPanel: React.FC<CelindiUnifiedOvenPanelProps> = ({
  paramPintura,
  paramPlanta,
  maquinas,
  unifiedTarifaHh,
  onUpdateParamPintura,
}) => {
  const [simulatedBakesPerMonth, setSimulatedBakesPerMonth] = useState<number>(
    paramPintura.Horneadas_actuales_mes || 23
  );
  const [localValues, setLocalValues] = useState<CelindiParamPintura>(paramPintura);
  const [confidenceMap, setConfidenceMap] = useState<Record<string, DataConfidenceStatus>>(() => {
    const initial: Record<string, DataConfidenceStatus> = {};
    PLANT_MEASUREMENT_FIELDS.forEach((f) => {
      initial[f.key] = f.defaultStatus;
    });
    return initial;
  });

  const activePintura = onUpdateParamPintura ? paramPintura : localValues;

  const ovenEconomics = useMemo(
    () =>
      calculateUnifiedCelindiOvenEconomics(
        activePintura,
        paramPlanta,
        maquinas,
        simulatedBakesPerMonth
      ),
    [activePintura, paramPlanta, maquinas, simulatedBakesPerMonth]
  );

  const handleFieldValueChange = (
    key: MeasurementField['key'],
    val: number
  ) => {
    const cleanVal = Math.max(0, val);
    const next: CelindiParamPintura = {
      ...activePintura,
      [key]: cleanVal,
    };
    next.Costo_marginal_horneada =
      Math.round(
        ((next.GLP_horneada || 0) +
          (next.Quimicos_horneada || 0) +
          (next.Energia_horneada || 0) +
          (next.EPP_horneada || 0) +
          (next.Consumibles_horneada || 0)) *
          100
      ) / 100;

    setLocalValues(next);
    if (onUpdateParamPintura) {
      onUpdateParamPintura(next);
    }
  };

  const toggleConfidence = (key: string) => {
    setConfidenceMap((prev) => ({
      ...prev,
      [key]: prev[key] === 'medido' ? 'supuesto' : 'medido',
    }));
  };

  const measuredCount = Object.values(confidenceMap).filter((v) => v === 'medido').length;

  return (
    <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
            <Flame className="w-3.5 h-3.5" />
            <span>
              Motor Económico Unificado Celindi · Posesión de Horno + Alquiler Zona Pintura ({paramPlanta.Area_pintura_m2 ?? 150} m²) + Tarifa HH S/ {unifiedTarifaHh.toFixed(2)}/h
            </span>
          </div>
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            Costo Real por Horneada según Ocupación Mensual ({ovenEconomics.horneadasMesEvaluadas} / {ovenEconomics.capacidadMesHorneadas} horneadas · {ovenEconomics.ocupacionPct.toFixed(1)}%)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Combina el gasto marginal directo (S/ {ovenEconomics.marginalPorHorneada.toFixed(2)}) con la posesión mensual del horno (S/ {ovenEconomics.hornoDepMes.toFixed(2)}/mes) y el alquiler imputado de la zona de pintura (S/ {ovenEconomics.alquilerPinturaMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}/mes).
          </p>
        </div>

        {/* Occupancy Slider Control */}
        <div className="w-full sm:w-72 p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Ritmo Mensual</span>
            </span>
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
              {simulatedBakesPerMonth} horneadas/mes
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={ovenEconomics.capacidadMesHorneadas}
            step={1}
            value={simulatedBakesPerMonth}
            onChange={(e) => setSimulatedBakesPerMonth(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>10/mes</span>
            <span>Actual: 23</span>
            <span>50%: 52</span>
            <span>100%: {ovenEconomics.capacidadMesHorneadas}</span>
          </div>
        </div>
      </div>

      {/* 4 Unified Cost Layers per Bake */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
        <div
          className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
          data-fx-label="COSTO MARGINAL POR HORNEADA"
          data-fx-value={`S/ ${ovenEconomics.marginalPorHorneada.toFixed(2)}`}
          data-fx-row="GLP + Químicos + Energía + EPP + Consumibles"
          data-fx-formula={`# Costo Marginal Directo por Horneada\nmarginal = GLP(${activePintura.GLP_horneada}) + Quimicos(${activePintura.Quimicos_horneada}) + Energia(${activePintura.Energia_horneada}) + EPP(${activePintura.EPP_horneada}) + Consumibles(${activePintura.Consumibles_horneada})\nreturn round(marginal, 2)  # S/ ${ovenEconomics.marginalPorHorneada.toFixed(2)}`}
        >
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            1. Costo Marginal Directo
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            S/ {ovenEconomics.marginalPorHorneada.toFixed(2)} / horneada
          </div>
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            GLP, Pharus, energía, EPP y alambre
          </div>
        </div>

        <div
          className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
          data-fx-label="POSESIÓN HORNO POR HORNEADA"
          data-fx-value={`+S/ ${ovenEconomics.posesionHornoPorHorneada.toFixed(2)}`}
          data-fx-row={`${ovenEconomics.horneadasMesEvaluadas} horneadas/mes`}
          data-fx-formula={`# Costo de Posesión Horno Estacionario (S/ 190,000 / 12 años)\ndep_mes_horno = ${ovenEconomics.hornoDepMes.toFixed(2)}\nposesion_horneada = dep_mes_horno / ${ovenEconomics.horneadasMesEvaluadas}  # S/ ${ovenEconomics.posesionHornoPorHorneada.toFixed(2)}`}
        >
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            2. Posesión Horno ({ovenEconomics.horneadasMesEvaluadas}/mes)
          </div>
          <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
            +S/ {ovenEconomics.posesionHornoPorHorneada.toFixed(2)} / horneada
          </div>
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            S/ {ovenEconomics.hornoDepMes.toFixed(2)}/mes ÷ {ovenEconomics.horneadasMesEvaluadas} horneadas (Caja: S/ {ovenEconomics.costoCajaPorHorneada.toFixed(2)})
          </div>
        </div>

        <div
          className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
          data-fx-label="ALQUILER ZONA PINTURA POR HORNEADA"
          data-fx-value={`+S/ ${ovenEconomics.alquilerPorHorneada.toFixed(2)}`}
          data-fx-row={`${paramPlanta.Area_pintura_m2 ?? 150} m² VES`}
          data-fx-formula={`# Alquiler Oportunidad Zona Pintura (${paramPlanta.Area_pintura_m2 ?? 150} m²)\nalquiler_mes = ${ovenEconomics.alquilerPinturaMes.toFixed(2)}\nalquiler_horneada = alquiler_mes / ${ovenEconomics.horneadasMesEvaluadas}  # S/ ${ovenEconomics.alquilerPorHorneada.toFixed(2)}`}
        >
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            3. Alquiler Zona Pintura ({paramPlanta.Area_pintura_m2 ?? 150} m²)
          </div>
          <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
            +S/ {ovenEconomics.alquilerPorHorneada.toFixed(2)} / horneada
          </div>
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            S/ {ovenEconomics.alquilerPinturaMes.toLocaleString('es-PE', { maximumFractionDigits: 0 })}/mes ÷ {ovenEconomics.horneadasMesEvaluadas} horneadas
          </div>
        </div>

        <div
          className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
          data-fx-label="COSTO ECONÓMICO HORNEADA Y EQUILIBRIO"
          data-fx-value={`S/ ${ovenEconomics.costoEconomicoPorHorneada.toFixed(2)}`}
          data-fx-row={`Equilibrio con ${(activePintura.Comision_pct * 100).toFixed(0)}% comisión`}
          data-fx-formula={`# Costo Económico Total y Equilibrio Comercial\ncosto_economico = ${ovenEconomics.marginalPorHorneada.toFixed(2)} + ${ovenEconomics.posesionHornoPorHorneada.toFixed(2)} + ${ovenEconomics.alquilerPorHorneada.toFixed(2)}  # S/ ${ovenEconomics.costoEconomicoPorHorneada.toFixed(2)}\nequilibrio_comision = costo_economico / (1 - ${activePintura.Comision_pct.toFixed(2)})  # S/ ${ovenEconomics.precioEquilibrioEconomicoConComision.toFixed(2)}`}
        >
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
            4. Costo Económico / Equilibrio 20%
          </div>
          <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            S/ {ovenEconomics.costoEconomicoPorHorneada.toFixed(2)} → S/ {ovenEconomics.precioEquilibrioEconomicoConComision.toFixed(2)}
          </div>
          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Tarifa horno unificada: S/ {ovenEconomics.tarifaHornoHoraUnificada.toFixed(2)}/h
          </div>
        </div>
      </div>

      {/* Interactive Occupancy Curve + Field Measurement Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Occupancy Curve (4 steps) */}
        <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
          <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
            <span>Curva de Dilución por Ocupación del Horno</span>
            <span className="font-mono text-[10.5px] text-slate-500">Clic para simular</span>
          </div>
          <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10.5px] text-slate-500">
                <th className="py-2 px-2.5 font-sans font-semibold">Escenario</th>
                <th className="py-2 px-2 text-right font-semibold">Horneadas</th>
                <th className="py-2 px-2 text-right font-semibold">Posesión</th>
                <th className="py-2 px-2 text-right font-semibold">Alquiler</th>
                <th className="py-2 px-2.5 text-right font-semibold">Económico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {ovenEconomics.curvaOcupacion.map((step) => {
                const isSelected = step.horneadasMes === simulatedBakesPerMonth;
                return (
                  <tr
                    key={step.label}
                    onClick={() => setSimulatedBakesPerMonth(step.horneadasMes)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-500/10 dark:bg-sky-500/15 font-bold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2 px-2.5 font-sans text-slate-800 dark:text-slate-200">
                      {step.label}
                    </td>
                    <td className="py-2 px-2 text-right text-slate-700 dark:text-slate-300">
                      {step.horneadasMes} ({step.ocupacionPct.toFixed(0)}%)
                    </td>
                    <td className="py-2 px-2 text-right text-amber-600 dark:text-amber-400">
                      S/ {step.posesionHorneada.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right text-sky-600 dark:text-sky-400">
                      S/ {step.alquilerHorneada.toFixed(2)}
                    </td>
                    <td className="py-2 px-2.5 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                      S/ {step.costoEconomicoHorneada.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Right: Field Measurement Audit Table (Medido vs Supuesto) */}
        <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
          <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Registro de Medición Real en Planta: Dato Medido vs. Supuesto</span>
            </span>
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
              {measuredCount} de {PLANT_MEASUREMENT_FIELDS.length} variables medidas en campo
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {PLANT_MEASUREMENT_FIELDS.map((field) => {
              const status = confidenceMap[field.key] || 'supuesto';
              const value = Number(activePintura[field.key] || 0);
              return (
                <div
                  key={field.key}
                  className="px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {field.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {field.notes}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={value}
                      onChange={(e) =>
                        handleFieldValueChange(field.key, Number(e.target.value) || 0)
                      }
                      className="w-24 px-2 py-1 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => toggleConfidence(field.key)}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                        status === 'medido'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
                      }`}
                      title="Haz clic para cambiar entre Medido en planta y Supuesto"
                    >
                      {status === 'medido' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Medido</span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="w-3 h-3" />
                          <span>Supuesto</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CelindiUnifiedOvenPanel;
