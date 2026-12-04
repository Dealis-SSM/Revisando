import React, { useState } from 'react';
import { Database, Link2, Sliders, X } from 'lucide-react';
import {
  MachineResource,
  OxidationMethodSpec,
  PaintParameters,
  RawMaterialItem,
  calculateMachineHourlyRate,
} from '../utils/erpEngine';

interface GristModelParametersSheetProps {
  isOpen: boolean;
  onClose: () => void;
  tariffHHPen: number;
  onChangeTariffHH: (val: number) => void;
  exchangeRate: number;
  defaultMarginPct?: number;
  onChangeDefaultMarginPct?: (val: number) => void;
  hoursPerDay?: number;
  onChangeHoursPerDay?: (val: number) => void;
  rawMaterials: RawMaterialItem[];
  onUpdateRawMaterials?: (updated: RawMaterialItem[]) => void;
  machines: MachineResource[];
  onUpdateMachines?: (updated: MachineResource[]) => void;
  paintParams?: PaintParameters;
  onUpdatePaintParams?: (updated: PaintParameters) => void;
  oxidationMethods?: OxidationMethodSpec[];
  onUpdateOxidationMethods?: (updated: OxidationMethodSpec[]) => void;
}

export const GristModelParametersSheet: React.FC<GristModelParametersSheetProps> = ({
  isOpen,
  onClose,
  tariffHHPen,
  onChangeTariffHH,
  exchangeRate,
  defaultMarginPct = 40,
  onChangeDefaultMarginPct,
  hoursPerDay = 8.5,
  onChangeHoursPerDay,
  rawMaterials,
  onUpdateRawMaterials,
  machines,
  onUpdateMachines,
  paintParams,
  onUpdatePaintParams,
  oxidationMethods,
  onUpdateOxidationMethods,
}) => {
  const [activeSheet, setActiveSheet] = useState<
    'constantes' | 'materiales_ref' | 'maquinas_fror' | 'pintura_g0_g4'
  >('constantes');
  const [steelDensity, setSteelDensity] = useState<number>(7.85);
  const [defaultScrapPct, setDefaultScrapPct] = useState<number>(8.0);
  const [igvPct, setIgvPct] = useState<number>(18.0);
  const [activeFormulaNote, setActiveFormulaNote] = useState<string>(
    'fx [$Peso_Teorico_Kg] = ($Largo_mm / 1000) * ($Ancho_mm / 1000) * $Espesor_mm * $Densidad_Acero (7.85 kg/dm³)'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-6xl rounded border border-slate-400 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Grist Relational Command Header */}
        <div className="bg-[#0F172A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-sky-400 uppercase tracking-wider">
              <Database className="w-3.5 h-3.5" />
              <span>Motor Relacional de Parámetros (Estilo Grist / Go Structs)</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white uppercase mt-0.5">
              Configuración de Parámetros Clave y Tablas Maestras Vinculadas (`$Campo` & `🔗 Ref`)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-medium cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cerrar Hoja de Parámetros</span>
          </button>
        </div>

        {/* Formula & Relational Inspector Bar (`fx`) */}
        <div className="bg-slate-100 border-b border-slate-300 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded-xs bg-[#0F172A] text-sky-400 font-bold text-[11px]">
              fx GRIST
            </span>
            <span className="text-slate-800 truncate">{activeFormulaNote}</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 inline-block bg-white border border-slate-400 rounded-2xs" />
              Blanco = Parámetro Editable
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 inline-block bg-[#DDE5ED] border-b border-dashed border-slate-600 rounded-2xs" />
              Acero (#DDE5ED) = Calculado por Fórmula (Clic para auditar)
            </span>
          </div>
        </div>

        {/* Sheet Selector Tabs */}
        <div className="bg-slate-200 border-b border-slate-300 px-4 py-1.5 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveSheet('constantes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
              activeSheet === 'constantes'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>01. Constantes Globales del Modelo ($PARAMS)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('materiales_ref')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
              activeSheet === 'materiales_ref'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>02. Tabla Relacional: Materia Prima ({rawMaterials.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('maquinas_fror')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
              activeSheet === 'maquinas_fror'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>03. Tabla Relacional: Máquinas y FROR ({machines.length})</span>
          </button>
          {paintParams && (
            <button
              type="button"
              onClick={() => setActiveSheet('pintura_g0_g4')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-semibold cursor-pointer transition-colors ${
                activeSheet === 'pintura_g0_g4'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>04. Parámetros Horno GLP & Decapado G0–G4</span>
            </button>
          )}
        </div>

        {/* Body Content */}
        <div className="p-4 overflow-y-auto flex-1 bg-[#E2E8F0]">
          {activeSheet === 'constantes' && (
            <div className="erp-panel overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className="grist-th w-48">$ID_PARAMETRO</th>
                    <th className="grist-th">DESCRIPCIÓN TÉCNICA EN EL MODELO</th>
                    <th className="grist-th text-right w-36"># VALOR EDITABLE</th>
                    <th className="grist-th w-24">UNIDAD</th>
                    <th className="grist-th text-right w-44">fx VALOR DERIVADO</th>
                    <th className="grist-th">FÓRMULA DE COLUMNA VINCULADA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 bg-white">
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Tarifa_HH_Planta
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Costo Hora-Hombre productivo sincronizado con Planilla Régimen General + SCTR
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.1"
                        value={tariffHHPen}
                        onChange={(e) => onChangeTariffHH(Math.max(1, Number(e.target.value) || 28.06))}
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      S/ / HH
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Tarifa_HH_USD] = $Tarifa_HH_Planta (${tariffHHPen}) / $Tipo_Cambio (${exchangeRate}) = US$ ${(
                            tariffHHPen / exchangeRate
                          ).toFixed(2)}/HH`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      US$ {(tariffHHPen / exchangeRate).toFixed(2)} / HH
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>$Horas_Proceso * $Operarios * $Tarifa_HH_Planta</code>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Horas_Jornada_Dia
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Horas efectivas por turno diario para conversión de tiempos expresados en días
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.5"
                        value={hoursPerDay}
                        onChange={(e) =>
                          onChangeHoursPerDay?.(Math.max(1, Number(e.target.value) || 8.5))
                        }
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      h / día
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Capacidad_Semanal] = $Horas_Jornada_Dia (${hoursPerDay}) * 6 días = ${(
                            hoursPerDay * 6
                          ).toFixed(1)} h/sem`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      {(hoursPerDay * 6).toFixed(1)} h / sem
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>IF($Unidad == "días", $Tiempo * $Horas_Jornada_Dia, $Tiempo)</code>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Margen_Base_Pct
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Margen comercial sobre el valor de venta (`Precio = Costo / (1 - Margen)`)
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="1"
                        value={defaultMarginPct}
                        onChange={(e) =>
                          onChangeDefaultMarginPct?.(
                            Math.min(85, Math.max(5, Number(e.target.value) || 40))
                          )
                        }
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      % venta
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Factor_Markup] = 1 / (1 - $Margen_Base_Pct/100) = ${(
                            1 /
                            (1 - defaultMarginPct / 100)
                          ).toFixed(3)}x sobre costo directo`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      Markup {((defaultMarginPct / (100 - defaultMarginPct)) * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>$Costo_Directo / (1 - $Margen_Base_Pct / 100)</code>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Densidad_Acero
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Peso específico del acero al carbono / galvanizado para desarrollo de planchas
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.05"
                        value={steelDensity}
                        onChange={(e) => setSteelDensity(Number(e.target.value) || 7.85)}
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      g/cm³
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Peso_Plancha_2400x1200_1.5mm] = 2.4 * 1.2 * 1.5 * ${steelDensity} = ${(
                            2.4 *
                            1.2 *
                            1.5 *
                            steelDensity
                          ).toFixed(2)} kg`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      {(2.4 * 1.2 * 1.5 * steelDensity).toFixed(2)} kg (e=1.5)
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>($Largo_m * $Ancho_m * $Espesor_mm) * $Densidad_Acero</code>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Merma_Corte_CNC
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Factor de retazo / esqueleto en punzonado ANUPRESS y corte guillotina Durma
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="0.5"
                        value={defaultScrapPct}
                        onChange={(e) => setDefaultScrapPct(Number(e.target.value) || 0)}
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      %
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Aprovechamiento_Plancha] = 100% - $Merma_Corte_CNC (${defaultScrapPct}%) = ${(
                            100 - defaultScrapPct
                          ).toFixed(1)}% útil`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      {(100 - defaultScrapPct).toFixed(1)}% neto
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>$Consumo_Neto * (1 + $Merma_Corte_CNC / 100)</code>
                    </td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                      $Impuesto_IGV
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                      Impuesto General a las Ventas aplicable a cotizaciones nacionales (Perú)
                    </td>
                    <td className="py-1.5 px-2.5 text-right border-r border-slate-200">
                      <input
                        type="number"
                        step="1"
                        value={igvPct}
                        onChange={(e) => setIgvPct(Number(e.target.value) || 18)}
                        className="w-28 grist-cell-input text-right font-mono font-bold tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 border-r border-slate-200">
                      %
                    </td>
                    <td
                      onClick={() =>
                        setActiveFormulaNote(
                          `fx [$Total_Con_IGV] = $Valor_Venta * (1 + ${igvPct}/100) = $Valor_Venta * ${(
                            1 +
                            igvPct / 100
                          ).toFixed(2)}`
                        )
                      }
                      className="py-2 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                    >
                      × {(1 + igvPct / 100).toFixed(2)}
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">
                      <code>ROUND($Valor_Venta_Sin_IGV * (1 + $Impuesto_IGV / 100), 2)</code>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {activeSheet === 'materiales_ref' && (
            <div className="erp-panel overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className="grist-th">🔗 SKU (CLAVE RELACIONAL)</th>
                    <th className="grist-th">DESCRIPCIÓN DE MATERIA PRIMA / CONSUMIBLE</th>
                    <th className="grist-th">CATEGORÍA</th>
                    <th className="grist-th text-right"># PRECIO S/</th>
                    <th className="grist-th text-right"># PRECIO US$</th>
                    <th className="grist-th text-right">fx EQUIVALENTE S/</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 bg-white">
                  {rawMaterials.map((rm) => {
                    const eqPen =
                      rm.pricePen !== null && rm.pricePen > 0
                        ? rm.pricePen
                        : (rm.priceUsd || 0) * exchangeRate;
                    return (
                      <tr key={rm.id} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                          {rm.sku}
                        </td>
                        <td className="py-1.5 px-3 font-medium text-slate-900 border-r border-slate-200">
                          {rm.name}
                        </td>
                        <td className="py-1.5 px-3 text-xs text-slate-600 border-r border-slate-200">
                          {rm.category}
                        </td>
                        <td className="py-1 px-2 text-right border-r border-slate-200">
                          <input
                            type="number"
                            step="0.1"
                            value={rm.pricePen ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              if (!onUpdateRawMaterials) return;
                              const val =
                                e.target.value === '' ? null : Number(e.target.value);
                              onUpdateRawMaterials(
                                rawMaterials.map((item) =>
                                  item.id === rm.id ? { ...item, pricePen: val } : item
                                )
                              );
                            }}
                            className="w-24 grist-cell-input text-right font-mono tabular-nums"
                          />
                        </td>
                        <td className="py-1 px-2 text-right border-r border-slate-200">
                          <input
                            type="number"
                            step="0.1"
                            value={rm.priceUsd ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              if (!onUpdateRawMaterials) return;
                              const val =
                                e.target.value === '' ? null : Number(e.target.value);
                              onUpdateRawMaterials(
                                rawMaterials.map((item) =>
                                  item.id === rm.id ? { ...item, priceUsd: val } : item
                                )
                              );
                            }}
                            className="w-24 grist-cell-input text-right font-mono tabular-nums"
                          />
                        </td>
                        <td
                          onClick={() =>
                            setActiveFormulaNote(
                              `fx [${rm.sku}.Precio_Efectivo_PEN] = IF($Precio_PEN > 0, $Precio_PEN, $Precio_USD * ${exchangeRate}) = S/ ${eqPen.toFixed(
                                2
                              )}`
                            )
                          }
                          className="py-1.5 px-3 text-right grist-cell-fx font-bold"
                        >
                          S/ {eqPen.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeSheet === 'maquinas_fror' && (
            <div className="erp-panel overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className="grist-th">🔗 CÓDIGO</th>
                    <th className="grist-th">ESTACIÓN / MÁQUINA CNC</th>
                    <th className="grist-th text-right"># REPOSICIÓN US$</th>
                    <th className="grist-th text-right"># POTENCIA kW</th>
                    <th className="grist-th text-right"># AIRE+MANT S//H</th>
                    <th className="grist-th text-right">fx TARIFA FROR S//H</th>
                    <th className="grist-th text-right">fx TARIFA US$/H</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 bg-white">
                  {machines.map((m) => {
                    const rate = calculateMachineHourlyRate(m, exchangeRate);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-mono font-bold text-slate-900 border-r border-slate-200">
                          {m.code}
                        </td>
                        <td className="py-1.5 px-3 font-medium text-slate-900 border-r border-slate-200">
                          {m.name}
                        </td>
                        <td className="py-1 px-2 text-right border-r border-slate-200">
                          <input
                            type="number"
                            step="500"
                            value={m.replacementValueUsd}
                            onChange={(e) => {
                              if (!onUpdateMachines) return;
                              onUpdateMachines(
                                machines.map((item) =>
                                  item.id === m.id
                                    ? {
                                        ...item,
                                        replacementValueUsd: Number(e.target.value) || 0,
                                      }
                                    : item
                                )
                              );
                            }}
                            className="w-28 grist-cell-input text-right font-mono font-semibold tabular-nums"
                          />
                        </td>
                        <td className="py-1 px-2 text-right border-r border-slate-200">
                          <input
                            type="number"
                            step="0.5"
                            value={m.powerKw}
                            onChange={(e) => {
                              if (!onUpdateMachines) return;
                              onUpdateMachines(
                                machines.map((item) =>
                                  item.id === m.id
                                    ? { ...item, powerKw: Number(e.target.value) || 0 }
                                    : item
                                )
                              );
                            }}
                            className="w-20 grist-cell-input text-right font-mono tabular-nums"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono text-slate-700 border-r border-slate-200">
                          S/ {(m.compressedAirPenPerHour + m.maintenancePenPerHour).toFixed(2)}
                        </td>
                        <td
                          onClick={() =>
                            setActiveFormulaNote(
                              `fx [${m.code}.Tarifa_FROR] = Depreciación(S/ ${rate.depreciationPenPerHour}/h) + Energía(S/ ${rate.energyPenPerHour}/h) + Aire/Mant = S/ ${rate.totalPenPerHour}/h`
                            )
                          }
                          className="py-1.5 px-3 text-right grist-cell-fx font-bold border-r border-slate-300"
                        >
                          S/ {rate.totalPenPerHour.toFixed(2)}
                        </td>
                        <td
                          onClick={() =>
                            setActiveFormulaNote(
                              `fx [${m.code}.Tarifa_USD] = S/ ${rate.totalPenPerHour} / TC(${exchangeRate}) = US$ ${rate.totalUsdPerHour}/h`
                            )
                          }
                          className="py-1.5 px-3 text-right grist-cell-fx font-bold"
                        >
                          US$ {rate.totalUsdPerHour.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeSheet === 'pintura_g0_g4' && paintParams && (
            <div className="space-y-3">
              <div className="erp-panel overflow-hidden">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr>
                      <th className="grist-th">$PARAM_PINTURA</th>
                      <th className="grist-th">DESCRIPCIÓN DE LÍNEA DE HORNO Y TINA</th>
                      <th className="grist-th text-right"># VALOR EDITABLE</th>
                      <th className="grist-th">UNIDAD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 bg-white">
                    <tr>
                      <td className="py-1.5 px-3 font-mono font-bold border-r border-slate-200">
                        $GLP_Recarga_PEN
                      </td>
                      <td className="py-1.5 px-3 border-r border-slate-200">
                        Costo de recarga de tanque estacionario GLP de horno
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          value={paintParams.glpCostPerRefillPen}
                          onChange={(e) =>
                            onUpdatePaintParams?.({
                              ...paintParams,
                              glpCostPerRefillPen: Number(e.target.value) || 1300,
                            })
                          }
                          className="w-28 grist-cell-input text-right font-mono font-bold"
                        />
                      </td>
                      <td className="py-1.5 px-3 font-mono text-xs text-slate-500">S/</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-mono font-bold border-r border-slate-200">
                        $Horneadas_Por_Recarga
                      </td>
                      <td className="py-1.5 px-3 border-r border-slate-200">
                        Rendimiento promedio de horneadas completas por recarga GLP
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          value={paintParams.bakesPerRefill}
                          onChange={(e) =>
                            onUpdatePaintParams?.({
                              ...paintParams,
                              bakesPerRefill: Math.max(1, Number(e.target.value) || 60),
                            })
                          }
                          className="w-28 grist-cell-input text-right font-mono font-bold"
                        />
                      </td>
                      <td className="py-1.5 px-3 font-mono text-xs text-slate-500">horneadas</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-mono font-bold border-r border-slate-200">
                        $Rendimiento_Polvo_Kg_M2
                      </td>
                      <td className="py-1.5 px-3 border-r border-slate-200">
                        Consumo específico de pintura en polvo electrostática por m²
                      </td>
                      <td className="py-1 px-2 text-right border-r border-slate-200">
                        <input
                          type="number"
                          step="0.01"
                          value={paintParams.powderKgPerM2}
                          onChange={(e) =>
                            onUpdatePaintParams?.({
                              ...paintParams,
                              powderKgPerM2: Number(e.target.value) || 0.182,
                            })
                          }
                          className="w-28 grist-cell-input text-right font-mono font-bold"
                        />
                      </td>
                      <td className="py-1.5 px-3 font-mono text-xs text-slate-500">kg / m²</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {oxidationMethods && onUpdateOxidationMethods && (
                <div className="erp-panel overflow-hidden">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr>
                        <th className="grist-th">🔗 GRADO</th>
                        <th className="grist-th">MÉTODO DE DECAPADO / PREPARACIÓN</th>
                        <th className="grist-th text-right"># RENDIMIENTO (M² / HH)</th>
                        <th className="grist-th text-right"># LIJA (HOJAS/M²)</th>
                        <th className="grist-th text-right"># QUÍMICO (L/M²)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 bg-white">
                      {oxidationMethods.map((ox) => (
                        <tr key={ox.grade}>
                          <td className="py-1.5 px-3 font-mono font-bold border-r border-slate-200">
                            {ox.codeLabel}
                          </td>
                          <td className="py-1.5 px-3 font-medium border-r border-slate-200">
                            {ox.name}
                          </td>
                          <td className="py-1 px-2 text-right border-r border-slate-200">
                            <input
                              type="number"
                              step="0.1"
                              value={ox.m2PerHH}
                              onChange={(e) =>
                                onUpdateOxidationMethods(
                                  oxidationMethods.map((item) =>
                                    item.grade === ox.grade
                                      ? { ...item, m2PerHH: Number(e.target.value) || 0 }
                                      : item
                                  )
                                )
                              }
                              className="w-24 grist-cell-input text-right font-mono font-bold"
                            />
                          </td>
                          <td className="py-1 px-2 text-right border-r border-slate-200">
                            <input
                              type="number"
                              step="0.05"
                              value={ox.sandpaperSheetsPerM2}
                              onChange={(e) =>
                                onUpdateOxidationMethods(
                                  oxidationMethods.map((item) =>
                                    item.grade === ox.grade
                                      ? {
                                          ...item,
                                          sandpaperSheetsPerM2: Number(e.target.value) || 0,
                                        }
                                      : item
                                  )
                                )
                              }
                              className="w-24 grist-cell-input text-right font-mono"
                            />
                          </td>
                          <td className="py-1 px-2 text-right">
                            <input
                              type="number"
                              step="0.01"
                              value={ox.chemicalLitersPerM2}
                              onChange={(e) =>
                                onUpdateOxidationMethods(
                                  oxidationMethods.map((item) =>
                                    item.grade === ox.grade
                                      ? {
                                          ...item,
                                          chemicalLitersPerM2: Number(e.target.value) || 0,
                                        }
                                      : item
                                  )
                                )
                              }
                              className="w-24 grist-cell-input text-right font-mono"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
