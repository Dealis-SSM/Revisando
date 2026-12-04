import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMachineHourlyRate,
  calculateMetalPieceMetrics,
  calculateMetalQuoteSummary,
  calculatePaintQuoteSummary,
  calculatePayrollSummary,
  calculateProductionProfitability,
  calculateQuickSheetSummary,
  calculateSteelPieceWeightKg,
  calculateTimeMaterialLogMetrics,
  generatePaintQuoteCommercialText,
  syncMaterialConsumptionAndYield,
} from './erpEngine';
import {
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
  EstrumetalCliente,
  calculateEstrumetalProductPossessionCost,
  normalizeEstrumetalPlantMachines,
  recalculateCleanPlantIndirects,
  recalculateEstrumetalMachinePossession,
} from './gristDataLoader';
import {
  adaptEstrumetalMachinesToFror,
  calculateClientCreditSurcharge,
  calculateFacilityRentBreakdown,
  calculateUnifiedCelindiOvenEconomics,
  calculateUnifiedPlantRates,
  calculateUnifiedProductEconomics,
} from './economicCostingEngine';
import {
  INITIAL_MACHINES,
  INITIAL_METAL_QUOTATIONS,
  INITIAL_OPERATORS,
  INITIAL_OXIDATION_METHODS,
  INITIAL_PAINT_PARAMS,
  INITIAL_PAINT_QUOTE,
  INITIAL_POWDER_CATALOG,
  INITIAL_PRODUCTION_ORDERS,
  INITIAL_QUICK_SHEETS,
  INITIAL_RAW_MATERIALS,
  INITIAL_TIME_MATERIAL_LOGS,
} from '../data/estrumetalSeed';

test('bidirectional material consumption and yield calculation', () => {
  const fromConsumption = syncMaterialConsumptionAndYield('consumption', 0.25);
  assert.equal(fromConsumption.consumptionPerPiece, 0.25);
  assert.equal(fromConsumption.yieldPerUnit, 4);

  const fromYield = syncMaterialConsumptionAndYield('yield', 5);
  assert.equal(fromYield.consumptionPerPiece, 0.2);
  assert.equal(fromYield.yieldPerUnit, 5);
});

test('machine hourly rate FROR + energy + maintenance calculation', () => {
  const durma = INITIAL_MACHINES[0];
  const rate = calculateMachineHourlyRate(durma, 3.75);
  assert.ok(rate.totalPenPerHour > 20);
  assert.ok(rate.totalUsdPerHour > 5);
  assert.equal(rate.utilizationPct, 83);
});

test('metalworking quotation piece and summary calculation (Prodac Jaulas)', () => {
  const quote = INITIAL_METAL_QUOTATIONS[0];
  const comedero = quote.pieces[0];
  const metrics = calculateMetalPieceMetrics(comedero, quote, INITIAL_MACHINES);

  assert.equal(metrics.totalQuantity, 1000);
  assert.equal(metrics.scaleFactor, 1);
  assert.equal(metrics.materialCostUsd, 2965.4); // 1000 * 0.25 * 11.20 + 165.40 subpiece
  assert.ok(metrics.totalHH > 50);
  assert.ok(metrics.salePriceUsd > metrics.totalCostUsd);

  const summary = calculateMetalQuoteSummary(quote, INITIAL_MACHINES);
  assert.ok(summary.withoutAutoUsd > 10000);
  assert.equal(summary.autoOnlyUsd, 0); // KIT CABECERAS is unchecked by default
  assert.equal(summary.withAutoUsd, summary.withoutAutoUsd);
});

test('electrostatic paint quotation calculation & detraccion 037 rule (Shop Smart OP-2026-0088)', () => {
  const summary = calculatePaintQuoteSummary(
    INITIAL_PAINT_QUOTE,
    INITIAL_PAINT_PARAMS,
    INITIAL_OXIDATION_METHODS,
    INITIAL_POWDER_CATALOG,
    INITIAL_RAW_MATERIALS,
    3.75
  );

  assert.equal(summary.totalPiecesCount, 4);
  assert.equal(summary.totalPowderKg, 3.5);
  assert.equal(summary.powderCostPen, 63.0);
  assert.equal(summary.glpPerBakePen, 23.83);
  assert.equal(summary.ovenPerBakePen, 36.49);
  assert.equal(summary.appliesDetraccion037, true); // Con IGV > S/ 700
  assert.ok(summary.saleValueWithIgvPen > 700);

  const text = generatePaintQuoteCommercialText(INITIAL_PAINT_QUOTE, summary);
  assert.ok(text.includes('1. PINTURA ELECTROSTÁTICA EN POLVO AL HORNO: TRAPEZOIDAL'));
  assert.ok(text.includes('2. PREPARACIÓN DE SUPERFICIE POR OXIDACIÓN: TRAPEZOIDAL'));
});

test('industrial payroll and plant HH tariff calculation', () => {
  const payroll = calculatePayrollSummary(INITIAL_OPERATORS, 85);
  assert.equal(payroll.operatorRows.length, 6);
  assert.ok(payroll.totalMonthlyPayrollCostPen > 20000);
  assert.ok(payroll.calculatedPlantTariffHHPen > 24 && payroll.calculatedPlantTariffHHPen < 34);
});

test('production profitability and HH deviation (Mobilia Septiembre +34.6%)', () => {
  const mobilia = INITIAL_PRODUCTION_ORDERS[0];
  const prof = calculateProductionProfitability(mobilia);
  assert.equal(prof.hhDeviationPct, 34.6);
  assert.ok(prof.realUtilityPen > 10000);
});

test('theoretical steel plate weight (7.85 g/cm3) and QuickSheet summary calculation', () => {
  const { weightKg, areaM2 } = calculateSteelPieceWeightKg(1000, 1000, 1.0);
  assert.equal(areaM2, 1);
  assert.equal(weightKg, 7.85);

  const sheetSummary = calculateQuickSheetSummary(INITIAL_QUICK_SHEETS[0]);
  assert.equal(sheetSummary.rowMetrics.length, 4);
  assert.ok(sheetSummary.totalSalePen > sheetSummary.totalCostPen);
  assert.ok(sheetSummary.totalWeightKg > 500);
});

test('production floor time and material log calculation', () => {
  const sampleLog = INITIAL_TIME_MATERIAL_LOGS[0]; // 07:30 to 16:45 (9.25h) - 45m break = 8.5h net
  const metrics = calculateTimeMaterialLogMetrics(
    sampleLog,
    INITIAL_MACHINES,
    INITIAL_RAW_MATERIALS,
    28.06,
    3.75
  );
  assert.equal(metrics.netHours, 8.5);
  assert.equal(metrics.regularHours, 8.5);
  assert.equal(metrics.overtimeHours, 0);
  assert.ok(metrics.materialCostPen > 900); // 18 * 55.50
  assert.ok(metrics.totalLogCostPen > 1200);
});

test('Laser Juggernaut Costo de Posesion (60% annual uptime, outside CI) recovers 100% in 10.0 years instead of 30.7 years', () => {
  const laser = recalculateEstrumetalMachinePossession(
    {
      id: 1,
      Maquina: 'Laser Juggernaut',
      Rotacion: 'alta',
      Precio: 456000,
      Vida_anios: 10,
      Dep_mes: 3800,
      Pct_uso: 0.4,
      Pct_tiempo: 0.6,
      Tarifa_uso_hora: 7.3076923,
      Desgaste_tiempo_mes: 2280,
      Pct_encendido_real: 0.6,
      Potencia_kW: 28,
      Consumibles_mant_hora: 14.5,
    },
    208,
    0.65
  );

  // 208 h/mes * 0.60 = 124.8 h/mes (1497.6 h/año)
  assert.equal(laser.Horas_efectivas_mes, 124.8);
  assert.equal(laser.Horas_efectivas_anio, 1497.6);
  // Costo de Posesión = 3800 / 124.8 = S/ 30.45 / h (18.27 base 100% + 12.18 recargo inactividad)
  assert.equal(laser.Dep_hora_100pct, 18.27);
  assert.equal(laser.Recargo_inactividad_hora, 12.18);
  assert.equal(laser.Costo_posesion_hora, 30.45);
  // Costo de Operación = (28 * 0.65) + 14.50 = 18.20 + 14.50 = S/ 32.70 / h
  assert.equal(laser.Energia_hora, 18.2);
  assert.equal(laser.Costo_operacion_hora, 32.7);
  // Tarifa Total = 30.45 + 32.70 = S/ 63.15 / h
  assert.equal(laser.Tarifa_total_hora, 63.15);
  // Payback audit: 10.0 years exact (vs 30.6 years legacy)
  assert.equal(laser.Anios_reposicion_posesion, 10.0);
  assert.equal(laser.Anios_reposicion_legado, 30.6);
});

test('Clean Indirect Costs exclude machine depreciation and Product Costing separates Costo de Posesion + Operacion', () => {
  const cleanCi = recalculateCleanPlantIndirects(DEFAULT_PARAMETROS_ESTRUMETAL);
  // 23698.74 + 7132 + 2425 + 4236.84 = 37492.58 (excludes 8600.42 machine time depreciation)
  assert.equal(cleanCi.pozoCiLimpioMes, 37492.58);
  assert.equal(cleanCi.tarifaCiLimpiaHh, 18.4438);

  const laser = recalculateEstrumetalMachinePossession(
    {
      id: 1,
      Maquina: 'Laser Juggernaut',
      Rotacion: 'alta',
      Precio: 456000,
      Vida_anios: 10,
      Pct_uso: 0.4,
      Pct_tiempo: 0.6,
      Tarifa_uso_hora: 7.3077,
      Desgaste_tiempo_mes: 2280,
    },
    208,
    0.65
  );

  const prodCost = calculateEstrumetalProductPossessionCost(
    {
      id: 99,
      Nombre: 'GABINETE CORTE LASER',
      Etiqueta: 'Chapa',
      Volumen: 'medio',
      Alambre_2: 0,
      Alambre_3: 0,
      Alambre_4: 0,
      Alambre_5: 0,
      Varilla_6: 0,
      Varilla_9: 0,
      Galv_8: 0,
      Galv_10: 0,
      Galv_12: 0,
      Material_otro: 0,
      Material: 15.0,
      HT_manual: 12,
      HT_estimado: 12,
      HT_real: 12,
      HT_cotizar: 12,
      Fuente_HT: 'medido',
      Desgaste_uso_100: 29.23,
      CI_unit: 3.01,
      Costo_unit: 18.71,
      Piso_variable: 16.13,
      Precio_lista: 30.67,
      Precio_markup_jefe: 25.26,
      Estado: 'OK',
      Chequeo_material: 'OK',
      Notas: '',
      Setup_hh: 0,
      Und_por_hora: 10,
    },
    DEFAULT_PARAMETROS_ESTRUMETAL,
    [laser],
    [{ id: 1, Producto: 99, Maquina: 1, Horas_100: 4, Tarifa: 7.3077, Costo_100: 29.23 }]
  );

  // 4 hours of Laser per 100 units:
  // Costo Posesión 100u = 4 * 30.45 = S/ 121.80
  // Costo Operación 100u = 4 * 32.70 = S/ 130.80
  assert.equal(prodCost.costoPosesion100, 121.8);
  assert.equal(prodCost.costoOperacion100, 130.8);
  assert.equal(prodCost.costoMaquinaTotal100, 252.6);
  assert.ok(prodCost.costoUnitReal > 18.71);
});

test('normalizeEstrumetalPlantMachines replaces legacy 6 prensas excentricas with 2 separate editable eccentric presses', () => {
  const normalized = normalizeEstrumetalPlantMachines(
    [
      {
        id: 1,
        fields: {
          Maquina: 'Laser Juggernaut',
          Rotacion: 'alta',
          Precio: 456000,
          Vida_anios: 10,
          Pct_uso: 0.4,
          Pct_tiempo: 0.6,
          Tarifa_uso_hora: 7.3077,
          Desgaste_tiempo_mes: 2280,
        },
      },
      {
        id: 12,
        fields: {
          Maquina: '6 prensas excentricas',
          Rotacion: 'baja',
          Precio: 100000,
          Vida_anios: 14,
          Pct_uso: 0.7,
          Pct_tiempo: 0.3,
          Tarifa_uso_hora: 2.0032,
          Desgaste_tiempo_mes: 178.57,
        },
      },
    ],
    208,
    0.65
  );

  assert.equal(normalized.length, 3);
  const exc1 = normalized.find((m) => m.id === 12);
  const exc2 = normalized.find((m) => m.id === 15);
  assert.ok(exc1, 'Prensa Excéntrica #1 must exist');
  assert.ok(exc2, 'Prensa Excéntrica #2 must exist');
  assert.equal(exc1.Maquina, 'Prensa Excéntrica #1 (Pesada)');
  assert.equal(exc2.Maquina, 'Prensa Excéntrica #2 (Mediana)');
  assert.notEqual(exc1.Precio, exc2.Precio);
  assert.notEqual(exc1.Costo_posesion_hora, exc2.Costo_posesion_hora);
  assert.notEqual(exc1.Tarifa_total_hora, exc2.Tarifa_total_hora);
  assert.equal(exc1.Anios_reposicion_posesion, 14.0);
  assert.equal(exc2.Anios_reposicion_posesion, 14.0);
});

test('VES 1,403.86 m² facility rent breakdown separates 240 m² Almacen 1 (+8% material), 150 m² Pintura, and 1,013.86 m² Planta Metal', () => {
  const facility = calculateFacilityRentBreakdown(DEFAULT_PARAMETROS_ESTRUMETAL);
  assert.equal(facility.areaTotalM2, 1403.86);
  assert.equal(facility.areaAlmacen1M2, 240);
  assert.equal(facility.areaPinturaM2, 150);
  assert.equal(facility.areaPlantaMetalM2, 1013.86);
  assert.equal(facility.alquilerAlmacen1MesPen, 5280);
  assert.equal(facility.alquilerPinturaMesPen, 3300);
  assert.equal(facility.alquilerPlantaMetalMesPen, 22304.92);
  assert.equal(facility.alquilerTotalMesPen, 30884.92);
  assert.equal(facility.recargoAlmacen1Pct, 0.08); // 5280 / 66000 = +8.0%
});

test('Unified plant HH rates clean machine electricity from Fijos_mes and apply 82% billable efficiency (Caja vs Economica)', () => {
  const rates = calculateUnifiedPlantRates(DEFAULT_PARAMETROS_ESTRUMETAL, []);
  // Fijos 7132 - 2800 luz maquinas = 4332
  assert.equal(rates.fijosLimpiosMes, 4332);
  // Pozo Caja = 23698.74 + 4332 + 2425 + 4236.84 = 34692.58
  assert.equal(rates.pozoCajaMes, 34692.58);
  // HH Facturables = 2032.8 * 0.82 = 1666.90
  assert.equal(rates.hhFacturablesMes, 1666.9);
  // Tarifa HH Caja = 34692.58 / 1666.90 = S/ 20.81
  assert.equal(rates.tarifaHhCaja, 20.81);
  // Tarifa HH Economica = (34692.58 + 22304.92) / 1666.90 = S/ 34.19
  assert.equal(rates.tarifaHhEconomica, 34.19);
  assert.equal(rates.tarifaHhActiva, 34.19);
});

test('Client credit surcharge uses max(agreedDays, Dias_pago_prom) and raises alert on chronic slow payers', () => {
  const slowClient = {
    id: 1,
    RUC: '20100049181',
    Razon_social: 'PRODAC S.A.',
    Dias_pago_prom: 62,
    Vencido_hoy: 85000,
    Por_vencer_hoy: 20000,
    Total_cobrado: 500000,
  } as unknown as EstrumetalCliente;
  const surcharge = calculateClientCreditSurcharge(
    slowClient,
    30, // pactado 30d pero paga en 62d
    DEFAULT_PARAMETROS_ESTRUMETAL,
    10000
  );
  assert.equal(surcharge.diasExposicionEfectivos, 62);
  // (0.02 / 30) * 62 = 0.04133 -> 4.13% + detraccion (0.10 * 0.02 * 2 = 0.40%) = 4.53%
  assert.ok(surcharge.recargoTotalPct > 0.045);
  assert.equal(surcharge.nivelRiesgo, 'alto');
  assert.ok(surcharge.alertaCredito && surcharge.alertaCredito.includes('62 días'));

  const cashSurcharge = calculateClientCreditSurcharge(null, 0, DEFAULT_PARAMETROS_ESTRUMETAL, 10000);
  assert.equal(cashSurcharge.diasExposicionEfectivos, 0);
  assert.equal(cashSurcharge.recargoTotalPct, 0);
  assert.equal(cashSurcharge.alertaCredito, null);
});

test('Unified 6-layer product economics dilutes fixed Setup_hh by lot qty, applies 15% laser scrap & 8% Almacen 1 surcharge', () => {
  const laser = recalculateEstrumetalMachinePossession(
    {
      id: 1,
      Maquina: 'Laser Juggernaut',
      Rotacion: 'alta',
      Precio: 456000,
      Vida_anios: 10,
      Pct_uso: 0.4,
      Pct_tiempo: 0.6,
      Tarifa_uso_hora: 7.3077,
      Desgaste_tiempo_mes: 2280,
    },
    208,
    0.65
  );
  const sampleProduct = {
    id: 50,
    Nombre: 'BANDEJA PLANCHA LASER',
    Etiqueta: 'Chapa',
    Volumen: 'medio',
    Alambre_2: 0,
    Alambre_3: 0,
    Alambre_4: 0,
    Alambre_5: 0,
    Varilla_6: 0,
    Varilla_9: 0,
    Galv_8: 0,
    Galv_10: 0,
    Galv_12: 0,
    Material_otro: 0,
    Material: 20.9, // 20.00 base * 1.045
    HT_manual: 10,
    HT_estimado: 10,
    HT_real: 10,
    HT_cotizar: 10,
    Fuente_HT: 'medido',
    Desgaste_uso_100: 29.23,
    CI_unit: 3.01,
    Costo_unit: 25,
    Piso_variable: 21,
    Precio_lista: 40,
    Precio_markup_jefe: 34,
    Estado: 'OK',
    Chequeo_material: 'OK',
    Notas: '',
    Setup_hh: 2,
    Und_por_hora: 10,
  };

  const lot20 = calculateUnifiedProductEconomics(
    sampleProduct,
    DEFAULT_PARAMETROS_ESTRUMETAL,
    [laser],
    [{ id: 1, Producto: 50, Maquina: 1, Horas_100: 5, Tarifa: 7.3077, Costo_100: 36.54 }],
    {
      qty: 20,
      materialFamily: 'plancha_laser',
      setupHhOverride: 2,
      amortizacionMatrizLotePen: 200,
      costMode: 'economico',
    }
  );
  const lot200 = calculateUnifiedProductEconomics(
    sampleProduct,
    DEFAULT_PARAMETROS_ESTRUMETAL,
    [laser],
    [{ id: 1, Producto: 50, Maquina: 1, Horas_100: 5, Tarifa: 7.3077, Costo_100: 36.54 }],
    {
      qty: 200,
      materialFamily: 'plancha_laser',
      setupHhOverride: 2,
      amortizacionMatrizLotePen: 200,
      costMode: 'economico',
    }
  );

  // Material base 20 * 1.15 (15% laser scrap) = 23.00; Almacen 1 (+8%) = +1.84 -> 24.84
  assert.equal(lot20.mermaAplicadaPct, 0.15);
  assert.equal(Math.round(lot20.materialConMermaUnit * 100) / 100, 23.0);
  assert.equal(Math.round(lot20.recargoAlmacen1Unit * 100) / 100, 1.84);
  // Setup fixed 2h * 34.19 = 68.38 -> 3.419/u on 20u vs 0.3419/u on 200u (10x dilution)
  assert.ok(lot20.setupUnitEconomico > lot200.setupUnitEconomico * 9.5);
  // Matrix tooling: 200/20 = S/ 10/u vs 200/200 = S/ 1/u
  assert.equal(lot20.matrizToolingUnit, 10);
  assert.equal(lot200.matrizToolingUnit, 1);
  // Economic cost strictly higher than Cash floor (due to VES rent)
  assert.ok(lot20.costoEconomicoUnit > lot20.costoCajaUnit);
  // Markup +35% equals 25.93% margin on sale
  assert.equal(lot20.margenRealDelMarkupPct, 0.2593);
});

test('Celindi unified oven economics accounts for 23 real bakes/month + oven possession + 150 m² rent', () => {
  const horno = recalculateEstrumetalMachinePossession(
    {
      id: 5,
      Maquina: 'Horno pintura electrostática',
      Rotacion: 'media',
      Precio: 190000,
      Vida_anios: 12,
      Pct_uso: 0.4,
      Pct_tiempo: 0.6,
      Tarifa_uso_hora: 2.5374,
      Desgaste_tiempo_mes: 791.67,
    },
    208,
    0.65
  );
  const econ23 = calculateUnifiedCelindiOvenEconomics(
    DEFAULT_PARAM_PINTURA,
    DEFAULT_PARAMETROS_ESTRUMETAL,
    [horno],
    23
  );
  const econ52 = calculateUnifiedCelindiOvenEconomics(
    DEFAULT_PARAM_PINTURA,
    DEFAULT_PARAMETROS_ESTRUMETAL,
    [horno],
    52
  );

  // Marginal 72.70 + Posesion (1319.44 / 23 = 57.37) + Alquiler 150m2 (3300 / 23 = 143.48) = 273.55
  assert.equal(econ23.marginalPorHorneada, 72.7);
  assert.equal(econ23.posesionHornoPorHorneada, 57.37);
  assert.equal(econ23.alquilerPorHorneada, 143.48);
  assert.equal(econ23.costoCajaPorHorneada, 130.07);
  assert.equal(econ23.costoEconomicoPorHorneada, 273.55);
  // At 52 bakes/month, unit fixed costs drop dramatically
  assert.ok(econ52.costoEconomicoPorHorneada < 170);
  assert.equal(econ23.curvaOcupacion.length, 4);
});

test('adaptEstrumetalMachinesToFror projects all unified plant machines into FROR MachineResource structure', () => {
  const normalized = normalizeEstrumetalPlantMachines(
    [
      {
        id: 1,
        fields: {
          Maquina: 'Laser Juggernaut',
          Rotacion: 'alta',
          Precio: 456000,
          Vida_anios: 10,
          Pct_uso: 0.4,
          Pct_tiempo: 0.6,
          Tarifa_uso_hora: 7.3077,
          Desgaste_tiempo_mes: 2280,
        },
      },
      {
        id: 12,
        fields: {
          Maquina: '6 prensas excentricas',
          Rotacion: 'baja',
          Precio: 100000,
          Vida_anios: 14,
          Pct_uso: 0.7,
          Pct_tiempo: 0.3,
          Tarifa_uso_hora: 2.0032,
          Desgaste_tiempo_mes: 178.57,
        },
      },
    ],
    208,
    0.65
  );
  const fror = adaptEstrumetalMachinesToFror(normalized, 3.67, 0.65);
  assert.equal(fror.length, 3);
  assert.equal(fror[0].area, 'Corte');
  assert.equal(fror[1].area, 'Prensado');
  assert.equal(fror[2].area, 'Prensado');
  assert.equal(fror[1].name, 'Prensa Excéntrica #1 (Pesada)');
  assert.equal(fror[2].name, 'Prensa Excéntrica #2 (Mediana)');
});



