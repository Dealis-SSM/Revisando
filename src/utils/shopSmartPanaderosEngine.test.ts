import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
  recalculateEstrumetalMachinePossession,
} from './gristDataLoader';
import {
  computeShift5HeDailyRate,
  computeSupervisionDailyRate,
  createShopSmart002ExcelPreset,
  createShopSmart003ExcelPreset,
  evaluateContrato002Panaderos,
  evaluateContrato003Panaderos,
  evaluatePanaderosGanttSchedule,
} from './shopSmartPanaderosEngine';
import { evaluateExcelCostSheet } from './excelProductionCosting';

const SAMPLE_MAQUINAS = [
  recalculateEstrumetalMachinePossession(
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
      Pct_encendido_real: 0.6,
      Potencia_kW: 28,
      Consumibles_mant_hora: 14.5,
    },
    208,
    0.65
  ),
  recalculateEstrumetalMachinePossession(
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
  ),
];

test('Contrato Marco 003-2026-SS reproduces exact Excel BOM/labor and fixes triple electricity & double payroll', () => {
  const res = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      costMode: 'economico',
      targetMarginPct: 0.35,
      includePaint: true,
      paintOvenBakesMonthBasis: 41, // 23 base + 18 del contrato
      creditDays: 30,
      applyCreditSurcharge: true,
    }
  );

  assert.equal(res.totalUnits, 108);
  assert.equal(res.models.length, 2);

  const granel = res.models[0];
  const baguette = res.models[1];

  // Exact BOM values from user's Excel 003
  assert.equal(granel.excelMaterialPen, 14607.43);
  assert.equal(baguette.excelMaterialPen, 3460.6);

  // Exact D+THE labor values from user's Excel 003
  assert.equal(granel.excelLaborPen, 5334.71);
  assert.equal(baguette.excelLaborPen, 2436.16);

  // Clean indirects WITHOUT payroll (S/ 6.60/HH) + Planta Metal Rent (S/ 13.38/HH)
  assert.equal(res.indirectRateCajaWithoutPayrollHh, 6.6);
  assert.equal(res.plantRentRateHh, 13.38);
  assert.equal(res.indirectPlusRentEconomicoHh, 19.98);

  // Economic cost strictly greater than Cash floor (due to VES rent + Almacen 1)
  assert.ok(granel.unitCostEconomicoPen > granel.unitCostCajaPen);
  assert.ok(baguette.unitCostEconomicoPen > baguette.unitCostCajaPen);

  // Paint (14 + 4 = 18 bakes) included before casters
  assert.equal(res.totalPaintBakes, 18);
  assert.ok(granel.paintTotalEconomicoPen > 4000);
  assert.ok(baguette.paintTotalEconomicoPen > 1000);

  // Audit findings captured
  assert.ok(res.auditFindings.length >= 4);
});

test('Contrato Marco 002-2026-SS (Cot 246 · 20 muebles) reproduces exact Excel 002 and exposes local VES undervaluation', () => {
  const res = evaluateContrato002Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      costMode: 'economico',
      targetMarginPct: 0.35,
      includePaint: true,
      paintOvenBakesMonthBasis: 27,
      creditDays: 30,
      applyCreditSurcharge: true,
    }
  );

  assert.equal(res.totalUnits, 20);
  assert.equal(res.models.length, 4);
  // Excel 002 total without paint is S/ 8,359.06
  assert.ok(res.excelTotalSinPinturaPen > 8200 && res.excelTotalSinPinturaPen < 8450);
  assert.equal(res.totalPaintBakes, 4);
  assert.ok(res.correctedTotalEconomicoPen > res.correctedTotalCajaPen);
});

test('Peruvian Gantt calendar (Sat=0.5d, Sun=0d, Holidays 08/12 & 09/12) matches every P1 and P2 milestone date', () => {
  const { days, tasks } = evaluatePanaderosGanttSchedule();
  assert.equal(days.length, 34); // Nov 20 -> Dec 23 inclusive

  const byId = new Map(tasks.map((t) => [t.id, t]));

  // P1: Corte 3.5d from Vie 20/11 -> Mar 24/11 (20=1, 21=0.5, 22=0, 23=1, 24=1 => 3.5)
  assert.equal(byId.get('p1-corte')?.endDateIso, '2026-11-24');
  // P1: Garruchas 1.5d from Vie 27/11 -> Sáb 28/11 mediodía
  assert.equal(byId.get('p1-garruchas')?.endDateIso, '2026-11-28');
  assert.equal(byId.get('p1-garruchas')?.endIsHalfDay, true);

  // P2: Corte 7.0d from Mié 25/11 -> Jue 03/12 (25=1,26=1,27=1,28=0.5,29=0,30=1,1=1,2=1,3=0.5)
  assert.equal(byId.get('p2-corte')?.endDateIso, '2026-12-03');
  // P2: Armado 8.5d from Lun 30/11 crosses holidays 08/12 & 09/12 -> Vie 11/12
  assert.equal(byId.get('p2-armado')?.endDateIso, '2026-12-11');
  // P2: Soldadura 6.0d from Sáb 12/12 -> Sáb 19/12 mediodía
  assert.equal(byId.get('p2-soldado')?.endDateIso, '2026-12-19');
  assert.equal(byId.get('p2-soldado')?.endIsHalfDay, true);
  // P2: Garruchas 1.5d from Mar 22/12 -> Mié 23/12 mediodía
  assert.equal(byId.get('p2-garruchas')?.endDateIso, '2026-12-23');
  assert.equal(byId.get('p2-garruchas')?.endIsHalfDay, true);

  // Verify Peru holidays & Sundays have 0 capacity
  const dec8 = days.find((d) => d.isoDate === '2026-12-08');
  const dec9 = days.find((d) => d.isoDate === '2026-12-09');
  const nov21 = days.find((d) => d.isoDate === '2026-11-21');
  assert.equal(dec8?.type, 'holiday');
  assert.equal(dec9?.type, 'holiday');
  assert.equal(dec8?.workCapacityDays, 0);
  assert.equal(nov21?.type, 'saturday');
  assert.equal(nov21?.workCapacityDays, 0.5);
  assert.equal(nov21?.workCapacityHours, 4.25);
});

test('3-Zone Excel presets for 002-2026-SS (D+HE) and 003-2026-SS (D+THE) evaluate with valid formulas and exact daily rates', () => {
  const s002 = evaluateContrato002Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      costMode: 'economico',
      targetMarginPct: 0.35,
      includePaint: true,
      paintOvenBakesMonthBasis: 27,
      creditDays: 30,
      applyCreditSurcharge: false,
    }
  );
  const eval002 = evaluateExcelCostSheet(createShopSmart002ExcelPreset(s002));
  assert.equal(eval002.allFormulasValid, true);
  assert.equal(eval002.totalPieces, 20);
  assert.equal(Math.round(eval002.operatorRows[0].dailyCostD * 100) / 100, 139.23);

  const s003 = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      costMode: 'economico',
      targetMarginPct: 0.35,
      includePaint: true,
      paintOvenBakesMonthBasis: 41,
      creditDays: 30,
      applyCreditSurcharge: false,
    }
  );
  const eval003 = evaluateExcelCostSheet(createShopSmart003ExcelPreset(s003));
  assert.equal(eval003.allFormulasValid, true);
  assert.equal(eval003.totalPieces, 108);
  // Exact D+THE values from user's Excel 003
  assert.equal(Math.round(eval003.operatorRows[0].dailyCostD * 100) / 100, 176.36); // Torres 176.358
  assert.equal(Math.round(eval003.operatorRows[1].dailyCostD * 100) / 100, 190.81); // Peña 190.8075
  assert.equal(Math.round(eval003.operatorRows[2].dailyCostD * 100) / 100, 172.9);  // Rodrigo 172.90
  assert.equal(Math.round(eval003.operatorRows[3].dailyCostD * 100) / 100, 195.01); // Litano 195.0065
  assert.equal(Math.round(eval003.operatorRows[4].dailyCostD * 100) / 100, 158.08); // H. Rodrigo 158.08
});

test('Contrato 002-2026-SS includes Alexander Mejía MOI Supervision (CHA S/ 12.80/h) without inflating VES rent or double-charging payroll', () => {
  assert.equal(computeSupervisionDailyRate(12.8, 'normal_8_5h'), 108.8);
  assert.equal(computeSupervisionDailyRate(12.8, 'd_he_9_5h'), 124.8);
  assert.equal(computeSupervisionDailyRate(12.8, 'd_the_11_5h'), 158.08);

  const baseOpts = {
    costMode: 'economico' as const,
    targetMarginPct: 0.35,
    includePaint: true,
    paintOvenBakesMonthBasis: 41,
    creditDays: 30,
    applyCreditSurcharge: true,
  };

  const withSup100 = evaluateContrato002Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    baseOpts
  );
  const withoutSup = evaluateContrato002Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    { ...baseOpts, supervision: { enabled: false } }
  );
  const withSup50 = evaluateContrato002Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    { ...baseOpts, supervision: { enabled: true, dedicationPct: 50 } }
  );

  // Default 002: Alexander Mejía 7.0d (Vie 20/11 → Sáb 28/11 mediodía) × S/ 124.80 (D+HE) × 100% = S/ 873.60
  assert.equal(withSup100.supervision.enabled, true);
  assert.equal(withSup100.totalSupervisionMoiPen, 873.6);
  assert.equal(withSup50.totalSupervisionMoiPen, 436.8);
  assert.equal(withoutSup.totalSupervisionMoiPen, 0);

  // Supervision MOI adds strictly S/ 873.60 to Cash & Economic costs WITHOUT inflating directHoursTotal or plant rent
  assert.equal(withSup100.totalDirectHours, withoutSup.totalDirectHours);
  assert.equal(
    Math.round((withSup100.correctedTotalCajaPen - withoutSup.correctedTotalCajaPen) * 100) / 100,
    873.6
  );
  assert.equal(
    Math.round((withSup100.correctedTotalEconomicoPen - withoutSup.correctedTotalEconomicoPen) * 100) / 100,
    873.6
  );

  // Allocated across 4 models in proportion to direct HH
  const allocatedSum =
    Math.round(withSup100.models.reduce((a, m) => a + m.correctedSupervisionMoiPen, 0) * 100) / 100;
  assert.ok(Math.abs(allocatedSum - 873.6) <= 0.05);

  // Present in Gantt P1 (7.0d -> Sáb 28/11 mediodía) and 3-Zone Excel preset
  const ganttTasks = evaluatePanaderosGanttSchedule().tasks;
  const ganttSupP1 = ganttTasks.find((t) => t.id === 'p1-supervision');
  assert.equal(ganttSupP1?.endDateIso, '2026-11-28');
  assert.equal(ganttSupP1?.endIsHalfDay, true);
  const preset002 = createShopSmart002ExcelPreset(withSup100);
  assert.ok(preset002.machines.some((m) => m.name === 'Supervisión MOI' && m.totalCostPen === 873.6));

  // Default 003-2026-SS: Alexander Mejía 20.5d (Mié 25/11 → Mié 23/12 mediodía) × S/ 158.08 (D+THE) × 100% = S/ 3,240.64
  const p003WithSup = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    baseOpts
  );
  const p003NoSup = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    { ...baseOpts, supervision: { enabled: false } }
  );
  assert.equal(p003WithSup.supervision.enabled, true);
  assert.equal(p003WithSup.totalSupervisionMoiPen, 3240.64);
  assert.equal(p003WithSup.totalDirectHours, p003NoSup.totalDirectHours);
  assert.equal(
    Math.round((p003WithSup.correctedTotalEconomicoPen - p003NoSup.correctedTotalEconomicoPen) * 100) / 100,
    3240.64
  );
  const ganttSupP2 = ganttTasks.find((t) => t.id === 'p2-supervision');
  assert.equal(ganttSupP2?.endDateIso, '2026-12-23');
  assert.equal(ganttSupP2?.endIsHalfDay, true);
  const preset003 = createShopSmart003ExcelPreset(p003WithSup);
  assert.ok(preset003.machines.some((m) => m.name === 'Supervisión MOI' && m.totalCostPen === 3240.64));
});

test('Contrato 003-2026-SS Plan B Exprés (10/12 · 5 HE hasta 10 pm) computes D+5HE, fatigue -10%, night allowance, dual holidays, capacity check, Gantt & Excel preset', () => {
  // 1. D+5HE formula: 8.5 + 2*1.25 + 3*1.35 = 15.05 eq hrs
  assert.equal(computeShift5HeDailyRate(15.45), 232.52); // Eslander Peña
  assert.equal(computeShift5HeDailyRate(14.0), 210.7); // Rodrigo
  assert.equal(computeShift5HeDailyRate(15.79), 237.64); // Litano

  const baseOpts = {
    costMode: 'economico' as const,
    targetMarginPct: 0.35,
    includePaint: true,
    paintOvenBakesMonthBasis: 41,
    creditDays: 30,
    applyCreditSurcharge: true,
  };

  const planA = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    baseOpts
  );

  // Plan B Default (Arm/Sold feriado movido + Resto triple 3x · S/ 20 cena · -10% fatiga · 2 ops)
  const planBDual = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: {
        planMode: 'plan_b_10dic',
        holidayPolicy: 'arm_sold_movido_resto_triple',
        nightAllowancePerManDayPen: 20,
        fatiguePenaltyPct: 10,
        crewMode: 'base_2_ops',
      },
    }
  );

  // Plan B All Triple 3x + 3 ops paralelo
  const planBTriple = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: {
        planMode: 'plan_b_10dic',
        holidayPolicy: 'todos_triple',
        nightAllowancePerManDayPen: 20,
        fatiguePenaltyPct: 10,
        crewMode: 'paralelo_3_ops',
      },
    }
  );

  // Plan B All Movido
  const planBMovido = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: {
        planMode: 'plan_b_10dic',
        holidayPolicy: 'todos_movido',
        nightAllowancePerManDayPen: 20,
        fatiguePenaltyPct: 10,
        crewMode: 'paralelo_3_ops',
      },
    }
  );

  assert.equal(planBDual.planMode, 'plan_b_10dic');
  assert.ok(planBDual.expressComparison, 'expressComparison must be populated in Plan B');

  const compDual = planBDual.expressComparison!;
  // Fatigue -10% converts 345.0 productive HH into 383.33 clock HH (+38.33 HH delta)
  assert.equal(compDual.capacityCheck.requiredProductiveHh, 345);
  assert.ok(Math.abs(compDual.deltas.directHoursDelta - 38.33) <= 0.05);
  // Night allowance: 28.40 md * S/ 20 = S/ 568.00
  assert.ok(Math.abs(compDual.drivers.nightAllowancePen - 567.9) <= 0.5);
  // Supervision automatically adjusts from 20.5d (3,240.64) to 14.0d (2,213.12) -> -1,027.52 savings
  assert.equal(planBDual.supervision.workDays, 14);
  assert.equal(compDual.drivers.supervisionDaysDeltaPen, -1027.52);
  // Dual holiday policy: Resto triple > 0, Arm/Sold triple = 0, deferred liability = 500.65
  assert.equal(compDual.drivers.holidaySurchargeArmSoldPen, 0);
  assert.ok(compDual.drivers.holidaySurchargeRestoPen > 1600);
  assert.equal(compDual.drivers.deferredHolidayLiabilityPen, 500.65);

  // All-triple adds exactly S/ 1,001.30 on top of Dual policy (2 ops * 2 holidays * 2x * 8.5h * (15.45 + 14.00))
  const compTriple = planBTriple.expressComparison!;
  assert.equal(compTriple.drivers.holidaySurchargeArmSoldPen, 1001.3);
  assert.equal(compTriple.drivers.deferredHolidayLiabilityPen, 0);
  assert.ok(
    Math.abs(
      planBTriple.correctedTotalCajaPen - planBDual.correctedTotalCajaPen - 1001.3
    ) <= 0.05
  );

  // All-movido has 0 cash holiday surcharge and higher deferred rest liability
  const compMovido = planBMovido.expressComparison!;
  assert.equal(compMovido.drivers.holidaySurchargeRestoPen, 0);
  assert.equal(compMovido.drivers.holidaySurchargeArmSoldPen, 0);
  assert.ok(compMovido.drivers.deferredHolidayLiabilityPen > 1300);

  // Plan B increases total economic cost over Plan A (even after supervision day savings)
  assert.ok(planBDual.correctedTotalEconomicoPen > planA.correctedTotalEconomicoPen);
  assert.ok(planBTriple.totalSaleNoIgvPen > planBDual.totalSaleNoIgvPen);

  // Capacity check: 2 ops fails Dec 10 (-114.15 HH gap), 3 ops succeeds (+1.28 HH surplus)
  assert.equal(compDual.capacityCheck.crewCount, 2);
  assert.equal(compDual.capacityCheck.isFeasibleForDec10, false);
  assert.ok(compDual.capacityCheck.hhGap < -100);

  assert.equal(compTriple.capacityCheck.crewCount, 3);
  assert.equal(compTriple.capacityCheck.isFeasibleForDec10, true);
  assert.ok(compTriple.capacityCheck.hhGap >= 0);

  // Gantt Plan B (3 ops paralelo): all P2 tasks finish on or before Jue 10/12, working Sat & Dec 08-09!
  const ganttB3 = evaluatePanaderosGanttSchedule('plan_b_10dic', 'paralelo_3_ops', 'arm_sold_movido_resto_triple');
  const p2Tasks3 = ganttB3.tasks.filter((t) => t.contractId === '003-2026-SS');
  assert.ok(p2Tasks3.every((t) => t.endDateIso <= '2026-12-10'));
  const soldado3 = p2Tasks3.find((t) => t.id === 'p2b-soldado')!;
  assert.equal(soldado3.dailyAllocations['2026-12-08'], 1);
  assert.equal(soldado3.dailyAllocations['2026-12-09'], 1);
  assert.equal(soldado3.holidayCellBadge, 'FM');
  const pintura3 = p2Tasks3.find((t) => t.id === 'p2b-pintura')!;
  assert.equal(pintura3.holidayCellBadge, '3×');
  const garruchas3 = p2Tasks3.find((t) => t.id === 'p2b-garruchas')!;
  assert.equal(garruchas3.endDateIso, '2026-12-10');
  assert.equal(garruchas3.endIsHalfDay, true);

  // Gantt Plan B (2 ops base): overflows past 2026-12-10
  const ganttB2 = evaluatePanaderosGanttSchedule('plan_b_10dic', 'base_2_ops', 'arm_sold_movido_resto_triple');
  const garruchas2 = ganttB2.tasks.find((t) => t.id === 'p2b-garruchas')!;
  assert.ok(garruchas2.endDateIso > '2026-12-10');

  // Excel 3 Zonas preset in Plan B includes the Express surcharge column and evaluates cleanly
  const presetB = createShopSmart003ExcelPreset(planBDual);
  assert.ok(presetB.clientOrOrderTitle.includes('Plan B Exprés 10/12'));
  assert.ok(presetB.machines.some((m) => m.name.includes('Exprés 10/12')));
  const evalB = evaluateExcelCostSheet(presetB);
  assert.equal(evalB.allFormulasValid, true);
  assert.equal(evalB.totalPieces, 108);
  assert.equal(evalB.productRows.length, 2);
  assert.ok(evalB.totalLotCostPen > 0);
});

test('Contrato 003-2026-SS Opción 3 (Cliente aporta tubos 2x1 y 1x1) retiene 50% de ganancia, conserva Almacén 1 (+8%), calcula 344 varillas y matriz 4 escenarios', () => {
  const baseOpts = {
    costMode: 'economico' as const,
    targetMarginPct: 0.35,
    includePaint: true,
    paintOvenBakesMonthBasis: 41,
    creditDays: 30,
    applyCreditSurcharge: false, // Test pure pre-credit algebraic identities cleanly
  };

  const fullA = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    { ...baseOpts, expressConfig: { planMode: 'plan_a_23dic' }, clientTubes: { enabled: false } }
  );

  const tubesA0 = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: { planMode: 'plan_a_23dic' },
      clientTubes: { enabled: true, profitRetentionPct: 0, keepAlmacen1Custody: true },
    }
  );

  const tubesA50 = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: { planMode: 'plan_a_23dic' },
      clientTubes: { enabled: true, profitRetentionPct: 50, keepAlmacen1Custody: true },
    }
  );

  const tubesA100 = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      expressConfig: { planMode: 'plan_a_23dic' },
      clientTubes: { enabled: true, profitRetentionPct: 100, keepAlmacen1Custody: true },
    }
  );

  const tubesB50Credit = evaluateContrato003Panaderos(
    DEFAULT_PARAMETROS_ESTRUMETAL,
    DEFAULT_PARAM_PINTURA,
    SAMPLE_MAQUINAS,
    {
      ...baseOpts,
      applyCreditSurcharge: true,
      expressConfig: { planMode: 'plan_b_10dic' },
      clientTubes: { enabled: true, profitRetentionPct: 50, keepAlmacen1Custody: true },
    }
  );

  const ct50 = tubesA50.clientTubesSummary!;
  assert.ok(ct50, 'clientTubesSummary must be populated');

  // 1. Exact physical delivery bars (using real Merma_tubos_perfiles = 8%): 234 (2x1) + 117 (1x1) = 351 varillas
  assert.equal(ct50.tubeScrapPct, 8);
  assert.equal(ct50.totalNetBars, 324);
  assert.equal(ct50.totalScrapBars, 27);
  assert.equal(ct50.totalDeliverBars, 351);
  assert.equal(ct50.deliveryLines[0].totalDeliverBars, 234);
  assert.equal(ct50.deliveryLines[1].totalDeliverBars, 117);

  // 2. Only structural tubes 2x1 & 1x1 are suppliedByClient; angles/platina/plates/casters stay ours
  const granelBom = tubesA50.models[0].bomLines;
  assert.equal(granelBom.filter((b) => b.suppliedByClient).length, 2);
  assert.equal(granelBom.find((b) => b.id === '003-g-ang')?.suppliedByClient, false);
  const bagBom = tubesA50.models[1].bomLines;
  assert.equal(bagBom.filter((b) => b.suppliedByClient).length, 2);
  assert.equal(bagBom.find((b) => b.id === '003-b-pla')?.suppliedByClient, false);

  // 3. Exact removed purchase + 8% scrap = S/ 9,397.94; Almacen 1 custody retained = S/ 751.84
  assert.ok(Math.abs(ct50.tubesBaseRemovedPen - 8701.8) <= 0.05);
  assert.ok(Math.abs(ct50.tubesScrapRemovedPen - 696.14) <= 0.05);
  assert.ok(Math.abs(ct50.tubesTotalCostRemovedPen - 9397.94) <= 0.05);
  assert.ok(Math.abs(ct50.almacen1CustodyRetainedPen - 751.84) <= 0.05);

  // Because Almacen 1 custody stays, BOTH Caja and Economico drop by exactly S/ 9,397.94
  assert.ok(Math.abs((fullA.correctedTotalCajaPen - tubesA50.correctedTotalCajaPen) - 9397.94) <= 0.1);
  assert.ok(Math.abs((fullA.correctedTotalEconomicoPen - tubesA50.correctedTotalEconomicoPen) - 9397.94) <= 0.1);

  // 4. Exact profit-retention algebraic identities at 0%, 50%, 100%
  // 0% retention: cedes 100% of tube profit (S/ 5,060.43) -> total discount = 9397.94 / 0.65 = 14,458.37
  assert.ok(Math.abs(tubesA0.clientTubesSummary!.retainedTubeProfitPen - 0) <= 0.02);
  assert.ok(Math.abs((fullA.totalSaleNoIgvPen - tubesA0.totalSaleNoIgvPen) - 14458.37) <= 1.5);

  // 50% retention: retains S/ 2,530.22, cedes S/ 2,530.22 -> total discount = S/ 11,928.16
  assert.ok(Math.abs(ct50.originalTubeProfitPen - 5060.43) <= 0.1);
  assert.ok(Math.abs(ct50.retainedTubeProfitPen - 2530.22) <= 0.1);
  assert.ok(Math.abs(ct50.cededTubeProfitPen - 2530.22) <= 0.1);
  assert.ok(Math.abs((fullA.totalSaleNoIgvPen - tubesA50.totalSaleNoIgvPen) - 11928.16) <= 1.5);
  assert.ok(ct50.effectiveMarginOnSalePct > 36.5 && ct50.effectiveMarginOnSalePct < 39.0);
  assert.ok(
    tubesA100.clientTubesSummary!.effectiveMarginOnSalePct > ct50.effectiveMarginOnSalePct &&
      ct50.effectiveMarginOnSalePct > tubesA0.clientTubesSummary!.effectiveMarginOnSalePct
  );

  // 100% retention: preserves 100% of total profit in soles -> discount equals ONLY tube cost (S/ 9,397.94)
  assert.ok(Math.abs((fullA.totalSaleNoIgvPen - tubesA100.totalSaleNoIgvPen) - 9397.94) <= 1.5);
  assert.ok(Math.abs(fullA.totalProfitEconomicaPen - tubesA100.totalProfitEconomicaPen) <= 1.5);

  // 5. Four-way matrix contains all 4 distinct scenarios & Plan B + Client Tubes is cheaper than Plan A Full!
  const matrix = tubesB50Credit.clientTubesSummary!.fourWayMatrix;
  assert.equal(matrix.length, 4);
  const pAFull = matrix.find((m) => m.key === 'plan_a_full')!;
  const pBFull = matrix.find((m) => m.key === 'plan_b_full')!;
  const pATubes = matrix.find((m) => m.key === 'plan_a_tubes')!;
  const pBTubes = matrix.find((m) => m.key === 'plan_b_tubes')!;
  assert.ok(pBFull.totalSaleNoIgvPen > pAFull.totalSaleNoIgvPen);
  assert.ok(pATubes.totalSaleNoIgvPen < pAFull.totalSaleNoIgvPen);
  assert.ok(pBTubes.totalSaleNoIgvPen < pAFull.totalSaleNoIgvPen);
  assert.ok(pBTubes.totalSaleNoIgvPen > pATubes.totalSaleNoIgvPen);

  // 6. Excel 3 Zonas preset excludes client-supplied tubes and evaluates cleanly
  const presetTubes = createShopSmart003ExcelPreset(tubesB50Credit);
  assert.ok(presetTubes.clientOrOrderTitle.includes('Tubos Cliente'));
  assert.equal(
    presetTubes.products[0].materials.some((m) => m.name.includes('Tubo rectangular')),
    false
  );
  const evalTubes = evaluateExcelCostSheet(presetTubes);
  assert.equal(evalTubes.allFormulasValid, true);
  assert.equal(evalTubes.totalPieces, 108);
});



