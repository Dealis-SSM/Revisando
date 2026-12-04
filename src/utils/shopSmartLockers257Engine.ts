import {
  CelindiParamPintura,
  EstrumetalMaquina,
  EstrumetalParametros,
  recalculateEstrumetalMachinePossession,
} from './gristDataLoader';
import {
  EconomicCostMode,
  calculateUnifiedCelindiOvenEconomics,
  calculateUnifiedPlantRates,
} from './economicCostingEngine';
import { ExcelCostSheetConfig } from './excelProductionCosting';
import { REAL_GRIST_WORKERS } from '../data/gristRealData';

export type LockerElectrodeAmortMode = 'serie_confirmada' | 'lote_actual_100' | 'personalizado';
export type LockerTinasAmortMode =
  | 'vida_util_horneadas'
  | 'serie_confirmada'
  | 'lote_actual_100'
  | 'excluir';
export type LockerOvenBillingMode = 'proporcional_mitad' | 'horneada_completa_min';

export interface LockerBomItem {
  id: string;
  name: string;
  unit: string;
  qtyFor30: number;
  unitPricePen: number;
  family: 'plancha' | 'ferreteria' | 'pintura' | 'otro';
  note?: string;
}

export interface LockerBendingOp {
  id: string;
  partName: string;
  bendsPerUnit: number;
  runMinutesFor30: number; // Exact minutes estimated by Ruben for 30 units (scales with qty/30)
  setupMinutesFixed: number; // Fixed 10 min per process regardless of batch size
  note?: string;
}

export interface Lockers257Config {
  quoteCode: string;
  productName: string;
  clientName: string;
  clientRuc: string;
  qty: number; // 30 pilot (editable; can toggle to 200 confirmed series)
  baseBatchQty: number; // 30 reference batch for Ruben & BOM inputs
  confirmedFutureQty: number; // 200 units confirmed in 2 months -> total series 230
  shiftHoursPerDay: number; // 8.5 h/day net (L-V 08:00-17:30 - 1h lunch)

  // Editable BOM (quantities for base 30 units, scale with qty / 30)
  bomItems: LockerBomItem[];

  // Process 1: Guillotina (Cortadora Durma)
  guillotineDaysFor30: number; // 1 day
  guillotineWorkers: number; // 1 person

  // Process 2: Laser Juggernaut + Oxygen + Optional Helper
  laserDaysFor30: number; // 2 days
  laserOperatorRateDirectPen: number; // Jose (default S/ 12.80/h matching laser specialist)
  includeLaserHelper: boolean; // "quizas jose necesite un ayudante ahi"
  laserOxygenCylindersFor30: number; // 10 balones
  oxygenCylinderPricePen: number; // Editable price per O2 cylinder (default S/ 60.00 sin IGV)

  // Process 3: Prensa Excentrica con Matriz
  pressTarjeteroHoursFor30: number; // 1.0 h
  pressBisagrasHoursFor30: number; // 2.0 h

  // Process 4: Doblez - Solo Ruben - Plegadora JFY (10 operations + 10 min setup each)
  bendingOps: LockerBendingOp[];

  // Process 5: Soldadura Punto - Armado y Ensamble
  spotWeldDaysFor30: number; // 2 days
  spotWeldWorkers: number; // 3 persons
  spotWeldMachineDutyPct: number; // 70% machine active duty during assembly

  // Process 6: Pulido
  polishWorkers: number; // 2 persons
  polishHoursFor30: number; // 2.0 h
  flapDiscsFor30: number; // 4 discos flap
  flapDiscUnitPricePen: number; // S/ 5.20 each

  // Process 7: Pintura Electrostatica al Horno Celindi
  paintOvenCapacityUnits: number; // 60 lockers per full bake
  ovenBillingMode: LockerOvenBillingMode; // 'proporcional_mitad' (0.5 bake) vs 'horneada_completa_min' (1.0)
  paintLaborHoursFor30: number; // 4.5 h cleaning/hanging/spraying/unloading for 30 lockers

  // Special Series Investments (Habilitaciones)
  electrodeCount: number; // 3 electrodos punta
  electrodeUnitPricePen: number; // S/ 450.00 each
  electrodeAmortMode: LockerElectrodeAmortMode;
  electrodeCustomPct: number; // % when mode === 'personalizado'

  tinasReactivationUsd: number; // USD 1,664 (3 tinas PT-0201 y PT-0301)
  exchangeRateUsdPen: number; // TC USD/PEN
  tinasAmortMode: LockerTinasAmortMode;
  tinasLifeBakes: number; // Useful life of fresh bath in full oven bakes (default 100 bakes)

  // Supervision MOI (optional)
  includeSupervisionMoi: boolean;
  supervisionWorkDays: number;
  supervisionDedicationPct: number;
}

export interface Lockers257GlobalOptions {
  costMode: EconomicCostMode;
  targetMarginPct: number; // e.g. 0.35
  includePaint: boolean;
  paintOvenBakesMonthBasis: number; // e.g. 41 or 23
  creditDays: number; // 0, 15, 30, 45
  applyCreditSurcharge: boolean;
}

export interface LockerBomEvaluatedLine extends LockerBomItem {
  scaledQty: number;
  baseCostPen: number;
  almacen1Pen: number;
  econCostPen: number;
}

export interface LockerBendingEvaluatedOp extends LockerBendingOp {
  scaledRunMinutes: number;
  scaledRunHours: number;
  setupHours: number;
  totalHours: number;
  totalBends: number;
  cajaCostPen: number;
  econCostPen: number;
}

export interface LockerProcessEvaluatedRow {
  stepNumber: string;
  key:
    | 'guillotina'
    | 'laser'
    | 'prensa_excentrica'
    | 'doblez_jfy'
    | 'soldadura_punto'
    | 'pulido'
    | 'pintura_celindi'
    | 'supervision_moi'
    | 'habilitaciones_amortizadas';
  label: string;
  responsible: string;
  hhTotal: number;
  machineHours: number;
  laborCajaPen: number;
  machineOpCajaPen: number;
  machinePosesionPen: number;
  consumablesPen: number;
  plantRentPen: number;
  cajaTotalPen: number;
  econTotalPen: number;
  detailNote: string;
}

export interface Lockers257EvaluationResult {
  qty: number;
  scaleFactor: number;
  totalConfirmedSeriesQty: number;
  bomLines: LockerBomEvaluatedLine[];
  bomDirectTotalPen: number;
  bomAlmacen1Pen: number;
  bomEconTotalPen: number;

  bendingOps: LockerBendingEvaluatedOp[];
  bendingRunHoursTotal: number;
  bendingSetupHoursTotal: number;
  bendingTotalHours: number;
  bendingTotalBends: number;

  processRows: LockerProcessEvaluatedRow[];

  // Paint & Oven details
  paintBakesProportional: number;
  paintBakesEffective: number;
  ovenCajaPerBakePen: number;
  ovenRentPerBakePen: number;

  // Laser helper sensitivity
  laserHelperDeltaCajaPen: number;
  laserHelperDeltaEconPen: number;
  laserHelperDeltaPerUnitEconPen: number;

  // Special investments (amortized vs upfront cash)
  electrodesUpfrontPen: number;
  electrodesAllocatedPen: number;
  electrodesAllocationLabel: string;
  tinasUpfrontPen: number;
  tinasAllocatedPen: number;
  tinasAllocationLabel: string;

  // Totals
  totalDirectHh: number;
  totalMachineHours: number;
  totalConsumablesPen: number;
  totalCostCajaPen: number;
  totalCostEconPen: number;
  unitCostCajaPen: number;
  unitCostEconPen: number;
  activeUnitCostPen: number;

  // Commercial pricing
  creditSurchargePct: number;
  unitPriceBeforeCreditPen: number;
  unitPriceFinalPen: number;
  lotSaleNoIgvPen: number;
  igvPen: number;
  lotSaleWithIgvPen: number;
  profitCajaPen: number;
  profitEconPen: number;
  marginCajaPct: number;
  marginEconPct: number;

  // Upfront Cash Flow / Liquidity Audit
  upfrontDirectCashOutlayPen: number; // BOM + O2 + Flap + 100% Electrodos + 100% Tinas
  upfrontCashWithProductionPen: number; // Upfront direct + operating labor/energy Caja
  recommendedAdvancePct: number; // % of total with IGV needed to cover upfront direct outlay
  recommendedAdvancePen: number;
  cashGapWithoutAdvancePen: number; // Lot sale no IGV - upfront cash with production

  // Quick series comparison (30 u vs 200 u)
  series200Preview?: {
    qty: number;
    unitCostCajaPen: number;
    unitCostEconPen: number;
    unitPriceFinalPen: number;
    bendingTotalHours: number;
    paintBakesEffective: number;
    savingsPerUnitEconPen: number;
  };
}

function r2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function r4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function getLockersRealWorkerRates() {
  const findRate = (needle: string, fallback: number): number => {
    const found = REAL_GRIST_WORKERS.find((w) =>
      w.nombre.toLowerCase().includes(needle.toLowerCase())
    );
    return found && found.costoHoraActualPen > 0 ? found.costoHoraActualPen : fallback;
  };
  const alexander = findRate('mejía capiso', 12.8);
  const ruben = findRate('torres aparco rub', 12.01);
  const eslander = findRate('peña borbor', 15.45);
  const edi = findRate('litano castillo', 17.65);
  const geiser = findRate('geiser', 11.32);
  const ismael = findRate('ismael', 7.15);
  const gilberto = findRate('gilberto', 7.15);
  const ayudante = (ismael + gilberto) / 2;
  // 3-person spot-welding & assembly crew: 1 maestro armador + 1 operario + 1 ayudante
  const assemblyCrewAvg = (eslander + geiser + ayudante) / 3;

  return {
    guillotineDirect: alexander,
    laserDefaultDirect: alexander,
    pressDirect: geiser,
    rubenDirect: ruben,
    assemblyCrewAvgDirect: r2(assemblyCrewAvg),
    polishDirect: ayudante,
    painterDirect: edi,
    helperDirect: ayudante,
    supervisorDirect: alexander,
  };
}

export const DEFAULT_LOCKERS_257_BOM: LockerBomItem[] = [
  {
    id: 'bom-laf-1mm',
    name: 'Plancha LAF 1.0 mm',
    unit: 'pln',
    qtyFor30: 33,
    unitPricePen: 72.3,
    family: 'plancha',
    note: 'Cuerpo, puertas, divisiones y bases (1.10 pln/locker)',
  },
  {
    id: 'bom-laf-06mm',
    name: 'Plancha LAF 0.6 mm (1/4 plancha)',
    unit: '1/4 pln',
    qtyFor30: 1,
    unitPricePen: 17.81,
    family: 'plancha',
    note: '1/4 de plancha a S/ 17.81 (equiv. 0.25 × S/ 71.24)',
  },
  {
    id: 'bom-bisagras',
    name: 'Bisagras 1" 1/2',
    unit: 'und',
    qtyFor30: 30,
    unitPricePen: 3.9,
    family: 'ferreteria',
    note: '1 unidad por locker',
  },
  {
    id: 'bom-pintura-ral7035',
    name: 'Pintura Polvo RAL 7035 Gofrado',
    unit: 'caja',
    qtyFor30: 2,
    unitPricePen: 370.0,
    family: 'pintura',
    note: '2 cajas completas presupuestadas para 30 lockers',
  },
];

export const DEFAULT_LOCKERS_257_BENDING_OPS: LockerBendingOp[] = [
  { id: 'bend-puerta', partName: 'Puerta', bendsPerUnit: 4, runMinutesFor30: 90, setupMinutesFixed: 10, note: '1.5 h (Rubén)' },
  { id: 'bend-omega', partName: 'Omega', bendsPerUnit: 2, runMinutesFor30: 30, setupMinutesFixed: 10, note: '0.5 h · 2 dob.' },
  { id: 'bend-cerrojo', partName: 'Cerrojo', bendsPerUnit: 2, runMinutesFor30: 60, setupMinutesFixed: 10, note: '1.0 h (Rubén)' },
  { id: 'bend-lat-der', partName: 'Lateral Derecho', bendsPerUnit: 6, runMinutesFor30: 150, setupMinutesFixed: 10, note: '2.5 h · 6 dob.' },
  { id: 'bend-lat-izq', partName: 'Lateral Izquierdo', bendsPerUnit: 5, runMinutesFor30: 120, setupMinutesFixed: 10, note: '2.0 h · 5 dob.' },
  { id: 'bend-superior', partName: 'Superior', bendsPerUnit: 9, runMinutesFor30: 210, setupMinutesFixed: 10, note: '3.5 h · 9 dob.' },
  { id: 'bend-division', partName: 'División', bendsPerUnit: 5, runMinutesFor30: 120, setupMinutesFixed: 10, note: '2.0 h · 5 dob.' },
  { id: 'bend-espaldar', partName: 'Espaldar', bendsPerUnit: 2, runMinutesFor30: 40, setupMinutesFixed: 10, note: '40 min · 2 dob.' },
  { id: 'bend-base', partName: 'Base', bendsPerUnit: 5, runMinutesFor30: 120, setupMinutesFixed: 10, note: '2.0 h · 5 dob.' },
  { id: 'bend-contracerrojo', partName: 'ContraCerrojo', bendsPerUnit: 3, runMinutesFor30: 30, setupMinutesFixed: 10, note: '0.5 h · 3 dob. (se dobla de 2 en 2)' },
];

export function createDefaultLockers257Config(
  parametros?: EstrumetalParametros
): Lockers257Config {
  const workers = getLockersRealWorkerRates();
  return {
    quoteCode: 'COT-257-2026',
    productName: 'Locker Metálico Escolar (LAF 1.0 mm · RAL 7035 Gofrado)',
    clientName: 'SHOP SMART RETAIL SUPPLY S.A.C.',
    clientRuc: '20602582516',
    qty: 30,
    baseBatchQty: 30,
    confirmedFutureQty: 200,
    shiftHoursPerDay: 8.5,

    bomItems: DEFAULT_LOCKERS_257_BOM.map((item) => ({ ...item })),

    guillotineDaysFor30: 1,
    guillotineWorkers: 1,

    laserDaysFor30: 2,
    laserOperatorRateDirectPen: workers.laserDefaultDirect,
    includeLaserHelper: false,
    laserOxygenCylindersFor30: 10,
    oxygenCylinderPricePen: 60.0,

    pressTarjeteroHoursFor30: 1.0,
    pressBisagrasHoursFor30: 2.0,

    bendingOps: DEFAULT_LOCKERS_257_BENDING_OPS.map((op) => ({ ...op })),

    spotWeldDaysFor30: 2,
    spotWeldWorkers: 3,
    spotWeldMachineDutyPct: 70,

    polishWorkers: 2,
    polishHoursFor30: 2.0,
    flapDiscsFor30: 4,
    flapDiscUnitPricePen: 5.2,

    paintOvenCapacityUnits: 60,
    ovenBillingMode: 'proporcional_mitad',
    paintLaborHoursFor30: 4.5,

    electrodeCount: 3,
    electrodeUnitPricePen: 450,
    electrodeAmortMode: 'serie_confirmada',
    electrodeCustomPct: 15,

    tinasReactivationUsd: 1664,
    exchangeRateUsdPen: parametros?.Tipo_cambio_inmueble ?? 3.67,
    tinasAmortMode: 'vida_util_horneadas',
    tinasLifeBakes: 100,

    includeSupervisionMoi: true,
    supervisionWorkDays: 4.0,
    supervisionDedicationPct: 25,
  };
}

function resolveMachineRates(
  maquinas: EstrumetalMaquina[],
  machineId: number,
  fallback: { Maquina: string; Rotacion: string; Precio: number; Vida_anios: number },
  horasMes: number,
  tarifaKwh: number
): { name: string; opHora: number; posHora: number } {
  const existing = maquinas.find((m) => m.id === machineId);
  if (existing && (existing.Costo_operacion_hora > 0 || existing.Costo_posesion_hora > 0)) {
    return {
      name: existing.Maquina,
      opHora: existing.Costo_operacion_hora,
      posHora: existing.Costo_posesion_hora,
    };
  }
  const computed = recalculateEstrumetalMachinePossession(
    {
      id: machineId,
      Maquina: fallback.Maquina,
      Rotacion: fallback.Rotacion,
      Precio: fallback.Precio,
      Vida_anios: fallback.Vida_anios,
      Pct_uso: 0.45,
      Pct_tiempo: 0.45,
      Tarifa_uso_hora: 0,
      Desgaste_tiempo_mes: 0,
    },
    horasMes,
    tarifaKwh
  );
  return {
    name: computed.Maquina,
    opHora: computed.Costo_operacion_hora,
    posHora: computed.Costo_posesion_hora,
  };
}

function evaluateCore(
  config: Lockers257Config,
  parametros: EstrumetalParametros,
  paramPintura: CelindiParamPintura,
  maquinas: EstrumetalMaquina[],
  globalOpts: Lockers257GlobalOptions
): Omit<Lockers257EvaluationResult, 'series200Preview'> {
  const qty = Math.max(1, Math.round(config.qty || 30));
  const baseBatchQty = Math.max(1, config.baseBatchQty || 30);
  const scaleFactor = qty / baseBatchQty;
  const totalConfirmedSeriesQty = Math.max(
    qty,
    baseBatchQty + Math.max(0, Math.round(config.confirmedFutureQty || 0))
  );
  const shiftH = Math.max(4, config.shiftHoursPerDay || 8.5);
  const horasMes = Math.max(100, parametros.Horas_maquina_mes || 208);
  const tarifaKwh = Math.max(0.2, parametros.Tarifa_energia_kwh || 0.65);

  const unifiedRates = calculateUnifiedPlantRates(parametros, maquinas);
  const ovenEcon = calculateUnifiedCelindiOvenEconomics(
    paramPintura,
    parametros,
    maquinas,
    Math.max(10, globalOpts.paintOvenBakesMonthBasis || 23)
  );

  // Clean overhead per HH (NO payroll, NO machine electricity) + VES plant rent per HH
  const hhFact = Math.max(1, unifiedRates.hhFacturablesMes);
  const nonLaborCajaPool =
    unifiedRates.fijosLimpiosMes + (parametros.CIF_mes || 0) + (parametros.Oficina_mes || 0);
  const overheadCajaHh = nonLaborCajaPool / hhFact;
  const plantRentHh = unifiedRates.sobrecostoAlquilerHh;
  const almacen1Pct = unifiedRates.facility.recargoAlmacen1Pct;

  const workers = getLockersRealWorkerRates();

  // Machines from real plant inventory (with exact fallbacks)
  const machGuillotina = resolveMachineRates(
    maquinas,
    8,
    { Maquina: 'Cortadora Durma (Guillotina)', Rotacion: 'media', Precio: 195000, Vida_anios: 14 },
    horasMes,
    tarifaKwh
  );
  const machLaser = resolveMachineRates(
    maquinas,
    1,
    { Maquina: 'Láser Juggernaut', Rotacion: 'alta', Precio: 490000, Vida_anios: 10 },
    horasMes,
    tarifaKwh
  );
  const machPrensa = resolveMachineRates(
    maquinas,
    12,
    { Maquina: 'Prensa Excéntrica #1', Rotacion: 'media', Precio: 50000, Vida_anios: 14 },
    horasMes,
    tarifaKwh
  );
  const machJfy = resolveMachineRates(
    maquinas,
    6,
    { Maquina: 'Plegadora JFY', Rotacion: 'media', Precio: 570000, Vida_anios: 14 },
    horasMes,
    tarifaKwh
  );
  const machSpotWeld = resolveMachineRates(
    maquinas,
    2,
    { Maquina: 'Soldadora de Punto', Rotacion: 'alta', Precio: 38000, Vida_anios: 12 },
    horasMes,
    tarifaKwh
  );

  // 1. BOM Direct Materials
  const bomLines: LockerBomEvaluatedLine[] = config.bomItems.map((item) => {
    const scaledQty = item.qtyFor30 * scaleFactor;
    const baseCostPen = scaledQty * Math.max(0, item.unitPricePen);
    // Almacen 1 surcharge applies on physical raw materials (skip paint if paint disabled)
    const activeCost =
      !globalOpts.includePaint && item.family === 'pintura' ? 0 : baseCostPen;
    const almacen1Pen = activeCost * almacen1Pct;
    return {
      ...item,
      scaledQty: r2(scaledQty),
      baseCostPen: r2(activeCost),
      almacen1Pen: r2(almacen1Pen),
      econCostPen: r2(activeCost + almacen1Pen),
    };
  });

  const bomDirectTotalPen = r2(bomLines.reduce((a, b) => a + b.baseCostPen, 0));
  const bomAlmacen1Pen = r2(bomLines.reduce((a, b) => a + b.almacen1Pen, 0));
  const bomEconTotalPen = r2(bomDirectTotalPen + bomAlmacen1Pen);

  // 2. Special Investments (Electrodos Punta + Tinas Químicas PT-0201 / PT-0301)
  const electrodesUpfrontPen = r2(
    Math.max(0, config.electrodeCount) * Math.max(0, config.electrodeUnitPricePen)
  );
  let electrodesAllocatedPen = 0;
  let electrodesAllocationLabel = '';
  if (config.electrodeAmortMode === 'lote_actual_100') {
    electrodesAllocatedPen = electrodesUpfrontPen;
    electrodesAllocationLabel = `100% cargado a este lote (${qty} u)`;
  } else if (config.electrodeAmortMode === 'personalizado') {
    const pct = Math.max(0, Math.min(100, config.electrodeCustomPct || 0)) / 100;
    electrodesAllocatedPen = electrodesUpfrontPen * pct;
    electrodesAllocationLabel = `${(pct * 100).toFixed(1)}% personalizado sobre S/ ${electrodesUpfrontPen.toFixed(0)}`;
  } else {
    const ratio = Math.min(1, qty / totalConfirmedSeriesQty);
    electrodesAllocatedPen = electrodesUpfrontPen * ratio;
    electrodesAllocationLabel = `Prorrateo ${qty}/${totalConfirmedSeriesQty} u (${(ratio * 100).toFixed(1)}% serie confirmada)`;
  }
  electrodesAllocatedPen = r2(electrodesAllocatedPen);

  const ovenCap = Math.max(1, config.paintOvenCapacityUnits || 60);
  const paintBakesProportional = globalOpts.includePaint ? qty / ovenCap : 0;
  const paintBakesEffective = globalOpts.includePaint
    ? config.ovenBillingMode === 'horneada_completa_min'
      ? Math.max(1, Math.ceil(paintBakesProportional))
      : paintBakesProportional
    : 0;

  const tinasUpfrontPen = r2(
    Math.max(0, config.tinasReactivationUsd) * Math.max(1, config.exchangeRateUsdPen || 3.67)
  );
  let tinasAllocatedPen = 0;
  let tinasAllocationLabel = '';
  if (!globalOpts.includePaint || config.tinasAmortMode === 'excluir') {
    tinasAllocatedPen = 0;
    tinasAllocationLabel = 'Excluido del precio unitario (CapEx planta Celindi)';
  } else if (config.tinasAmortMode === 'lote_actual_100') {
    tinasAllocatedPen = tinasUpfrontPen;
    tinasAllocationLabel = `100% cargado al piloto (${qty} u)`;
  } else if (config.tinasAmortMode === 'serie_confirmada') {
    const ratio = Math.min(1, qty / totalConfirmedSeriesQty);
    tinasAllocatedPen = tinasUpfrontPen * ratio;
    tinasAllocationLabel = `Prorrateo ${qty}/${totalConfirmedSeriesQty} u (${(ratio * 100).toFixed(1)}% serie confirmada)`;
  } else {
    const lifeBakes = Math.max(1, config.tinasLifeBakes || 100);
    const ratio = Math.min(1, paintBakesEffective / lifeBakes);
    tinasAllocatedPen = tinasUpfrontPen * ratio;
    tinasAllocationLabel = `Vida útil baño (${paintBakesEffective.toFixed(2)}/${lifeBakes} horneadas · ${(ratio * 100).toFixed(2)}%)`;
  }
  tinasAllocatedPen = r2(tinasAllocatedPen);

  // 3. Process Route Evaluation (7 Production Steps + MOI Supervision + Habilitaciones)
  const processRows: LockerProcessEvaluatedRow[] = [];

  // P1: Guillotina (1 día × 1 persona)
  const guillotineMachineH = Math.max(0, config.guillotineDaysFor30) * shiftH * scaleFactor;
  const guillotineHh = guillotineMachineH * Math.max(1, config.guillotineWorkers || 1);
  const guillotineLaborCaja = guillotineHh * (workers.guillotineDirect + overheadCajaHh);
  const guillotineMachineOp = guillotineMachineH * machGuillotina.opHora;
  const guillotineMachinePos = guillotineMachineH * machGuillotina.posHora;
  const guillotineRent = guillotineHh * plantRentHh;
  processRows.push({
    stepNumber: '01',
    key: 'guillotina',
    label: 'Corte Guillotina (Cortadora Durma)',
    responsible: `${config.guillotineWorkers} operario · ${machGuillotina.name}`,
    hhTotal: r2(guillotineHh),
    machineHours: r2(guillotineMachineH),
    laborCajaPen: r2(guillotineLaborCaja),
    machineOpCajaPen: r2(guillotineMachineOp),
    machinePosesionPen: r2(guillotineMachinePos),
    consumablesPen: 0,
    plantRentPen: r2(guillotineRent),
    cajaTotalPen: r2(guillotineLaborCaja + guillotineMachineOp),
    econTotalPen: r2(guillotineLaborCaja + guillotineMachineOp + guillotineMachinePos + guillotineRent),
    detailNote: `${(config.guillotineDaysFor30 * scaleFactor).toFixed(2)} día(s) × ${shiftH}h × ${config.guillotineWorkers} pers.`,
  });

  // P2: Corte Láser (2 días · José + opcional ayudante + 10 balones O₂)
  const laserMachineH = Math.max(0, config.laserDaysFor30) * shiftH * scaleFactor;
  const laserJoseHh = laserMachineH;
  const laserHelperHh = config.includeLaserHelper ? laserMachineH : 0;
  const laserTotalHh = laserJoseHh + laserHelperHh;
  const laserOpDirect = Math.max(1, config.laserOperatorRateDirectPen || workers.laserDefaultDirect);
  const laserLaborCaja =
    laserJoseHh * (laserOpDirect + overheadCajaHh) +
    laserHelperHh * (workers.helperDirect + overheadCajaHh);
  const laserMachineOp = laserMachineH * machLaser.opHora;
  const laserMachinePos = laserMachineH * machLaser.posHora;
  const laserO2Cylinders = Math.max(0, config.laserOxygenCylindersFor30) * scaleFactor;
  const laserO2Cost = laserO2Cylinders * Math.max(0, config.oxygenCylinderPricePen);
  const laserRent = laserTotalHh * plantRentHh;

  // Sensitivity if helper is toggled
  const laserHelperDeltaCajaPen = r2(laserMachineH * (workers.helperDirect + overheadCajaHh));
  const laserHelperDeltaEconPen = r2(
    laserMachineH * (workers.helperDirect + overheadCajaHh + plantRentHh)
  );

  processRows.push({
    stepNumber: '02',
    key: 'laser',
    label: 'Corte Láser (Juggernaut + Oxígeno)',
    responsible: config.includeLaserHelper
      ? 'José + 1 Ayudante · Láser Juggernaut'
      : 'José (sin ayudante) · Láser Juggernaut',
    hhTotal: r2(laserTotalHh),
    machineHours: r2(laserMachineH),
    laborCajaPen: r2(laserLaborCaja),
    machineOpCajaPen: r2(laserMachineOp),
    machinePosesionPen: r2(laserMachinePos),
    consumablesPen: r2(laserO2Cost),
    plantRentPen: r2(laserRent),
    cajaTotalPen: r2(laserLaborCaja + laserMachineOp + laserO2Cost),
    econTotalPen: r2(
      laserLaborCaja + laserMachineOp + laserMachinePos + laserO2Cost + laserRent
    ),
    detailNote: `${(config.laserDaysFor30 * scaleFactor).toFixed(2)} día(s) (${laserMachineH.toFixed(1)} h) + ${laserO2Cylinders.toFixed(1)} balones O₂ × S/ ${config.oxygenCylinderPricePen.toFixed(2)}`,
  });

  // P3: Prensa Excéntrica con Matriz (Tarjetero 1 h + Bisagras 2 h = 3 h)
  const pressTarjeteroH = Math.max(0, config.pressTarjeteroHoursFor30) * scaleFactor;
  const pressBisagrasH = Math.max(0, config.pressBisagrasHoursFor30) * scaleFactor;
  const pressTotalH = pressTarjeteroH + pressBisagrasH;
  const pressLaborCaja = pressTotalH * (workers.pressDirect + overheadCajaHh);
  const pressMachineOp = pressTotalH * machPrensa.opHora;
  const pressMachinePos = pressTotalH * machPrensa.posHora;
  const pressRent = pressTotalH * plantRentHh;
  processRows.push({
    stepNumber: '03',
    key: 'prensa_excentrica',
    label: 'Prensa Excéntrica con Matriz (Tarjetero + Bisagras)',
    responsible: `1 operario · ${machPrensa.name}`,
    hhTotal: r2(pressTotalH),
    machineHours: r2(pressTotalH),
    laborCajaPen: r2(pressLaborCaja),
    machineOpCajaPen: r2(pressMachineOp),
    machinePosesionPen: r2(pressMachinePos),
    consumablesPen: 0,
    plantRentPen: r2(pressRent),
    cajaTotalPen: r2(pressLaborCaja + pressMachineOp),
    econTotalPen: r2(pressLaborCaja + pressMachineOp + pressMachinePos + pressRent),
    detailNote: `Tarjetero ${pressTarjeteroH.toFixed(2)} h + Bisagras plancha ${pressBisagrasH.toFixed(2)} h`,
  });

  // P4: Doblez — Solo Rubén — Plegadora JFY (10 piezas + 10 min setup fijo cada una)
  const rubenCajaHr = workers.rubenDirect + overheadCajaHh;
  const rubenEconHr = rubenCajaHr + plantRentHh;
  const bendingOps: LockerBendingEvaluatedOp[] = config.bendingOps.map((op) => {
    const scaledRunMinutes = Math.max(0, op.runMinutesFor30) * scaleFactor;
    const scaledRunHours = scaledRunMinutes / 60;
    const setupHours = Math.max(0, op.setupMinutesFixed) / 60; // FIXED regardless of batch qty!
    const totalHours = scaledRunHours + setupHours;
    const totalBends = Math.round(Math.max(0, op.bendsPerUnit) * qty);
    const cajaCostPen = totalHours * (rubenCajaHr + machJfy.opHora);
    const econCostPen = totalHours * (rubenEconHr + machJfy.opHora + machJfy.posHora);
    return {
      ...op,
      scaledRunMinutes: r2(scaledRunMinutes),
      scaledRunHours: r4(scaledRunHours),
      setupHours: r4(setupHours),
      totalHours: r4(totalHours),
      totalBends,
      cajaCostPen: r2(cajaCostPen),
      econCostPen: r2(econCostPen),
    };
  });

  const bendingRunHoursTotal = bendingOps.reduce((a, o) => a + o.scaledRunHours, 0);
  const bendingSetupHoursTotal = bendingOps.reduce((a, o) => a + o.setupHours, 0);
  const bendingTotalHours = bendingRunHoursTotal + bendingSetupHoursTotal;
  const bendingTotalBends = bendingOps.reduce((a, o) => a + o.totalBends, 0);

  const bendLaborCaja = bendingTotalHours * rubenCajaHr;
  const bendMachineOp = bendingTotalHours * machJfy.opHora;
  const bendMachinePos = bendingTotalHours * machJfy.posHora;
  const bendRent = bendingTotalHours * plantRentHh;

  processRows.push({
    stepNumber: '04',
    key: 'doblez_jfy',
    label: `Doblez en Plegadora JFY (${bendingOps.length} piezas + setup fijo)`,
    responsible: `Rubén Torres · ${machJfy.name}`,
    hhTotal: r2(bendingTotalHours),
    machineHours: r2(bendingTotalHours),
    laborCajaPen: r2(bendLaborCaja),
    machineOpCajaPen: r2(bendMachineOp),
    machinePosesionPen: r2(bendMachinePos),
    consumablesPen: 0,
    plantRentPen: r2(bendRent),
    cajaTotalPen: r2(bendLaborCaja + bendMachineOp),
    econTotalPen: r2(bendLaborCaja + bendMachineOp + bendMachinePos + bendRent),
    detailNote: `Doblado ${bendingRunHoursTotal.toFixed(2)} h + Setup fijo ${bendingSetupHoursTotal.toFixed(2)} h (${bendingOps.length}×10 min) = ${bendingTotalHours.toFixed(2)} h`,
  });

  // P5: Soldadura Punto · Armado y Ensamble (2 días × 3 personas)
  const spotDaysScaled = Math.max(0, config.spotWeldDaysFor30) * scaleFactor;
  const spotWorkers = Math.max(1, Math.round(config.spotWeldWorkers || 3));
  const spotHh = spotDaysScaled * shiftH * spotWorkers;
  const spotDuty = Math.max(0.1, Math.min(1, (config.spotWeldMachineDutyPct ?? 70) / 100));
  const spotMachineH = spotDaysScaled * shiftH * spotDuty;
  const spotLaborCaja = spotHh * (workers.assemblyCrewAvgDirect + overheadCajaHh);
  const spotMachineOp = spotMachineH * machSpotWeld.opHora;
  const spotMachinePos = spotMachineH * machSpotWeld.posHora;
  const spotRent = spotHh * plantRentHh;

  processRows.push({
    stepNumber: '05',
    key: 'soldadura_punto',
    label: 'Soldadura Punto, Armado y Ensamble',
    responsible: `Cuadrilla ${spotWorkers} personas · ${machSpotWeld.name}`,
    hhTotal: r2(spotHh),
    machineHours: r2(spotMachineH),
    laborCajaPen: r2(spotLaborCaja),
    machineOpCajaPen: r2(spotMachineOp),
    machinePosesionPen: r2(spotMachinePos),
    consumablesPen: 0,
    plantRentPen: r2(spotRent),
    cajaTotalPen: r2(spotLaborCaja + spotMachineOp),
    econTotalPen: r2(spotLaborCaja + spotMachineOp + spotMachinePos + spotRent),
    detailNote: `${spotDaysScaled.toFixed(2)} día(s) × ${shiftH}h × ${spotWorkers} pers. (${spotHh.toFixed(1)} HH) · Máq. ${spotMachineH.toFixed(1)} h`,
  });

  // P6: Pulido (2 personas × 2 horas + 4 discos flap a S/ 5.20)
  const polishWorkers = Math.max(1, Math.round(config.polishWorkers || 2));
  const polishClockH = Math.max(0, config.polishHoursFor30) * scaleFactor;
  const polishHh = polishClockH * polishWorkers;
  const polishFlapQty = Math.max(0, config.flapDiscsFor30) * scaleFactor;
  const polishFlapCost = polishFlapQty * Math.max(0, config.flapDiscUnitPricePen);
  const polishLaborCaja = polishHh * (workers.polishDirect + overheadCajaHh);
  const polishRent = polishHh * plantRentHh;

  processRows.push({
    stepNumber: '06',
    key: 'pulido',
    label: 'Pulido de Acabado (Discos Flap)',
    responsible: `${polishWorkers} personas · Amoladora + Flap`,
    hhTotal: r2(polishHh),
    machineHours: 0,
    laborCajaPen: r2(polishLaborCaja),
    machineOpCajaPen: 0,
    machinePosesionPen: 0,
    consumablesPen: r2(polishFlapCost),
    plantRentPen: r2(polishRent),
    cajaTotalPen: r2(polishLaborCaja + polishFlapCost),
    econTotalPen: r2(polishLaborCaja + polishFlapCost + polishRent),
    detailNote: `${polishWorkers} pers. × ${polishClockH.toFixed(2)} h (${polishHh.toFixed(1)} HH) + ${polishFlapQty.toFixed(1)} discos flap × S/ ${config.flapDiscUnitPricePen.toFixed(2)}`,
  });

  // P7: Pintura Electrostática al Horno Celindi (60 lockers/horneada -> 0.5 horneada para 30 u)
  const paintLaborHh = globalOpts.includePaint
    ? Math.max(0, config.paintLaborHoursFor30) * scaleFactor
    : 0;
  const paintLaborCaja = paintLaborHh * workers.painterDirect; // Direct painter MO (oven rent/fixed already in ovenEcon)
  const paintOvenCaja = paintBakesEffective * ovenEcon.costoCajaPorHorneada;
  const paintOvenRent = paintBakesEffective * ovenEcon.alquilerPorHorneada;
  const paintOvenHours = paintBakesEffective * (paramPintura.Ciclo_horas || 2.5);

  processRows.push({
    stepNumber: '07',
    key: 'pintura_celindi',
    label: `Pintura Electrostática Celindi (${ovenCap} u/horneada)`,
    responsible: 'Área Pintura Celindi (Polvo RAL 7035 en BOM)',
    hhTotal: r2(paintLaborHh),
    machineHours: r2(paintOvenHours),
    laborCajaPen: r2(paintLaborCaja),
    machineOpCajaPen: r2(paintOvenCaja),
    machinePosesionPen: 0, // Included inside ovenEcon.costoCajaPorHorneada/posesion
    consumablesPen: 0, // 2 cajas RAL 7035 already in BOM
    plantRentPen: r2(paintOvenRent),
    cajaTotalPen: r2(paintLaborCaja + paintOvenCaja),
    econTotalPen: r2(paintLaborCaja + paintOvenCaja + paintOvenRent),
    detailNote: globalOpts.includePaint
      ? `${paintBakesEffective.toFixed(2)} horneada(s) (${config.ovenBillingMode === 'proporcional_mitad' ? 'prorrateo mitad de horno' : 'mín. 1 horneada completa'}) · S/ ${ovenEcon.costoCajaPorHorneada.toFixed(2)} caja + S/ ${ovenEcon.alquilerPorHorneada.toFixed(2)} alquiler/horn.`
      : 'OFF — Pintura desactivada en barra superior',
  });

  // P8 (Opcional): Supervisión MOI de Planta
  const supHh = config.includeSupervisionMoi
    ? Math.max(0, config.supervisionWorkDays) *
      shiftH *
      (Math.max(0, Math.min(100, config.supervisionDedicationPct)) / 100) *
      Math.min(2.5, Math.max(1, Math.sqrt(scaleFactor)))
    : 0;
  const supCostPen = supHh * workers.supervisorDirect; // CHA directa sin duplicar CIF
  processRows.push({
    stepNumber: '08',
    key: 'supervision_moi',
    label: 'Supervisión y Control de Calidad MOI',
    responsible: 'Jefatura de Planta (CHA directa sin duplicar CIF)',
    hhTotal: r2(supHh),
    machineHours: 0,
    laborCajaPen: r2(supCostPen),
    machineOpCajaPen: 0,
    machinePosesionPen: 0,
    consumablesPen: 0,
    plantRentPen: 0,
    cajaTotalPen: r2(supCostPen),
    econTotalPen: r2(supCostPen),
    detailNote: config.includeSupervisionMoi
      ? `${config.supervisionWorkDays} d × ${config.supervisionDedicationPct}% dedicación × S/ ${workers.supervisorDirect.toFixed(2)}/h`
      : 'OFF — Sin imputación MOI adicional',
  });

  // P9: Habilitaciones Amortizadas (Electrodos Punta + Tinas Químicas PT-0201 / PT-0301)
  const habilitacionesTotalPen = r2(electrodesAllocatedPen + tinasAllocatedPen);
  processRows.push({
    stepNumber: '09',
    key: 'habilitaciones_amortizadas',
    label: 'Cuota Habilitaciones (3 Electrodos Punta + Tinas PT-0201/0301)',
    responsible: 'Amortización Serie / Baño Químico',
    hhTotal: 0,
    machineHours: 0,
    laborCajaPen: 0,
    machineOpCajaPen: 0,
    machinePosesionPen: 0,
    consumablesPen: habilitacionesTotalPen,
    plantRentPen: 0,
    cajaTotalPen: habilitacionesTotalPen,
    econTotalPen: habilitacionesTotalPen,
    detailNote: `Electrodos: S/ ${electrodesAllocatedPen.toFixed(2)} (${electrodesAllocationLabel}) · Tinas: S/ ${tinasAllocatedPen.toFixed(2)} (${tinasAllocationLabel})`,
  });

  // 4. Totals & Commercial Pricing
  const totalDirectHh = r2(processRows.reduce((a, r) => a + r.hhTotal, 0));
  const totalMachineHours = r2(processRows.reduce((a, r) => a + r.machineHours, 0));
  const totalConsumablesPen = r2(laserO2Cost + polishFlapCost);

  const processesCajaTotal = processRows.reduce((a, r) => a + r.cajaTotalPen, 0);
  const processesEconTotal = processRows.reduce((a, r) => a + r.econTotalPen, 0);

  const totalCostCajaPen = r2(bomDirectTotalPen + processesCajaTotal);
  const totalCostEconPen = r2(bomEconTotalPen + processesEconTotal);
  const unitCostCajaPen = r2(totalCostCajaPen / qty);
  const unitCostEconPen = r2(totalCostEconPen / qty);

  const activeUnitCostPen =
    globalOpts.costMode === 'caja' ? unitCostCajaPen : unitCostEconPen;

  const targetMargin = Math.min(0.7, Math.max(0.05, globalOpts.targetMarginPct || 0.35));
  const unitPriceBeforeCreditPen = r2(activeUnitCostPen / (1 - targetMargin));

  // Financial credit surcharge (consistent with ShopSmart 2%/month working capital)
  const monthlyRate = Math.max(0, parametros.Tasa_capital_trabajo_mensual ?? 0.02);
  const creditSurchargePct =
    globalOpts.applyCreditSurcharge && globalOpts.creditDays > 0
      ? r4((monthlyRate / 30) * globalOpts.creditDays)
      : 0;
  const unitPriceFinalPen = r2(unitPriceBeforeCreditPen * (1 + creditSurchargePct));

  const lotSaleNoIgvPen = r2(unitPriceFinalPen * qty);
  const igvPen = r2(lotSaleNoIgvPen * 0.18);
  const lotSaleWithIgvPen = r2(lotSaleNoIgvPen + igvPen);

  const profitCajaPen = r2(lotSaleNoIgvPen - totalCostCajaPen);
  const profitEconPen = r2(lotSaleNoIgvPen - totalCostEconPen);
  const marginCajaPct =
    lotSaleNoIgvPen > 0 ? r2((profitCajaPen / lotSaleNoIgvPen) * 100) : 0;
  const marginEconPct =
    lotSaleNoIgvPen > 0 ? r2((profitEconPen / lotSaleNoIgvPen) * 100) : 0;

  // 5. Upfront Cash Outlay Audit (REAL cash needed right now to buy BOM + O2 + Flap + 100% Electrodos + 100% Tinas)
  const upfrontDirectCashOutlayPen = r2(
    bomDirectTotalPen +
      totalConsumablesPen +
      electrodesUpfrontPen +
      (globalOpts.includePaint ? tinasUpfrontPen : 0)
  );
  const upfrontCashWithProductionPen = r2(
    totalCostCajaPen -
      habilitacionesTotalPen +
      electrodesUpfrontPen +
      (globalOpts.includePaint ? tinasUpfrontPen : 0)
  );
  const recommendedAdvancePct =
    lotSaleWithIgvPen > 0
      ? Math.min(100, Math.ceil((upfrontDirectCashOutlayPen / lotSaleWithIgvPen) * 100))
      : 50;
  const recommendedAdvancePen = r2((lotSaleWithIgvPen * recommendedAdvancePct) / 100);
  const cashGapWithoutAdvancePen = r2(lotSaleNoIgvPen - upfrontCashWithProductionPen);

  return {
    qty,
    scaleFactor: r4(scaleFactor),
    totalConfirmedSeriesQty,
    bomLines,
    bomDirectTotalPen,
    bomAlmacen1Pen,
    bomEconTotalPen,

    bendingOps,
    bendingRunHoursTotal: r2(bendingRunHoursTotal),
    bendingSetupHoursTotal: r2(bendingSetupHoursTotal),
    bendingTotalHours: r2(bendingTotalHours),
    bendingTotalBends,

    processRows,

    paintBakesProportional: r2(paintBakesProportional),
    paintBakesEffective: r2(paintBakesEffective),
    ovenCajaPerBakePen: r2(ovenEcon.costoCajaPorHorneada),
    ovenRentPerBakePen: r2(ovenEcon.alquilerPorHorneada),

    laserHelperDeltaCajaPen,
    laserHelperDeltaEconPen,
    laserHelperDeltaPerUnitEconPen: r2(laserHelperDeltaEconPen / qty),

    electrodesUpfrontPen,
    electrodesAllocatedPen,
    electrodesAllocationLabel,
    tinasUpfrontPen,
    tinasAllocatedPen,
    tinasAllocationLabel,

    totalDirectHh,
    totalMachineHours,
    totalConsumablesPen,
    totalCostCajaPen,
    totalCostEconPen,
    unitCostCajaPen,
    unitCostEconPen,
    activeUnitCostPen,

    creditSurchargePct,
    unitPriceBeforeCreditPen,
    unitPriceFinalPen,
    lotSaleNoIgvPen,
    igvPen,
    lotSaleWithIgvPen,
    profitCajaPen,
    profitEconPen,
    marginCajaPct,
    marginEconPct,

    upfrontDirectCashOutlayPen,
    upfrontCashWithProductionPen,
    recommendedAdvancePct,
    recommendedAdvancePen,
    cashGapWithoutAdvancePen,
  };
}

export function evaluateLockers257Quote(
  config: Lockers257Config,
  parametros: EstrumetalParametros,
  paramPintura: CelindiParamPintura,
  maquinas: EstrumetalMaquina[],
  globalOpts: Lockers257GlobalOptions
): Lockers257EvaluationResult {
  const main = evaluateCore(config, parametros, paramPintura, maquinas, globalOpts);

  // Also simulate the confirmed 200-unit follow-up batch for instant economies-of-scale comparison
  const previewQty = Math.max(30, Math.round(config.confirmedFutureQty || 200));
  const seriesEval = evaluateCore(
    { ...config, qty: previewQty },
    parametros,
    paramPintura,
    maquinas,
    globalOpts
  );

  return {
    ...main,
    series200Preview: {
      qty: previewQty,
      unitCostCajaPen: seriesEval.unitCostCajaPen,
      unitCostEconPen: seriesEval.unitCostEconPen,
      unitPriceFinalPen: seriesEval.unitPriceFinalPen,
      bendingTotalHours: seriesEval.bendingTotalHours,
      paintBakesEffective: seriesEval.paintBakesEffective,
      savingsPerUnitEconPen: r2(main.unitCostEconPen - seriesEval.unitCostEconPen),
    },
  };
}

/**
 * Converts COT-257-2026 into an ExcelCostSheetConfig for auditing in "Excel 3 Zonas"
 */
export function createLockers257ExcelPreset(
  config: Lockers257Config,
  result: Lockers257EvaluationResult,
  targetMarginPct: number
): ExcelCostSheetConfig {
  const opCorte = 'op-257-corte';
  const opLaser = 'op-257-laser';
  const opRuben = 'op-257-ruben';
  const opArmado = 'op-257-armado';
  const opAcabado = 'op-257-acabado';

  const procGuill = 'proc-257-guill';
  const procLaser = 'proc-257-laser';
  const procPrensa = 'proc-257-prensa';
  const procDoblez = 'proc-257-doblez';
  const procSold = 'proc-257-sold';
  const procPulido = 'proc-257-pulido';

  const machPosOp = 'mach-257-posop';
  const machIndCaja = 'mach-257-indcaja';
  const machLocalVes = 'mach-257-ves';

  const consO2 = 'cons-257-o2';
  const consFlap = 'cons-257-flap';

  const shiftH = Math.max(4, config.shiftHoursPerDay || 8.5);
  const workers = getLockersRealWorkerRates();

  const rowByKey = (k: LockerProcessEvaluatedRow['key']) =>
    result.processRows.find((r) => r.key === k);

  const rGuill = rowByKey('guillotina');
  const rLaser = rowByKey('laser');
  const rPrensa = rowByKey('prensa_excentrica');
  const rDoblez = rowByKey('doblez_jfy');
  const rSold = rowByKey('soldadura_punto');
  const rPulido = rowByKey('pulido');
  const rPint = rowByKey('pintura_celindi');
  const rHab = rowByKey('habilitaciones_amortizadas');

  const totalMachCost = r2(
    result.processRows
      .filter((r) => r.key !== 'pintura_celindi')
      .reduce((a, r) => a + r.machineOpCajaPen + r.machinePosesionPen, 0)
  );
  const totalPlantRent = r2(
    result.processRows
      .filter((r) => r.key !== 'pintura_celindi')
      .reduce((a, r) => a + r.plantRentPen, 0)
  );

  const paintAndHabPerUnit = r2(
    ((rPint?.econTotalPen || 0) + (rHab?.econTotalPen || 0)) / Math.max(1, result.qty)
  );

  return {
    clientOrOrderTitle: `${config.quoteCode} · ${config.clientName} (${result.qty} Lockers Colegio)`,
    dateStr: new Date().toISOString().slice(0, 10),
    operators: [
      { id: opCorte, name: 'Operario Guillotina / Prensa', role: 'Guillotina & Prensa', hourlyRate: workers.guillotineDirect, includeDailyOvertime: false, dailyOvertimeHours: 0 },
      { id: opLaser, name: config.includeLaserHelper ? 'José + Ayudante' : 'José (Láser)', role: 'Láser Juggernaut', hourlyRate: config.laserOperatorRateDirectPen, includeDailyOvertime: false, dailyOvertimeHours: 0 },
      { id: opRuben, name: 'Torres Aparco Rubén Pedro', role: 'Doblez JFY', hourlyRate: workers.rubenDirect, includeDailyOvertime: false, dailyOvertimeHours: 0 },
      { id: opArmado, name: 'Cuadrilla Armado (3 pers.)', role: 'Soldadura Punto', hourlyRate: workers.assemblyCrewAvgDirect, includeDailyOvertime: false, dailyOvertimeHours: 0 },
      { id: opAcabado, name: 'Pulido Acabado (2 pers.)', role: 'Pulido Flap', hourlyRate: workers.polishDirect, includeDailyOvertime: false, dailyOvertimeHours: 0 },
    ],
    machines: [
      {
        id: machPosOp,
        name: 'Máquinas Metal (Pos.+Op.)',
        category: 'maquina',
        totalCostPen: totalMachCost,
        hourlyRatePen: r2(totalMachCost / Math.max(1, result.totalMachineHours)),
        sourceLabel: 'Durma+Juggernaut+Prensa+JFY+Punto',
      },
      {
        id: machIndCaja,
        name: 'Almacén 1 + Supervisión MOI',
        category: 'taller',
        totalCostPen: r2(result.bomAlmacen1Pen + (rowByKey('supervision_moi')?.econTotalPen || 0)),
        hourlyRatePen: r2(
          (result.bomAlmacen1Pen + (rowByKey('supervision_moi')?.econTotalPen || 0)) /
            Math.max(1, result.totalDirectHh)
        ),
        sourceLabel: 'Almacén 1 + MOI',
      },
      {
        id: machLocalVes,
        name: 'Alquiler Planta VES',
        category: 'taller',
        totalCostPen: totalPlantRent,
        hourlyRatePen: r2(totalPlantRent / Math.max(1, result.totalDirectHh)),
        sourceLabel: '1,013.86 m² × S/22',
      },
    ],
    processes: [
      { id: procGuill, name: 'Guillotina', assignedOperatorIds: [opCorte] },
      { id: procLaser, name: 'Láser Juggernaut', assignedOperatorIds: [opLaser] },
      { id: procPrensa, name: 'Prensa Excéntrica', assignedOperatorIds: [opCorte] },
      { id: procDoblez, name: 'Doblez JFY (10 pzas+setup)', assignedOperatorIds: [opRuben] },
      { id: procSold, name: 'Soldadura Punto (3p)', assignedOperatorIds: [opArmado] },
      { id: procPulido, name: 'Pulido (2p)', assignedOperatorIds: [opAcabado] },
    ],
    consumables: [
      { id: consO2, name: 'Balón Oxígeno Láser', unitCostPen: config.oxygenCylinderPricePen },
      { id: consFlap, name: 'Disco Flap Pulido', unitCostPen: config.flapDiscUnitPricePen },
    ],
    products: [
      {
        id: 'cot-257-locker',
        name: `${config.productName} (${config.quoteCode})`,
        qty: result.qty,
        processDays: {
          [procGuill]: { [opCorte]: r2((rGuill?.hhTotal || 0) / shiftH) },
          [procLaser]: { [opLaser]: r2((rLaser?.hhTotal || 0) / shiftH) },
          [procPrensa]: { [opCorte]: r2((rPrensa?.hhTotal || 0) / shiftH) },
          [procDoblez]: { [opRuben]: r2((rDoblez?.hhTotal || 0) / shiftH) },
          [procSold]: { [opArmado]: r2((rSold?.hhTotal || 0) / shiftH) },
          [procPulido]: { [opAcabado]: r2((rPulido?.hhTotal || 0) / shiftH) },
        },
        machineHours: {
          [machPosOp]: result.totalMachineHours,
          [machIndCaja]: result.totalDirectHh,
          [machLocalVes]: result.totalDirectHh,
        },
        sharedWorkshopHours: result.totalDirectHh,
        consumableUnits: {
          [consO2]: r2(config.laserOxygenCylindersFor30 * result.scaleFactor),
          [consFlap]: r2(config.flapDiscsFor30 * result.scaleFactor),
        },
        materials: result.bomLines.map((b) => ({
          id: b.id,
          materialId: b.id,
          name: b.name,
          unit: b.unit,
          quantity: b.scaledQty,
          unitPricePen: b.unitPricePen,
        })),
        manualMaterialCostPen: 0,
        extraPerPieceS: paintAndHabPerUnit,
      },
    ],
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent: targetMarginPct,
    minFreeColumnsInCostBlock: 13,
  };
}

export function buildLockers257Csv(
  config: Lockers257Config,
  result: Lockers257EvaluationResult
): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines: string[] = [];

  lines.push(
    ['SECCION', 'CONCEPTO', 'DETALLE', 'CANT_O_HH', 'CAJA_S', 'ECON_S', 'UNIT_ECON_S']
      .map(esc)
      .join(',')
  );

  for (const b of result.bomLines) {
    lines.push(
      [
        'BOM',
        b.name,
        `${b.scaledQty} ${b.unit} × S/ ${b.unitPricePen.toFixed(2)}`,
        b.scaledQty.toFixed(2),
        b.baseCostPen.toFixed(2),
        b.econCostPen.toFixed(2),
        (b.econCostPen / result.qty).toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  }

  for (const r of result.processRows) {
    lines.push(
      [
        `PROCESO ${r.stepNumber}`,
        r.label,
        r.detailNote,
        r.hhTotal.toFixed(2),
        r.cajaTotalPen.toFixed(2),
        r.econTotalPen.toFixed(2),
        (r.econTotalPen / result.qty).toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  }

  lines.push('');
  lines.push(
    [
      'DOBLEZ JFY',
      'PIEZA',
      'DOBLECES_TOTAL',
      'MIN_DOBLADO',
      'MIN_SETUP_FIJO',
      'HORAS_TOTAL',
      'ECON_S',
    ]
      .map(esc)
      .join(',')
  );
  for (const op of result.bendingOps) {
    lines.push(
      [
        'JFY',
        op.partName,
        op.totalBends,
        op.scaledRunMinutes.toFixed(1),
        op.setupMinutesFixed.toFixed(1),
        op.totalHours.toFixed(2),
        op.econCostPen.toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  }

  lines.push('');
  lines.push(
    [
      'RESUMEN',
      `${config.quoteCode} (${result.qty} lockers)`,
      `Serie confirmada: ${result.totalConfirmedSeriesQty} u`,
      result.totalDirectHh.toFixed(2),
      result.totalCostCajaPen.toFixed(2),
      result.totalCostEconPen.toFixed(2),
      result.unitPriceFinalPen.toFixed(2),
    ]
      .map(esc)
      .join(',')
  );

  return lines.join('\n');
}
