import React from 'react';
import {
  Building2,
  Calculator,
  CheckCircle2,
  Layers,
  Percent,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { EstrumetalParametros } from '../utils/gristDataLoader';
import {
  EconomicCostMode,
  UnifiedPlantRates,
} from '../utils/economicCostingEngine';

interface EconomicCostingFacilityPanelProps {
  parametros: EstrumetalParametros;
  unifiedRates: UnifiedPlantRates;
  onUpdateParametros?: React.Dispatch<React.SetStateAction<EstrumetalParametros>>;
}

export const EconomicCostingFacilityPanel: React.FC<EconomicCostingFacilityPanelProps> = ({
  parametros,
  unifiedRates,
  onUpdateParametros,
}) => {
  const { facility } = unifiedRates;
  const activeMode: EconomicCostMode = parametros.Modo_costo_activo ?? 'economico';

  const patchParam = (patch: Partial<EstrumetalParametros>) => {
    if (!onUpdateParametros) return;
    onUpdateParametros((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  return (
    <div className="lg:col-span-3 space-y-4">
      {/* ===================================================================
          BLOCK A: CENTRO DE COSTOS INMOBILIARIOS (1,403.86 m² VES)
         =================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              <span>
                Centro de Costos Inmobiliarios · Terreno Propio Villa El Salvador ({facility.areaTotalM2.toFixed(2)} m²)
              </span>
            </div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Costo de Oportunidad de Local Propio: Almacén 1 (Material) + Planta Metal (HH) + Zona Pintura (Horno)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Separa el área de Almacén 1 ({facility.areaAlmacen1M2.toFixed(0)} m²) como recargo de almacenaje sobre el material directo, y asigna los{' '}
              {(facility.areaPlantaMetalM2 + facility.areaPinturaM2).toFixed(2)} m² productivos a Planta Metalmecánica y Zona Pintura Celindi.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">Alquiler Oportunidad Total:</span>
            <span
              className="grist-cell-fx px-2.5 py-1 rounded font-bold cursor-pointer"
              data-fx-label="ALQUILER INMUEBLE VES TOTAL"
              data-fx-row={`${facility.areaTotalM2.toFixed(2)} m² × S/ ${facility.tarifaM2Pen.toFixed(2)}/m²`}
              data-fx-formula={`# Costo de Oportunidad Inmueble VES\nalquiler_total = ${facility.areaTotalM2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerTotalMesPen.toFixed(2)} / mes\nalmacen_1 = ${facility.areaAlmacen1M2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerAlmacen1MesPen.toFixed(2)} -> +${(facility.recargoAlmacen1Pct * 100).toFixed(2)}% material\nplanta_metal = ${facility.areaPlantaMetalM2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerPlantaMetalMesPen.toFixed(2)} -> Tarifa HH\nzona_pintura = ${facility.areaPinturaM2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerPinturaMesPen.toFixed(2)} -> Celindi`}
            >
              S/ {facility.alquilerTotalMesPen.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / mes
            </span>
          </div>
        </div>

        {/* Editable Area & Rate Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Terreno Total (m²)
            </label>
            <input
              type="number"
              step="0.01"
              min={100}
              value={parametros.Area_total_m2 ?? 1403.86}
              onChange={(e) => patchParam({ Area_total_m2: Math.max(100, Number(e.target.value) || 1403.86) })}
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Almacén 1 (m²) → Material
            </label>
            <input
              type="number"
              step="1"
              min={0}
              value={parametros.Area_almacen1_m2 ?? 240}
              onChange={(e) => patchParam({ Area_almacen1_m2: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Zona Pintura (m²) → Horno
            </label>
            <input
              type="number"
              step="1"
              min={0}
              value={parametros.Area_pintura_m2 ?? 150}
              onChange={(e) => patchParam({ Area_pintura_m2: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Planta Metal (m² auto)
            </label>
            <div className="w-full px-2.5 py-1.5 font-mono font-bold text-right tabular-nums bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200">
              {facility.areaPlantaMetalM2.toFixed(2)} m²
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Tarifa VES (S/ / m²) · USD {facility.tarifaM2Usd.toFixed(2)}
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              value={parametros.Tarifa_alquiler_m2_pen ?? 22}
              onChange={(e) => patchParam({ Tarifa_alquiler_m2_pen: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Compra Material Est. (S//mes)
            </label>
            <input
              type="number"
              step="1000"
              min={1000}
              value={parametros.Compra_material_mensual_est ?? 66000}
              onChange={(e) =>
                patchParam({ Compra_material_mensual_est: Math.max(1000, Number(e.target.value) || 66000) })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Proportional Area Distribution Bar */}
        <div className="space-y-1.5">
          <div className="h-3 w-full rounded overflow-hidden flex bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div
              style={{ width: `${facility.pctAlmacen1}%` }}
              className="bg-amber-500 h-full transition-all"
              title={`Almacén 1: ${facility.areaAlmacen1M2.toFixed(2)} m² (${facility.pctAlmacen1.toFixed(1)}%)`}
            />
            <div
              style={{ width: `${facility.pctPlantaMetal}%` }}
              className="bg-sky-600 h-full transition-all"
              title={`Planta Metalmecánica: ${facility.areaPlantaMetalM2.toFixed(2)} m² (${facility.pctPlantaMetal.toFixed(1)}%)`}
            />
            <div
              style={{ width: `${facility.pctPintura}%` }}
              className="bg-emerald-600 h-full transition-all"
              title={`Zona Pintura Celindi: ${facility.areaPinturaM2.toFixed(2)} m² (${facility.pctPintura.toFixed(1)}%)`}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
            <span>
              <strong className="text-amber-600 dark:text-amber-400">■ Almacén 1:</strong> {facility.areaAlmacen1M2.toFixed(0)} m² ({facility.pctAlmacen1.toFixed(1)}%)
            </span>
            <span>
              <strong className="text-sky-600 dark:text-sky-400">■ Planta Metalmecánica:</strong> {facility.areaPlantaMetalM2.toFixed(2)} m² ({facility.pctPlantaMetal.toFixed(1)}%)
            </span>
            <span>
              <strong className="text-emerald-600 dark:text-emerald-400">■ Zona Pintura Celindi:</strong> {facility.areaPinturaM2.toFixed(0)} m² ({facility.pctPintura.toFixed(1)}%)
            </span>
          </div>
        </div>

        {/* 3 Imputation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="RECARGO ALMACÉN 1 (MATERIAL)"
            data-fx-value={`+${(facility.recargoAlmacen1Pct * 100).toFixed(2)}%`}
            data-fx-row={`Almacén 1 (${facility.areaAlmacen1M2.toFixed(0)} m²)`}
            data-fx-formula={`# Recargo Almacén 1 sobre Material Directo\nalquiler_almacen = ${facility.areaAlmacen1M2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerAlmacen1MesPen.toFixed(2)} / mes\nrecargo_material_pct = alquiler_almacen / ${facility.compraMaterialMensualEst.toFixed(2)}  # +${(facility.recargoAlmacen1Pct * 100).toFixed(2)}%`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              1. Almacén 1 ({facility.areaAlmacen1M2.toFixed(0)} m²) → Recargo Material
            </div>
            <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              +{(facility.recargoAlmacen1Pct * 100).toFixed(2)}% sobre material
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              S/ {facility.alquilerAlmacen1MesPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}/mes ÷ S/ {facility.compraMaterialMensualEst.toLocaleString('es-PE')} compras
            </div>
          </div>

          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="ALQUILER PLANTA METALMECÁNICA"
            data-fx-value={`S/ ${facility.alquilerPlantaMetalMesPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
            data-fx-row={`Planta Metal (${facility.areaPlantaMetalM2.toFixed(2)} m²)`}
            data-fx-formula={`# Alquiler Imputado Planta Metalmecánica\nalquiler_planta = ${facility.areaPlantaMetalM2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerPlantaMetalMesPen.toFixed(2)} / mes\nsobrecosto_hh = alquiler_planta / ${unifiedRates.hhFacturablesMes.toFixed(2)}  # +S/ ${unifiedRates.sobrecostoAlquilerHh.toFixed(2)} / HH`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              2. Planta Metal ({facility.areaPlantaMetalM2.toFixed(2)} m²) → Tarifa HH
            </div>
            <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
              S/ {facility.alquilerPlantaMetalMesPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Agrega +S/ {unifiedRates.sobrecostoAlquilerHh.toFixed(2)}/HH sobre {unifiedRates.hhFacturablesMes.toFixed(1)} HH facturables
            </div>
          </div>

          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="ALQUILER ZONA PINTURA CELINDI"
            data-fx-value={`S/ ${facility.alquilerPinturaMesPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
            data-fx-row={`Zona Pintura (${facility.areaPinturaM2.toFixed(0)} m²)`}
            data-fx-formula={`# Alquiler Zona Pintura Celindi (Horno + Cabina + Tinas)\nalquiler_pintura = ${facility.areaPinturaM2.toFixed(2)} * ${facility.tarifaM2Pen.toFixed(2)}  # S/ ${facility.alquilerPinturaMesPen.toFixed(2)} / mes\npor_horneada_23 = alquiler_pintura / 23  # S/ ${(facility.alquilerPinturaMesPen / 23).toFixed(2)} / horneada`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              3. Zona Pintura ({facility.areaPinturaM2.toFixed(0)} m²) → Celindi
            </div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              S/ {facility.alquilerPinturaMesPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              S/ {(facility.alquilerPinturaMesPen / 23).toFixed(2)}/horneada al ritmo actual (23/mes)
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          BLOCK B: LIMPIEZA DE LUZ + FUENTE ÚNICA HH (82% EFICIENCIA)
         =================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              <Zap className="w-3.5 h-3.5" />
              <span>Fuente Única de Verdad HH · Sin Doble Conteo Eléctrico · Sincronizada en los 4 Cotizadores</span>
            </div>
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Limpieza de Recibo Eléctrico en Fijos y Eficiencia Facturable Real ({(unifiedRates.eficienciaHhPct * 100).toFixed(0)}%)
            </h3>
          </div>

          {/* Dual Economic vs Cash Toggle */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => patchParam({ Modo_costo_activo: 'economico' })}
              className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer ${
                activeMode === 'economico'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Económico Completo (S/ {unifiedRates.tarifaHhEconomica.toFixed(2)}/HH)
            </button>
            <button
              type="button"
              onClick={() => patchParam({ Modo_costo_activo: 'caja' })}
              className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer ${
                activeMode === 'caja'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Piso de Caja Sin Alquiler (S/ {unifiedRates.tarifaHhCaja.toFixed(2)}/HH)
            </button>
          </div>
        </div>

        {/* Inputs Row: Electrical Deduction + Billable Efficiency */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-slate-800 dark:text-slate-200">
                Energía Fuerza Motriz a Deducir de Fijos_mes (S/ {unifiedRates.fijosBrutosMes.toLocaleString('es-PE')})
              </label>
              <button
                type="button"
                onClick={() =>
                  patchParam({
                    Luz_maquinas_deducible_mes: unifiedRates.luzMaquinasSugeridaParqueMes,
                  })
                }
                className="text-[11px] font-mono text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Aplicar sugerido parque (S/ {unifiedRates.luzMaquinasSugeridaParqueMes.toFixed(0)})
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="100"
                min={0}
                max={unifiedRates.fijosBrutosMes}
                value={parametros.Luz_maquinas_deducible_mes ?? 2800}
                onChange={(e) =>
                  patchParam({
                    Luz_maquinas_deducible_mes: Math.min(
                      unifiedRates.fijosBrutosMes,
                      Math.max(0, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-36 px-2.5 py-1.5 font-mono font-bold text-right tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Evita cobrar dos veces la electricidad de máquinas (ya incluida en kW × S/ {(parametros.Tarifa_energia_kwh || 0.65).toFixed(2)}/kWh).
              </span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-slate-800 dark:text-slate-200">
                Eficiencia Facturable Real de Mano de Obra (%)
              </label>
              <div className="flex items-center gap-1 font-mono text-[10.5px]">
                {[75, 82, 90, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => patchParam({ Eficiencia_hh_pct: pct / 100 })}
                    className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                      Math.round(unifiedRates.eficienciaHhPct * 100) === pct
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="1"
                min={50}
                max={100}
                value={Math.round((parametros.Eficiencia_hh_pct ?? 0.82) * 100)}
                onChange={(e) =>
                  patchParam({
                    Eficiencia_hh_pct: Math.min(1, Math.max(0.5, (Number(e.target.value) || 82) / 100)),
                  })
                }
                className="w-24 px-2.5 py-1.5 font-mono font-bold text-right tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {unifiedRates.hhTeoricasMes.toFixed(1)} HH teóricas × {(unifiedRates.eficienciaHhPct * 100).toFixed(0)}% ={' '}
                <strong className="font-mono text-slate-800 dark:text-slate-200">
                  {unifiedRates.hhFacturablesMes.toFixed(2)} HH facturables/mes
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* 4 Unified Rate KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="FIJOS LIMPIOS SIN LUZ MÁQUINAS"
            data-fx-value={`S/ ${unifiedRates.fijosLimpiosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
            data-fx-row="Pozo de Conversión Mensual"
            data-fx-formula={`# Limpieza de Doble Conteo Eléctrico\nfijos_limpios = ${unifiedRates.fijosBrutosMes.toFixed(2)} - ${unifiedRates.luzMaquinasDeducidaMes.toFixed(2)}  # S/ ${unifiedRates.fijosLimpiosMes.toFixed(2)} / mes\npozo_caja = Planilla + fijos_limpios + CIF + Oficina  # S/ ${unifiedRates.pozoCajaMes.toFixed(2)}`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              1. Fijos Limpios (Sin Luz Fuerza Motriz)
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              S/ {unifiedRates.fijosLimpiosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Bruto S/ {unifiedRates.fijosBrutosMes.toFixed(0)} − Luz Máq. S/ {unifiedRates.luzMaquinasDeducidaMes.toFixed(0)}
            </div>
          </div>

          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="HH FACTURABLES REALES"
            data-fx-value={`${unifiedRates.hhFacturablesMes.toFixed(2)} HH`}
            data-fx-row={`Eficiencia ${(unifiedRates.eficienciaHhPct * 100).toFixed(0)}%`}
            data-fx-formula={`# Capacidad Facturable Real (Descuenta traslados, limpieza y tiempos muertos)\nhh_facturables = ${unifiedRates.hhTeoricasMes.toFixed(2)} * ${unifiedRates.eficienciaHhPct.toFixed(2)}  # ${unifiedRates.hhFacturablesMes.toFixed(2)} HH / mes`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              2. HH Facturables Reales / mes
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {unifiedRates.hhFacturablesMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })} HH
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              De {unifiedRates.hhTeoricasMes.toFixed(1)} HH teóricas ({(unifiedRates.eficienciaHhPct * 100).toFixed(0)}% productivo)
            </div>
          </div>

          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="TARIFA HH DE CAJA (SIN ALQUILER)"
            data-fx-value={`S/ ${unifiedRates.tarifaHhCaja.toFixed(2)} / HH`}
            data-fx-row="Piso de Supervivencia"
            data-fx-formula={`# Tarifa Hora-Hombre de Caja (Desembolso Efectivo)\npozo_caja = ${unifiedRates.pozoCajaMes.toFixed(2)}\ntarifa_hh_caja = pozo_caja / ${unifiedRates.hhFacturablesMes.toFixed(2)}  # S/ ${unifiedRates.tarifaHhCaja.toFixed(2)} / HH`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              3. Tarifa HH de Caja (Desembolso)
            </div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              S/ {unifiedRates.tarifaHhCaja.toFixed(2)} / HH
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Pozo Caja S/ {unifiedRates.pozoCajaMes.toLocaleString('es-PE', { maximumFractionDigits: 0 })} ÷ {unifiedRates.hhFacturablesMes.toFixed(0)} HH
            </div>
          </div>

          <div
            className="grist-cell-fx p-3 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
            data-fx-label="TARIFA HH ECONÓMICA COMPLETA"
            data-fx-value={`S/ ${unifiedRates.tarifaHhEconomica.toFixed(2)} / HH`}
            data-fx-row="Incluye 1,013.86 m² Planta Metal"
            data-fx-formula={`# Tarifa Hora-Hombre Económica Completa\npozo_economico = ${unifiedRates.pozoCajaMes.toFixed(2)} + ${facility.alquilerPlantaMetalMesPen.toFixed(2)}  # S/ ${unifiedRates.pozoEconomicoMetalMes.toFixed(2)}\ntarifa_hh_economica = pozo_economico / ${unifiedRates.hhFacturablesMes.toFixed(2)}  # S/ ${unifiedRates.tarifaHhEconomica.toFixed(2)} / HH`}
          >
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
              4. Tarifa HH Económica (Con Local VES)
            </div>
            <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5">
              S/ {unifiedRates.tarifaHhEconomica.toFixed(2)} / HH
            </div>
            <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Pozo S/ {unifiedRates.pozoEconomicoMetalMes.toLocaleString('es-PE', { maximumFractionDigits: 0 })} (+S/ {unifiedRates.sobrecostoAlquilerHh.toFixed(2)}/HH alquiler)
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          BLOCK C: MERMAS POR FAMILIA & PARÁMETROS FINANCIEROS DE CRÉDITO
         =================================================================== */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
              Mermas Diferenciadas por Familia de Material y Costo Financiero de Crédito
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Activo en Costeo Estrumetal, QuickSheet, Pintura y Excel</span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Merma Alambre (%)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={40}
              value={Number(((parametros.Merma_alambre ?? 0.045) * 100).toFixed(1))}
              onChange={(e) =>
                patchParam({ Merma_alambre: Math.max(0, (Number(e.target.value) || 0) / 100) })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Merma Plancha / Láser (%)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={45}
              value={Number(((parametros.Merma_plancha_laser ?? 0.15) * 100).toFixed(1))}
              onChange={(e) =>
                patchParam({ Merma_plancha_laser: Math.max(0, (Number(e.target.value) || 0) / 100) })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Merma Tubos / Perfiles (%)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={40}
              value={Number(((parametros.Merma_tubo_perfil ?? 0.08) * 100).toFixed(1))}
              onChange={(e) =>
                patchParam({ Merma_tubo_perfil: Math.max(0, (Number(e.target.value) || 0) / 100) })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              Merma Pintura Polvo (%)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={40}
              value={Number(((parametros.Merma_pintura_polvo ?? 0.12) * 100).toFixed(1))}
              onChange={(e) =>
                patchParam({ Merma_pintura_polvo: Math.max(0, (Number(e.target.value) || 0) / 100) })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Percent className="w-3 h-3 text-amber-500" />
              <span>Tasa Capital (%/mes)</span>
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={Number(((parametros.Tasa_capital_trabajo_mensual ?? 0.02) * 100).toFixed(2))}
              onChange={(e) =>
                patchParam({
                  Tasa_capital_trabajo_mensual: Math.max(0, (Number(e.target.value) || 0) / 100),
                })
              }
              className="w-full px-2.5 py-1.5 font-mono font-semibold text-right tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={parametros.Incluir_impacto_detraccion ?? true}
                onChange={(e) => patchParam({ Incluir_impacto_detraccion: e.target.checked })}
                className="rounded border-slate-400"
              />
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 leading-tight">
                Impacto Detracción (10%)
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EconomicCostingFacilityPanel;
