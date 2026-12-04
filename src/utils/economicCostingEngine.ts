import {
  CelindiParamPintura,
  EstrumetalCliente,
  EstrumetalHoraMaquina,
  EstrumetalMaquina,
  EstrumetalParametros,
  EstrumetalProducto,
} from './gristDataLoader';
import { MachineResource } from './erpEngine';

export type MaterialFamilyKey = 'alambre' | 'plancha_laser' | 'tubo_perfil' | 'pintura_polvo';
export type EconomicCostMode = 'economico' | 'caja';
export type DataConfidenceStatus = 'medido' | 'supuesto';

export interface FacilityRentBreakdown {
  areaTotalM2: number;
  areaAlmacen1M2: number;
  areaPinturaM2: number;
  areaPlantaMetalM2: number;
  pctAlmacen1: number;
  pctPintura: number;
  pctPlantaMetal: number;
  tarifaM2Pen: number;
  tarifaM2Usd: number;
  alquilerTotalMesPen: number;
  alquilerAlmacen1MesPen: number;
  alquilerPinturaMesPen: number;
  alquilerPlantaMetalMesPen: number;
  compraMaterialMensualEst: number;
  recargoAlmacen1Pct: number; // e.g., 0.08 = +8.0% on direct material
}

export interface UnifiedPlantRates {
  fijosBrutosMes: number;
  luzMaquinasDeducidaMes: number;
  luzMaquinasSugeridaParqueMes: number;
  fijosLimpiosMes: number;
  pozoCajaMes: number; // Planilla + Fijos Limpios + CIF + Oficina (Sin máquinas, sin alquiler)
  pozoEconomicoMetalMes: number; // Pozo Caja + Alquiler Planta Metal (1,013.86 m²)
  hhTeoricasMes: number;
  eficienciaHhPct: number; // e.g., 0.82
  hhFacturablesMes: number; // hhTeoricasMes * eficienciaHhPct
  tarifaHhCaja: number; // Pozo Caja / HH Facturables
  tarifaHhEconomica: number; // Pozo Económico Metal / HH Facturables
  tarifaHhActiva: number; // Según Modo_costo_activo ('economico' | 'caja')
  sobrecostoAlquilerHh: number; // tarifaHhEconomica - tarifaHhCaja
  facility: FacilityRentBreakdown;
}

export interface ClientCreditSurchargeResult {
  clienteNombre: string;
  diasPactados: number;
  diasHistoricoReal: number;
  diasExposicionEfectivos: number;
  tasaMensualCapital: number;
  recargoFinancieroPct: number; // e.g. 0.0433 = +4.33%
  recargoDetraccionPct: number; // e.g. 0.004 = +0.40%
  recargoTotalPct: number;
  recargoTotalPen: number;
  vencidoHoyPen: number;
  alertaCredito: string | null;
  nivelRiesgo: 'bajo' | 'medio' | 'alto';
}

export interface UnifiedProductEconomicsOptions {
  qty: number;
  materialFamily: MaterialFamilyKey;
  setupHhOverride?: number;
  amortizacionMatrizLotePen?: number;
  embalajeUnitOverride?: number;
  client?: EstrumetalCliente | null;
  agreedCreditDays?: number;
  costMode?: EconomicCostMode;
  applyCreditSurcharge?: boolean;
}

export interface UnifiedProductEconomicsResult {
  qty: number;
  materialFamily: MaterialFamilyKey;
  mermaAplicadaPct: number;
  materialBaseSinMermaUnit: number;
  materialConMermaUnit: number;
  recargoAlmacen1Unit: number;
  materialTotalEconomicoUnit: number;
  setupHhLote: number;
  setupCostLoteCaja: number;
  setupCostLoteEconomico: number;
  setupUnitCaja: number;
  setupUnitEconomico: number;
  conversionUnitCaja: number;
  conversionUnitEconomico: number;
  posesionMaqUnit: number;
  operacionMaqUnit: number;
  matrizToolingUnit: number;
  embalajeOtrosUnit: number;
  costoCajaUnit: number; // Piso real de desembolso efectivo (sin alquiler imputado)
  costoEconomicoUnit: number; // Costo económico completo (con alquiler Almacén 1 + Planta 82%)
  costoActivoUnit: number;
  margenObjetivoPct: number;
  precioListaBaseSinFinancieroUnit: number; // Costo / (1 - Margen)
  precioMarkupReferenciaUnit: number; // Costo * (1 + Markup)
  margenRealDelMarkupPct: number; // e.g. 35% markup = 25.93% margen sobre venta
  creditSurcharge: ClientCreditSurchargeResult;
  precioSugeridoFinalUnit: number; // Incluye recargo financiero si aplica
  totalVentaLoteSinIgv: number;
  totalCostoCajaLote: number;
  totalCostoEconomicoLote: number;
  utilidadCajaLote: number;
  utilidadEconomicaLote: number;
  rates: UnifiedPlantRates;
  machineLines: Array<{
    id: number;
    maquinaId: number;
    maquinaNombre: string;
    horas100: number;
    pctEncendidoReal: number;
    costoPosesionHora: number;
    costoOperacionHora: number;
    tarifaTotalHora: number;
    posesion100: number;
    operacion100: number;
    total100: number;
    tarifaLegadoHora: number;
    costoLegado100: number;
  }>;
}

export interface CelindiUnifiedOvenEconomics {
  horneadasMesEvaluadas: number;
  capacidadMesHorneadas: number;
  ocupacionPct: number;
  marginalPorHorneada: number; // GLP + Químicos + EPP + Energía + Consumibles
  hornoDepMes: number; // 190,000 / 144 = S/ 1,319.44 / mes
  posesionHornoPorHorneada: number; // hornoDepMes / horneadasMesEvaluadas
  alquilerPinturaMes: number; // 150 m² * S/ 22 = S/ 3,300 / mes
  alquilerPorHorneada: number; // alquilerPinturaMes / horneadasMesEvaluadas
  costoCajaPorHorneada: number; // Marginal + Posesión Horno
  costoEconomicoPorHorneada: number; // Marginal + Posesión Horno + Alquiler Zona Pintura
  precioEquilibrioEconomicoConComision: number; // Cubre 20% comisión + costo económico
  tarifaHornoHoraUnificada: number; // (Posesión + Energía + GLP) / Ciclo_horas
  curvaOcupacion: Array<{
    label: string;
    horneadasMes: number;
    ocupacionPct: number;
    posesionHorneada: number;
    alquilerHorneada: number;
    costoEconomicoHorneada: number;
  }>;
}

function r2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function r4(val: number): number {
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

/**
 * 1. Calculates the VES industrial property opportunity cost breakdown (1,403.86 m²):
 *    - 240.00 m² Almacén 1 -> imputed as % handling/storage surcharge on raw materials
 *    - 150.00 m² Zona Pintura Celindi -> imputed per oven bake
 *    - 1,013.86 m² Planta Metalmecánica -> imputed into the clean conversion pool
 */
export function calculateFacilityRentBreakdown(
  param: EstrumetalParametros
): FacilityRentBreakdown {
  const areaTotalM2 = Math.max(100, param.Area_total_m2 ?? 1403.86);
  const rawAlmacen = Math.max(0, param.Area_almacen1_m2 ?? 240);
  const areaAlmacen1M2 = Math.min(rawAlmacen, areaTotalM2 * 0.9);
  const maxPintura = Math.max(0, areaTotalM2 - areaAlmacen1M2);
  const areaPinturaM2 = Math.min(Math.max(0, param.Area_pintura_m2 ?? 150), maxPintura);
  const areaPlantaMetalM2 = Math.max(0, areaTotalM2 - areaAlmacen1M2 - areaPinturaM2);

  const tarifaM2Pen = Math.max(0, param.Tarifa_alquiler_m2_pen ?? 22.0);
  const tc = Math.max(1, param.Tipo_cambio_inmueble ?? 3.67);
  const tarifaM2Usd = tarifaM2Pen / tc;

  const alquilerTotalMesPen = areaTotalM2 * tarifaM2Pen;
  const alquilerAlmacen1MesPen = areaAlmacen1M2 * tarifaM2Pen;
  const alquilerPinturaMesPen = areaPinturaM2 * tarifaM2Pen;
  const alquilerPlantaMetalMesPen = areaPlantaMetalM2 * tarifaM2Pen;

  const compraMaterialMensualEst = Math.max(1000, param.Compra_material_mensual_est ?? 66000);
  const recargoAlmacen1Pct = alquilerAlmacen1MesPen / compraMaterialMensualEst;

  return {
    areaTotalM2: r2(areaTotalM2),
    areaAlmacen1M2: r2(areaAlmacen1M2),
    areaPinturaM2: r2(areaPinturaM2),
    areaPlantaMetalM2: r2(areaPlantaMetalM2),
    pctAlmacen1: r2((areaAlmacen1M2 / areaTotalM2) * 100),
    pctPintura: r2((areaPinturaM2 / areaTotalM2) * 100),
    pctPlantaMetal: r2((areaPlantaMetalM2 / areaTotalM2) * 100),
    tarifaM2Pen: r2(tarifaM2Pen),
    tarifaM2Usd: r2(tarifaM2Usd),
    alquilerTotalMesPen: r2(alquilerTotalMesPen),
    alquilerAlmacen1MesPen: r2(alquilerAlmacen1MesPen),
    alquilerPinturaMesPen: r2(alquilerPinturaMesPen),
    alquilerPlantaMetalMesPen: r2(alquilerPlantaMetalMesPen),
    compraMaterialMensualEst: r2(compraMaterialMensualEst),
    recargoAlmacen1Pct: r4(recargoAlmacen1Pct),
  };
}

/**
 * 2. Computes the Single Source of Truth hourly conversion rates:
 *    - Deducts machine motor electricity from Fijos_mes (eliminating double counting)
 *    - Applies realistic billable efficiency (default 82% -> 1,666.90 HH/mes)
 *    - Produces both Tarifa HH de Caja (cash outlay) and Tarifa HH Económica (with Planta Metal rent)
 */
export function calculateUnifiedPlantRates(
  param: EstrumetalParametros,
  maquinas: EstrumetalMaquina[] = []
): UnifiedPlantRates {
  const facility = calculateFacilityRentBreakdown(param);

  // Estimate motor power bill from active machine fleet (using a 0.35 industrial load factor so it stays realistic vs total Fijos_mes)
  const rawEnergyFleetMes = maquinas.reduce(
    (acc, m) => acc + (m.Horas_efectivas_mes || 0) * (m.Energia_hora || 0),
    0
  );
  const fijosBrutosMes = Math.max(0, param.Fijos_mes || 7132);
  const luzSugerida =
    rawEnergyFleetMes > 0
      ? Math.min(fijosBrutosMes * 0.65, rawEnergyFleetMes * 0.35)
      : 2800;

  const luzMaquinasDeducidaMes = Math.min(
    fijosBrutosMes,
    Math.max(0, param.Luz_maquinas_deducible_mes ?? 2800)
  );
  const fijosLimpiosMes = Math.max(0, fijosBrutosMes - luzMaquinasDeducidaMes);

  const pozoCajaMes =
    (param.Planilla_mes || 0) +
    fijosLimpiosMes +
    (param.CIF_mes || 0) +
    (param.Oficina_mes || 0);

  const pozoEconomicoMetalMes = pozoCajaMes + facility.alquilerPlantaMetalMesPen;

  const hhTeoricasMes = Math.max(1, param.Horas_hombre_mes || 2032.8);
  const eficienciaHhPct = Math.min(1, Math.max(0.4, param.Eficiencia_hh_pct ?? 0.82));
  const hhFacturablesMes = hhTeoricasMes * eficienciaHhPct;

  const tarifaHhCaja = pozoCajaMes / hhFacturablesMes;
  const tarifaHhEconomica = pozoEconomicoMetalMes / hhFacturablesMes;
  const modo = param.Modo_costo_activo ?? 'economico';
  const tarifaHhActiva = modo === 'caja' ? tarifaHhCaja : tarifaHhEconomica;

  return {
    fijosBrutosMes: r2(fijosBrutosMes),
    luzMaquinasDeducidaMes: r2(luzMaquinasDeducidaMes),
    luzMaquinasSugeridaParqueMes: r2(luzSugerida),
    fijosLimpiosMes: r2(fijosLimpiosMes),
    pozoCajaMes: r2(pozoCajaMes),
    pozoEconomicoMetalMes: r2(pozoEconomicoMetalMes),
    hhTeoricasMes: r2(hhTeoricasMes),
    eficienciaHhPct: r4(eficienciaHhPct),
    hhFacturablesMes: r2(hhFacturablesMes),
    tarifaHhCaja: r2(tarifaHhCaja),
    tarifaHhEconomica: r2(tarifaHhEconomica),
    tarifaHhActiva: r2(tarifaHhActiva),
    sobrecostoAlquilerHh: r2(tarifaHhEconomica - tarifaHhCaja),
    facility,
  };
}

/**
 * 3. Calculates automatic financial credit surcharge based on:
 *    effectiveExposureDays = max(agreedCreditDays, client.Dias_pago_prom)
 *    plus optional SUNAT detraction cash immobilization impact.
 */
export function calculateClientCreditSurcharge(
  client: EstrumetalCliente | null | undefined,
  agreedCreditDays: number,
  param: EstrumetalParametros,
  baseSalePen: number
): ClientCreditSurchargeResult {
  const diasPactados = Math.max(0, agreedCreditDays || 0);
  const diasHistoricoReal =
    client && client.Dias_pago_prom != null && client.Dias_pago_prom > 0
      ? Number(client.Dias_pago_prom)
      : 0;
  const diasExposicionEfectivos = Math.max(diasPactados, diasHistoricoReal);

  const tasaMensualCapital = Math.max(0, param.Tasa_capital_trabajo_mensual ?? 0.02);
  const recargoFinancieroPct = (tasaMensualCapital / 30) * diasExposicionEfectivos;

  const incluirDetraccion = param.Incluir_impacto_detraccion ?? true;
  const tasaDetraccion = Math.max(0, param.Tasa_detraccion_default ?? 0.1);
  // Detraction immobilizes 10%-12% of invoice in Banco de la Nación for ~2 months of working capital
  const recargoDetraccionPct =
    incluirDetraccion && baseSalePen >= 700 && diasExposicionEfectivos > 0
      ? tasaDetraccion * tasaMensualCapital * 2
      : 0;

  const recargoTotalPct = recargoFinancieroPct + recargoDetraccionPct;
  const recargoTotalPen = baseSalePen * recargoTotalPct;

  const vencidoHoyPen = client?.Vencido_hoy || 0;
  let nivelRiesgo: 'bajo' | 'medio' | 'alto' = 'bajo';
  let alertaCredito: string | null = null;

  if (vencidoHoyPen > 50000 || diasHistoricoReal >= 60) {
    nivelRiesgo = 'alto';
    alertaCredito = `Riesgo alto: paga en ${diasHistoricoReal.toFixed(0)} días prom.${
      vencidoHoyPen > 0
        ? ` y mantiene S/ ${vencidoHoyPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} vencidos`
        : ''
    }. Se sugiere +${(recargoTotalPct * 100).toFixed(2)}% financiero o exigir 50% adelanto.`;
  } else if (vencidoHoyPen > 0 || diasHistoricoReal > diasPactados + 5) {
    nivelRiesgo = 'medio';
    alertaCredito = `Atraso habitual: pacta ${diasPactados}d pero cobra en ${diasHistoricoReal.toFixed(0)}d reales${
      vencidoHoyPen > 0
        ? ` (vencido S/ ${vencidoHoyPen.toLocaleString('es-PE', { maximumFractionDigits: 0 })})`
        : ''
    }.`;
  }

  return {
    clienteNombre: client ? client.Razon_social : 'Cliente Estándar / Contado',
    diasPactados,
    diasHistoricoReal: r2(diasHistoricoReal),
    diasExposicionEfectivos: r2(diasExposicionEfectivos),
    tasaMensualCapital: r4(tasaMensualCapital),
    recargoFinancieroPct: r4(recargoFinancieroPct),
    recargoDetraccionPct: r4(recargoDetraccionPct),
    recargoTotalPct: r4(recargoTotalPct),
    recargoTotalPen: r2(recargoTotalPen),
    vencidoHoyPen: r2(vencidoHoyPen),
    alertaCredito,
    nivelRiesgo,
  };
}

/**
 * Helper to detect default material family for a Grist product
 */
export function detectProductMaterialFamily(product: EstrumetalProducto): MaterialFamilyKey {
  const txt = `${product.Nombre} ${product.Etiqueta}`.toLowerCase();
  if (
    txt.includes('plancha') ||
    txt.includes('laser') ||
    txt.includes('láser') ||
    txt.includes('gabinete') ||
    txt.includes('bandeja') ||
    txt.includes('caseta') ||
    txt.includes('chapa') ||
    txt.includes('mueble')
  ) {
    return 'plancha_laser';
  }
  if (txt.includes('tubo') || txt.includes('perfil') || txt.includes('marco') || txt.includes('pórtico')) {
    return 'tubo_perfil';
  }
  return 'alambre';
}

export function getScrapRateForFamily(
  family: MaterialFamilyKey,
  param: EstrumetalParametros
): number {
  switch (family) {
    case 'plancha_laser':
      return param.Merma_plancha_laser ?? 0.15;
    case 'tubo_perfil':
      return param.Merma_tubo_perfil ?? 0.08;
    case 'pintura_polvo':
      return param.Merma_pintura_polvo ?? 0.12;
    case 'alambre':
    default:
      return param.Merma_alambre ?? param.Merma ?? 0.045;
  }
}

/**
 * 4. Unified 6-layer Product Economic Costing:
 *    Layer 1: Direct Material + Family-specific Scrap + Almacén 1 (240 m²) handling surcharge
 *    Layer 2: Fixed Batch Setup (Setup_hh / qty)
 *    Layer 3: Conversion HH (82% real efficiency, Caja vs Económica with 1,013.86 m² Planta Metal)
 *    Layer 4: Machine Costo de Posesión + Costo de Operación + Matrix/Tooling amortization per lot
 *    Layer 5: Packaging & Others
 *    Layer 6: Margin on Sale vs Markup + Client Credit Financial Surcharge
 */
export function calculateUnifiedProductEconomics(
  product: EstrumetalProducto,
  param: EstrumetalParametros,
  maquinas: EstrumetalMaquina[],
  horasMaquina: EstrumetalHoraMaquina[],
  options: UnifiedProductEconomicsOptions
): UnifiedProductEconomicsResult {
  const qty = Math.max(1, options.qty || 100);
  const rates = calculateUnifiedPlantRates(param, maquinas);
  const costMode = options.costMode ?? param.Modo_costo_activo ?? 'economico';

  // Layer 1: Material with differentiated scrap + Almacén 1 storage surcharge
  const baseMermaGrist = param.Merma || 0.045;
  const materialBaseSinMermaUnit = product.Material / (1 + baseMermaGrist);
  const mermaAplicadaPct = getScrapRateForFamily(options.materialFamily, param);
  const materialConMermaUnit = materialBaseSinMermaUnit * (1 + mermaAplicadaPct);
  const recargoAlmacen1Unit = materialConMermaUnit * rates.facility.recargoAlmacen1Pct;
  const materialTotalEconomicoUnit = materialConMermaUnit + recargoAlmacen1Unit;

  // Layer 2: Fixed Batch Setup diluted over actual lot size (qty)
  const setupHhLote = Math.max(
    0,
    options.setupHhOverride !== undefined ? options.setupHhOverride : product.Setup_hh || 0
  );
  const setupCostLoteCaja = setupHhLote * rates.tarifaHhCaja;
  const setupCostLoteEconomico = setupHhLote * rates.tarifaHhEconomica;
  const setupUnitCaja = setupCostLoteCaja / qty;
  const setupUnitEconomico = setupCostLoteEconomico / qty;

  // Layer 3: Variable Conversion HH (at 82% billable efficiency)
  const htUnit = (product.HT_cotizar || 0) / 100;
  const conversionUnitCaja = htUnit * rates.tarifaHhCaja;
  const conversionUnitEconomico = htUnit * rates.tarifaHhEconomica;

  // Layer 4: Machine Posesión + Operación + Matrix Tooling
  const prodMachineRows = horasMaquina.filter((hm) => hm.Producto === product.id);
  let costoPosesion100 = 0;
  let costoOperacion100 = 0;

  const machineLines = prodMachineRows.map((hm) => {
    const maq = maquinas.find((m) => m.id === hm.Maquina);
    const posesionHora = maq ? maq.Costo_posesion_hora : param.Desgaste_uso_default_hh;
    const operacionHora = maq ? maq.Costo_operacion_hora : 1.5;
    const tarifaTotalHora = posesionHora + operacionHora;
    const posesion100 = hm.Horas_100 * posesionHora;
    const operacion100 = hm.Horas_100 * operacionHora;
    const total100 = posesion100 + operacion100;

    costoPosesion100 += posesion100;
    costoOperacion100 += operacion100;

    return {
      id: hm.id,
      maquinaId: hm.Maquina,
      maquinaNombre: maq ? maq.Maquina : `Máquina #${hm.Maquina}`,
      horas100: hm.Horas_100,
      pctEncendidoReal: maq ? maq.Pct_encendido_real : 0.5,
      costoPosesionHora: r2(posesionHora),
      costoOperacionHora: r2(operacionHora),
      tarifaTotalHora: r2(tarifaTotalHora),
      posesion100: r2(posesion100),
      operacion100: r2(operacion100),
      total100: r2(total100),
      tarifaLegadoHora: r2(maq ? maq.Tarifa_uso_hora : hm.Tarifa),
      costoLegado100: r2(hm.Costo_100),
    };
  });

  if (prodMachineRows.length === 0) {
    costoPosesion100 = (product.HT_cotizar || 0) * (param.Desgaste_uso_default_hh || 1.379);
    costoOperacion100 = (product.HT_cotizar || 0) * 1.1;
  }

  const posesionMaqUnit = costoPosesion100 / 100;
  const operacionMaqUnit = costoOperacion100 / 100;
  const matrizToolingUnit = Math.max(0, options.amortizacionMatrizLotePen || 0) / qty;

  // Layer 5: Packaging & Others
  const defaultEmbalajeUnit = ((param.Embalaje_100 || 50) + (param.Otros_100 || 20)) / 100;
  const embalajeOtrosUnit =
    options.embalajeUnitOverride !== undefined
      ? Math.max(0, options.embalajeUnitOverride)
      : defaultEmbalajeUnit;

  // Cash Floor (no imputed rent) vs Full Economic Cost (with Almacén 1 + Planta Metal rent)
  const costoCajaUnit =
    materialConMermaUnit +
    setupUnitCaja +
    conversionUnitCaja +
    posesionMaqUnit +
    operacionMaqUnit +
    matrizToolingUnit +
    embalajeOtrosUnit;

  const costoEconomicoUnit =
    materialTotalEconomicoUnit +
    setupUnitEconomico +
    conversionUnitEconomico +
    posesionMaqUnit +
    operacionMaqUnit +
    matrizToolingUnit +
    embalajeOtrosUnit;

  const costoActivoUnit = costMode === 'caja' ? costoCajaUnit : costoEconomicoUnit;

  // Layer 6: Margin on Sale vs Markup + Client Credit Financial Surcharge
  const vol = (product.Volumen || 'bajo').toLowerCase();
  const margenObjetivoPct =
    vol === 'alto'
      ? param.Margen_vol_alto || 0.35
      : vol === 'medio'
      ? param.Margen_vol_medio || 0.39
      : param.Margen_vol_bajo || 0.43;

  const markupMin = param.Markup_minimo || 0.35;
  const precioListaBaseSinFinancieroUnit =
    margenObjetivoPct < 1 ? costoActivoUnit / (1 - margenObjetivoPct) : costoActivoUnit;
  const precioMarkupReferenciaUnit = costoActivoUnit * (1 + markupMin);
  const margenRealDelMarkupPct = markupMin / (1 + markupMin); // 0.35 / 1.35 = 25.93%

  const baseLotSale = precioListaBaseSinFinancieroUnit * qty;
  const creditSurcharge = calculateClientCreditSurcharge(
    options.client,
    options.agreedCreditDays ?? 0,
    param,
    baseLotSale
  );

  const applySurcharge = options.applyCreditSurcharge ?? true;
  const precioSugeridoFinalUnit = applySurcharge
    ? precioListaBaseSinFinancieroUnit * (1 + creditSurcharge.recargoTotalPct)
    : precioListaBaseSinFinancieroUnit;

  const totalVentaLoteSinIgv = precioSugeridoFinalUnit * qty;
  const totalCostoCajaLote = costoCajaUnit * qty;
  const totalCostoEconomicoLote = costoEconomicoUnit * qty;

  return {
    qty,
    materialFamily: options.materialFamily,
    mermaAplicadaPct: r4(mermaAplicadaPct),
    materialBaseSinMermaUnit: r4(materialBaseSinMermaUnit),
    materialConMermaUnit: r4(materialConMermaUnit),
    recargoAlmacen1Unit: r4(recargoAlmacen1Unit),
    materialTotalEconomicoUnit: r4(materialTotalEconomicoUnit),
    setupHhLote: r2(setupHhLote),
    setupCostLoteCaja: r2(setupCostLoteCaja),
    setupCostLoteEconomico: r2(setupCostLoteEconomico),
    setupUnitCaja: r4(setupUnitCaja),
    setupUnitEconomico: r4(setupUnitEconomico),
    conversionUnitCaja: r4(conversionUnitCaja),
    conversionUnitEconomico: r4(conversionUnitEconomico),
    posesionMaqUnit: r4(posesionMaqUnit),
    operacionMaqUnit: r4(operacionMaqUnit),
    matrizToolingUnit: r4(matrizToolingUnit),
    embalajeOtrosUnit: r4(embalajeOtrosUnit),
    costoCajaUnit: r2(costoCajaUnit),
    costoEconomicoUnit: r2(costoEconomicoUnit),
    costoActivoUnit: r2(costoActivoUnit),
    margenObjetivoPct: r4(margenObjetivoPct),
    precioListaBaseSinFinancieroUnit: r2(precioListaBaseSinFinancieroUnit),
    precioMarkupReferenciaUnit: r2(precioMarkupReferenciaUnit),
    margenRealDelMarkupPct: r4(margenRealDelMarkupPct),
    creditSurcharge,
    precioSugeridoFinalUnit: r2(precioSugeridoFinalUnit),
    totalVentaLoteSinIgv: r2(totalVentaLoteSinIgv),
    totalCostoCajaLote: r2(totalCostoCajaLote),
    totalCostoEconomicoLote: r2(totalCostoEconomicoLote),
    utilidadCajaLote: r2(totalVentaLoteSinIgv - totalCostoCajaLote),
    utilidadEconomicaLote: r2(totalVentaLoteSinIgv - totalCostoEconomicoLote),
    rates,
    machineLines,
  };
}

/**
 * 5. Unified Celindi Oven Economics over real monthly occupancy (default 23 bakes/month):
 *    Combines Marginal Cost (S/ 72.70) + Oven Possession (S/ 1,319.44 / bakes) + Paint Zone Rent (150 m² * S/ 22 / bakes)
 */
export function calculateUnifiedCelindiOvenEconomics(
  paramPintura: CelindiParamPintura,
  paramPlanta: EstrumetalParametros,
  maquinas: EstrumetalMaquina[],
  overrideBakesPerMonth?: number
): CelindiUnifiedOvenEconomics {
  const facility = calculateFacilityRentBreakdown(paramPlanta);
  const hornoMachine =
    maquinas.find((m) => m.id === 5 || m.Maquina.toLowerCase().includes('horno')) || null;

  const hornoDepMes = hornoMachine ? hornoMachine.Dep_mes : 190000 / (12 * 12);
  const capacidadMesHorneadas = Math.max(1, paramPintura.Capacidad_mes || 104);
  const horneadasMesEvaluadas = Math.min(
    capacidadMesHorneadas,
    Math.max(1, overrideBakesPerMonth ?? paramPintura.Horneadas_actuales_mes ?? 23)
  );

  const marginalPorHorneada =
    (paramPintura.GLP_horneada || 0) +
    (paramPintura.Quimicos_horneada || 0) +
    (paramPintura.EPP_horneada || 0) +
    (paramPintura.Energia_horneada || 0) +
    (paramPintura.Consumibles_horneada || 0);

  const posesionHornoPorHorneada = hornoDepMes / horneadasMesEvaluadas;
  const alquilerPinturaMes = facility.alquilerPinturaMesPen;
  const alquilerPorHorneada = alquilerPinturaMes / horneadasMesEvaluadas;

  const costoCajaPorHorneada = marginalPorHorneada + posesionHornoPorHorneada;
  const costoEconomicoPorHorneada = costoCajaPorHorneada + alquilerPorHorneada;

  const comisionPct = Math.min(0.5, Math.max(0, paramPintura.Comision_pct || 0.2));
  const precioEquilibrioEconomicoConComision =
    costoEconomicoPorHorneada / (1 - comisionPct);

  const cicloHoras = Math.max(0.5, paramPintura.Ciclo_horas || 2);
  const tarifaHornoHoraUnificada =
    (posesionHornoPorHorneada + (paramPintura.Energia_horneada || 5)) / cicloHoras;

  const curvaOcupacion = [
    { label: 'Actual Real', horneadasMes: paramPintura.Horneadas_actuales_mes || 23 },
    { label: 'Meta Comercial 50%', horneadasMes: Math.round(capacidadMesHorneadas * 0.5) },
    { label: 'Planta Óptima 75%', horneadasMes: Math.round(capacidadMesHorneadas * 0.75) },
    { label: 'Capacidad Plena 100%', horneadasMes: capacidadMesHorneadas },
  ].map((step) => {
    const pos = hornoDepMes / step.horneadasMes;
    const alq = alquilerPinturaMes / step.horneadasMes;
    return {
      label: step.label,
      horneadasMes: step.horneadasMes,
      ocupacionPct: r2((step.horneadasMes / capacidadMesHorneadas) * 100),
      posesionHorneada: r2(pos),
      alquilerHorneada: r2(alq),
      costoEconomicoHorneada: r2(marginalPorHorneada + pos + alq),
    };
  });

  return {
    horneadasMesEvaluadas,
    capacidadMesHorneadas,
    ocupacionPct: r2((horneadasMesEvaluadas / capacidadMesHorneadas) * 100),
    marginalPorHorneada: r2(marginalPorHorneada),
    hornoDepMes: r2(hornoDepMes),
    posesionHornoPorHorneada: r2(posesionHornoPorHorneada),
    alquilerPinturaMes: r2(alquilerPinturaMes),
    alquilerPorHorneada: r2(alquilerPorHorneada),
    costoCajaPorHorneada: r2(costoCajaPorHorneada),
    costoEconomicoPorHorneada: r2(costoEconomicoPorHorneada),
    precioEquilibrioEconomicoConComision: r2(precioEquilibrioEconomicoConComision),
    tarifaHornoHoraUnificada: r2(tarifaHornoHoraUnificada),
    curvaOcupacion,
  };
}

/**
 * 6. Single-Source-of-Truth Adapter: projects the unified 15 Estrumetal machines into
 *    the FROR MachineResource structure so PaintQuoter, GristModelParametersSheet, and
 *    Excel Quoter share the exact same 15 machines and never diverge.
 */
export function adaptEstrumetalMachinesToFror(
  maquinas: EstrumetalMaquina[],
  exchangeRate: number = 3.67,
  tarifaKwhPen: number = 0.65
): MachineResource[] {
  const tc = Math.max(1, exchangeRate);
  return maquinas.map((m) => {
    const lower = m.Maquina.toLowerCase();
    let area: MachineResource['area'] = 'Armado';
    let codePrefix = 'MAQ';
    if (lower.includes('laser') || lower.includes('cortadora') || lower.includes('cizalla')) {
      area = 'Corte';
      codePrefix = 'COR';
    } else if (lower.includes('plegadora') || lower.includes('dobladora')) {
      area = 'Doblez';
      codePrefix = 'PLE';
    } else if (lower.includes('excéntrica') || lower.includes('excentrica') || lower.includes('prensa')) {
      area = 'Prensado';
      codePrefix = 'PRE';
    } else if (lower.includes('mig') || lower.includes('soldadura') || lower.includes('mallas')) {
      area = 'Soldadura';
      codePrefix = 'SOL';
    } else if (lower.includes('horno')) {
      area = 'Pintura';
      codePrefix = 'PIN';
    } else if (lower.includes('perforadora') || lower.includes('punzon')) {
      area = 'Punzonado';
      codePrefix = 'PUN';
    }

    const weeklyCapacityHours = r2((m.Horas_efectivas_mes || 100) / 4.2);

    return {
      id: `est-mach-${m.id}`,
      code: `${codePrefix}-${String(m.id).padStart(2, '0')}`,
      name: m.Maquina,
      area,
      replacementValueUsd: r2(m.Precio / tc),
      usefulLifeYears: m.Vida_anios,
      powerKw: m.Potencia_kW,
      energyCostPenPerKwh: tarifaKwhPen,
      compressedAirPenPerHour: r2(m.Consumibles_mant_hora * 0.25),
      maintenancePenPerHour: r2(m.Consumibles_mant_hora * 0.75),
      weeklyCapacityHours: Math.max(8, weeklyCapacityHours),
      currentAssignedHours: r2(Math.max(4, weeklyCapacityHours * 0.72)),
      status: 'Operativa',
    };
  });
}
