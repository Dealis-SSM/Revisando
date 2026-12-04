import React, { useEffect, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Code2,
  Sliders,
  X,
} from 'lucide-react';

export interface FormulaInspectorGlobalParams {
  tariffHHPen: number;
  onChangeTariffHHPen: (val: number) => void;
  exchangeRate: number;
  onChangeExchangeRate?: (val: number) => void;
  occupancyPct: number;
  onChangeOccupancyPct: (val: number) => void;
  defaultMarginPct: number;
  onChangeDefaultMarginPct: (val: number) => void;
  glpPerBakePen: number;
  onChangeGlpPerBakePen: (val: number) => void;
}

interface RowInputBinding {
  label: string;
  value: string;
  type: 'number' | 'text' | 'time';
  element: HTMLInputElement;
}

interface InspectedCellContext {
  cellValue: string;
  columnHeader: string;
  rowTitle: string;
  gristFormula: string;
  goFormula: string;
  explanation: string;
  rowInputs: RowInputBinding[];
}

function inferFormulaByHeader(header: string, cellValue: string, rowTitle: string): {
  gristFormula: string;
  goFormula: string;
  explanation: string;
} {
  const h = header.toUpperCase();

  if (h.includes('PESO') || h.includes('KG')) {
    return {
      gristFormula:
        '# Grist Python Formula (Items / QuickSheet)\nvolume_dm3 = ($Largo_mm * $Ancho_mm * $Espesor_mm) / 1_000_000\nreturn round(volume_dm3 * $Densidad_Acero * $Cantidad, 2)',
      goFormula:
        '// Go Engine (pkg/erp/sheet.go)\nvolDm3 := (row.LengthMm * row.WidthMm * row.ThicknessMm) / 1e6\nweightKg := math.Round(volDm3 * params.SteelDensity * row.Qty * 100) / 100',
      explanation:
        'Masa teórica de plancha o perfil de acero calculada por volumen geométrico y densidad estándar ASTM (7.85 kg/dm³).',
    };
  }

  if (h.includes('HH') || h.includes('H. NETAS') || h.includes('HORA')) {
    return {
      gristFormula:
        '# Grist Python Formula (Trabajadores / Rt_Tarifa)\ncosto_anual = ($Sueldo_actual * 12) + $Gratificaciones_anual + $EsSalud_anual + $SCTR_anual\nreturn round(costo_anual / ($Horas_efectivas_anio * $Ocupacion), 2)',
      goFormula:
        '// Go Engine (internal/modules/payroll_sst/module.go)\neffectiveHours := worker.AnnualEffectiveHours * (params.OccupancyPct / 100.0)\nhourlyCost := worker.TotalAnnualEmployerCost / effectiveHours',
      explanation:
        'Costo real por Hora-Hombre productiva o tiempo neto descontando refrigerio y ponderado por el factor de ocupación de planta.',
    };
  }

  if (h.includes('TARIFA') || h.includes('FROR') || h.includes('MÁQ') || h.includes('POSESIÓN') || h.includes('OPERACIÓN')) {
    return {
      gristFormula:
        '# Fórmula Ingeniería: Costo de Posesión (Fuera de CI) + Operación\nhoras_efectivas_mes = $Horas_turno_mes * $Pct_encendido_real\ncosto_posesion_hora = ($Precio_reposicion / ($Vida_anios * 12)) / horas_efectivas_mes\ncosto_operacion_hora = ($Potencia_kW * $Tarifa_kWh) + $Consumibles_mant_hora\nreturn round(costo_posesion_hora + costo_operacion_hora, 2)',
      goFormula:
        '// Go Engine (internal/modules/erp/module.go)\neffHoursMonth := cfg.ShiftHoursMonth * m.AnnualUptimeRatio\ncostoPosesionHora := (m.ReplacementPEN / (m.LifeYears * 12.0)) / effHoursMonth\ncostoOperacionHora := (m.PowerKw * cfg.KwhPen) + m.ConsumablesAndMaintPen\ntotalRate := costoPosesionHora + costoOperacionHora',
      explanation:
        'Separa las máquinas de los Costos Indirectos: Costo de Posesión (reposición 100% en su vida útil considerando que la máquina nunca está encendida el 100% del año) + Costo de Operación (energía kW + gases, consumibles y mantenimiento).',
    };
  }

  if (h.includes('INMUEBLE') || h.includes('ALQUILER') || h.includes('ALMACÉN') || h.includes('ALMACEN')) {
    return {
      gristFormula:
        '# Costo de Oportunidad Inmueble Propio (1,403.86 m² VES)\nalmacen_1_mes = $Area_almacen1_m2 * $Tarifa_alquiler_m2_pen\nrecargo_material_pct = almacen_1_mes / $Compra_material_mensual_est\nplanta_metal_mes = ($Area_total_m2 - $Area_almacen1_m2 - $Area_pintura_m2) * $Tarifa_alquiler_m2_pen\nzona_pintura_mes = $Area_pintura_m2 * $Tarifa_alquiler_m2_pen',
      goFormula:
        '// Go Engine (internal/modules/erp/facility.go)\nstoreRent := cfg.WarehouseAreaM2 * cfg.RentPerM2Pen\nmatSurchargePct := storeRent / cfg.EstMonthlyMatBuyPen\nmetalRent := (cfg.TotalAreaM2 - cfg.WarehouseAreaM2 - cfg.PaintAreaM2) * cfg.RentPerM2Pen',
      explanation:
        'Valora el costo de oportunidad del terreno propio en Villa El Salvador (1,403.86 m²): Almacén 1 (240 m²) se imputa como % sobre el material directo, Planta Metal (1,013.86 m²) a la Tarifa HH Económica y Zona Pintura (150 m²) a las horneadas Celindi.',
    };
  }

  if (h.includes('FIJOS LIMPIOS') || h.includes('EFICIENCIA') || h.includes('CAJA') || h.includes('ECONÓMIC')) {
    return {
      gristFormula:
        '# Fuente Única Tarifa HH (Sin Doble Conteo Eléctrico · 82% Eficiencia)\nfijos_limpios = $Fijos_mes - $Luz_maquinas_deducible_mes\npozo_caja = $Planilla_mes + fijos_limpios + $CIF_mes + $Oficina_mes\nhh_facturables = $Horas_hombre_mes * $Eficiencia_hh_pct\ntarifa_hh_caja = pozo_caja / hh_facturables\ntarifa_hh_economica = (pozo_caja + $Alquiler_planta_metal_mes) / hh_facturables',
      goFormula:
        '// Go Engine (internal/modules/erp/rates.go)\ncleanFixed := cfg.FixedMonth - cfg.MachinePowerDeducted\nbillableHH := cfg.TheoreticalHH * cfg.EfficiencyPct\ncashRateHH := (cfg.Payroll + cleanFixed + cfg.CIF + cfg.Office) / billableHH\neconRateHH := (cashPool + facility.MetalPlantRent) / billableHH',
      explanation:
        'Elimina el doble conteo de energía eléctrica en Fijos_mes y ajusta la capacidad a las horas realmente facturables (82%), diferenciando el Piso de Caja (sin alquiler) de la Tarifa Económica Completa.',
    };
  }

  if (h.includes('FINANCIERO') || h.includes('CRÉDITO') || h.includes('CREDITO')) {
    return {
      gristFormula:
        '# Recargo Financiero Automático por Crédito Real + Detracción\ndias_exposicion = max($Dias_pactados, $Cliente.Dias_pago_prom)\nrecargo_credito = ($Tasa_capital_mensual / 30) * dias_exposicion\nrecargo_detraccion = ($Tasa_detraccion * $Tasa_capital_mensual * 2) if $Incluir_detraccion else 0\nprecio_final = $Precio_base * (1 + recargo_credito + recargo_detraccion)',
      goFormula:
        '// Go Engine (internal/modules/erp/credit.go)\nexpDays := math.Max(agreedDays, client.AvgPayDays)\nfinPct := (cfg.MonthlyCapitalRate / 30.0) * expDays\nfinalPrice := basePrice * (1.0 + finPct + detractionPct)',
      explanation:
        'Protege el margen real contra clientes que pagan a 45–65 días: toma el mayor valor entre el plazo pactado y el historial real de cobranza del cliente, más el impacto en caja de la detracción SUNAT.',
    };
  }

  if (h.includes('SETUP') || h.includes('LOTE')) {
    return {
      gristFormula:
        '# Setup Fijo por Lote (No proporcional al volumen)\nsetup_costo_lote = $Setup_hh * $Tarifa_HH_activa\nsetup_unitario = setup_costo_lote / $Cantidad_pedido\nmatriz_unitaria = $Amortizacion_matriz_lote / $Cantidad_pedido',
      goFormula:
        '// Go Engine (internal/modules/erp/batch.go)\nsetupUnit := (item.SetupHH * rates.ActiveHHRole) / float64(qty)\ntoolingUnit := item.MatrixAmortization / float64(qty)',
      explanation:
        'El cambio de matriz, programación láser o puesta a punto es un costo fijo por orden de producción: en lotes chicos (ej. 20 u) pesa 5× más por unidad que en lotes de 100 u.',
    };
  }

  if (h.includes('HORNEADA') || h.includes('PINT') || h.includes('DECAP') || h.includes('HORNO') || h.includes('DETRAC')) {
    return {
      gristFormula:
        '# Motor Unificado Celindi (23 Horneadas Reales/mes + Posesión + 150 m²)\nposesion_horneada = $Horno_Dep_mes / $Horneadas_reales_mes\nalquiler_horneada = ($Area_pintura_m2 * $Tarifa_m2) / $Horneadas_reales_mes\ncosto_economico_horneada = $Marginal + posesion_horneada + alquiler_horneada\nequilibrio_comision = costo_economico_horneada / (1.0 - $Comision_pct)',
      goFormula:
        '// Go Engine (internal/modules/erp/paint.go)\novenPossession := ovenDepMonth / realBakesMonth\nzoneRent := paintZoneRentMonth / realBakesMonth\neconBakeCost := marginal + ovenPossession + zoneRent',
      explanation:
        'Unifica el costo marginal por horneada (GLP, Pharus, energía, EPP) con la posesión real del horno (S/ 1,319.44/mes) y el alquiler de los 150 m² de Zona Pintura sobre el ritmo real de horneadas al mes.',
    };
  }

  if (h.includes('VENTA') || h.includes('PRECIO') || h.includes('IMPORTE') || h.includes('IGV')) {
    return {
      gristFormula:
        '# Grist Python Formula (Av_Items / Rt_Lineas / Cotizaciones)\ncosto_absorbido = $Costo_Material + ($HH_Total * $Tarifa_HH) + $Costo_Maquina\nprecio_obj = costo_absorbido / (1.0 - $Margen_objetivo)\nreturn round(precio_obj * $Cantidad, 2)',
      goFormula:
        '// Go Engine (internal/modules/erp/quoter.go)\nabsorbedCost := item.MaterialCost + (item.TotalHH * cfg.TariffHH) + item.MachineCost\nsaleTotal := (absorbedCost / (1.0 - cfg.MarginPct)) * float64(item.Qty)',
      explanation:
        'Valor de venta objetivo calculado dividiendo el costo industrial absorbido entre (1 - Margen Objetivo %).',
    };
  }

  return {
    gristFormula: `# Grist Python Formula (${header || 'Campo_Calculado'})\ncosto_base = ($Cantidad * $Costo_Unitario) + ($HH_Estimadas * $Tarifa_HH)\nreturn round(costo_base / (1.0 - $Margen_objetivo), 2)`,
    goFormula: `// Go Engine (Estrumetal ERP Core)\nresult := (row.Qty * row.UnitCost) + (row.Hours * params.TariffHH)\nreturn math.Round(result*100) / 100`,
    explanation: `Cálculo automático de Grist para "${rowTitle || 'registro seleccionado'}" (${cellValue}).`,
  };
}

function setReactInputValue(input: HTMLInputElement, newValue: string) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;
  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(input, newValue);
  } else {
    input.value = newValue;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export const FormulaInspector: React.FC<{
  globalParams: FormulaInspectorGlobalParams;
}> = ({ globalParams }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [context, setContext] = useState<InspectedCellContext | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const fxElement = target.closest('.grist-cell-fx') as HTMLElement | null;
      if (!fxElement) return;

      const cellValue =
        fxElement.getAttribute('data-fx-value') ||
        (fxElement.textContent || '').trim() ||
        '0.00';

      // Locate table header and row context
      const td = fxElement.closest('td, th') as HTMLTableCellElement | null;
      const tr = fxElement.closest('tr') as HTMLTableRowElement | null;
      const table = fxElement.closest('table') as HTMLTableElement | null;

      let columnHeader =
        fxElement.getAttribute('data-fx-label') || 'CELDA CALCULADA (fx)';
      let rowTitle = fxElement.getAttribute('data-fx-row') || 'Fila activa';

      if (td && tr && table) {
        const cellIndex = Array.from(tr.children).indexOf(td);
        const headerCells = table.querySelectorAll('thead tr:last-child th');
        if (headerCells && headerCells[cellIndex]) {
          columnHeader = (headerCells[cellIndex].textContent || '').trim();
        }
        const firstTd = tr.querySelector('td');
        if (firstTd && firstTd !== td) {
          const firstInput = firstTd.querySelector('input, select') as
            | HTMLInputElement
            | HTMLSelectElement
            | null;
          rowTitle = firstInput
            ? firstInput.value
            : (firstTd.textContent || '').trim().split('\n')[0];
        }
      }

      // Collect editable inputs in the same row for quick editing
      const rowInputs: RowInputBinding[] = [];
      if (tr && table) {
        const headerCells = table.querySelectorAll('thead tr:last-child th');
        Array.from(tr.children).forEach((childTd, idx) => {
          const inp = childTd.querySelector(
            'input[type="number"], input[type="text"], input[type="time"]'
          ) as HTMLInputElement | null;
          if (inp && !inp.readOnly && !inp.disabled) {
            const hdr =
              headerCells && headerCells[idx]
                ? (headerCells[idx].textContent || '').trim()
                : `Parámetro Col ${idx + 1}`;
            rowInputs.push({
              label: hdr || `Entrada ${idx + 1}`,
              value: inp.value,
              type: (inp.type as 'number' | 'text' | 'time') || 'number',
              element: inp,
            });
          }
        });
      }

      const explicitFormula = fxElement.getAttribute('data-fx-formula');
      const inferred = inferFormulaByHeader(columnHeader, cellValue, rowTitle);

      setContext({
        cellValue,
        columnHeader,
        rowTitle: rowTitle.slice(0, 65),
        gristFormula: explicitFormula || inferred.gristFormula,
        goFormula: inferred.goFormula,
        explanation: inferred.explanation,
        rowInputs,
      });
      setIsOpen(true);
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  if (!isOpen || !context) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded border border-slate-400 bg-white shadow-2xl overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Industrial Graphite Header */}
        <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-xs bg-[#0284C7] text-white font-mono font-bold text-xs shrink-0">
              fx
            </span>
            <div className="min-w-0">
              <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                Inspector de Fórmulas Grist + Motor Go · Auditoría de Costos
              </div>
              <h3 className="text-sm font-bold text-white truncate">
                {context.columnHeader} — <span className="text-sky-300">{context.rowTitle}</span>
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            title="Cerrar inspector (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Audited Value & Explanation Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded border border-slate-300 bg-[#E2E8F0]/60">
            <div className="sm:col-span-1 bg-[#DDE5ED] border border-slate-400 rounded p-2.5 flex flex-col justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-600 font-bold">
                Valor Calculado (.grist-cell-fx)
              </span>
              <span className="text-xl font-mono font-bold text-slate-950 tabular-nums mt-1">
                {context.cellValue}
              </span>
            </div>
            <div className="sm:col-span-2 flex flex-col justify-center text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Trazabilidad de Cálculo Industrial</span>
              </div>
              <p className="leading-relaxed text-slate-600">{context.explanation}</p>
            </div>
          </div>

          {/* Grist Python Formula + Go Engine Implementation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded border border-slate-300 overflow-hidden">
              <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between text-[11px] font-mono font-bold text-slate-700">
                <span>FÓRMULA GRIST (PYTHON / $CAMPO)</span>
                <span className="text-[#0284C7]">3VVebW7KYBD6</span>
              </div>
              <pre className="p-3 bg-[#0F172A] text-emerald-300 font-mono text-[11.5px] leading-relaxed overflow-x-auto">
                {context.gristFormula}
              </pre>
            </div>

            <div className="rounded border border-slate-300 overflow-hidden">
              <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between text-[11px] font-mono font-bold text-slate-700">
                <span className="flex items-center gap-1">
                  <Code2 className="w-3.5 h-3.5 text-slate-600" />
                  <span>BACKEND GO (WINDOWS .EXE)</span>
                </span>
                <span className="text-slate-500">internal/modules</span>
              </div>
              <pre className="p-3 bg-[#0F172A] text-sky-300 font-mono text-[11.5px] leading-relaxed overflow-x-auto">
                {context.goFormula}
              </pre>
            </div>
          </div>

          {/* Quick-Edit Section 1: Row-Level Input Parameters (if the clicked cell is inside an editable row) */}
          {context.rowInputs.length > 0 && (
            <div className="rounded border border-slate-300 bg-slate-50 p-3 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Insumos Directos de la Fila ({context.rowTitle})</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Edición rápida en vivo
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {context.rowInputs.map((ri, idx) => (
                  <div key={idx}>
                    <label className="text-[10.5px] font-mono font-bold uppercase text-slate-600 block mb-1 truncate">
                      {ri.label}
                    </label>
                    <input
                      type={ri.type}
                      value={ri.value}
                      onChange={(e) => {
                        const newVal = e.target.value;
                        setReactInputValue(ri.element, newVal);
                        setContext((prev) =>
                          prev
                            ? {
                                ...prev,
                                rowInputs: prev.rowInputs.map((item, i) =>
                                  i === idx ? { ...item, value: newVal } : item
                                ),
                              }
                            : null
                        );
                        setSavedNotice(true);
                        setTimeout(() => setSavedNotice(false), 1800);
                      }}
                      className="w-full grist-cell-input font-mono font-semibold tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick-Edit Section 2: Global Grist Model Parameters ($PARAMS) */}
          <div className="rounded border border-slate-300 bg-white p-3 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Parámetros Maestros Involucrados ($Config / $Rt_Tarifa / $Pt_Parametros)
              </span>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Recalculado en vivo
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[10.5px] font-mono font-bold uppercase text-slate-600 block mb-1">
                  $Tarifa_HH (S/ / h)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={globalParams.tariffHHPen}
                  onChange={(e) => {
                    globalParams.onChangeTariffHHPen(Number(e.target.value) || 0);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1800);
                  }}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10.5px] font-mono font-bold uppercase text-slate-600 block mb-1">
                  $Ocupacion_Planta (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min={50}
                  max={100}
                  value={globalParams.occupancyPct}
                  onChange={(e) => {
                    globalParams.onChangeOccupancyPct(Number(e.target.value) || 85);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1800);
                  }}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10.5px] font-mono font-bold uppercase text-slate-600 block mb-1">
                  $Margen_Objetivo (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min={5}
                  max={85}
                  value={globalParams.defaultMarginPct}
                  onChange={(e) => {
                    globalParams.onChangeDefaultMarginPct(Number(e.target.value) || 40);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1800);
                  }}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10.5px] font-mono font-bold uppercase text-slate-600 block mb-1">
                  $GLP_Horneada (S/)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={globalParams.glpPerBakePen}
                  onChange={(e) => {
                    globalParams.onChangeGlpPerBakePen(Number(e.target.value) || 0);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1800);
                  }}
                  className="w-full grist-cell-input font-mono font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-slate-500">
            <span>
              Tip: Cualquier celda gris acero (<code>.grist-cell-fx</code>) abre este inspector.
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-sans font-semibold text-xs cursor-pointer"
            >
              Aplicar y Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
