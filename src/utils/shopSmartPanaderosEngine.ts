import {
  CelindiParamPintura,
  EstrumetalMaquina,
  EstrumetalParametros,
} from './gristDataLoader';
import {
  EconomicCostMode,
  MaterialFamilyKey,
  calculateUnifiedCelindiOvenEconomics,
  calculateUnifiedPlantRates,
  getScrapRateForFamily,
} from './economicCostingEngine';
import { ExcelCostSheetConfig, round2 } from './excelProductionCosting';

export type PanaderoContractId = '002-2026-SS' | '003-2026-SS';

export interface PanaderoBomLine {
  id: string;
  name: string;
  qty: number;
  unit: string;
  unitPricePen: number;
  family: MaterialFamilyKey | 'ferreteria_exacta' | 'ferreteria';
  alreadyIncludesSpare?: boolean;
  isStructuralTube?: boolean;
  suppliedByClient?: boolean;
}

export interface PanaderoAuditFinding {
  id: string;
  severity: 'critico' | 'alto' | 'medio';
  column: string;
  excelOriginalPen: number;
  correctedPen: number;
  deltaPen: number;
  title: string;
  explanation: string;
}

export type PanaderoSupervisionShiftMode = 'normal_8_5h' | 'd_he_9_5h' | 'd_the_11_5h';

export interface PanaderoSupervisionConfig {
  enabled: boolean;
  supervisorName: string;
  hourlyRatePen: number;
  workDays: number;
  dedicationPct: number; // 0..100 (% del tiempo dedicado a esta orden)
  shiftMode: PanaderoSupervisionShiftMode;
}

export interface PanaderoSupervisionSummary extends PanaderoSupervisionConfig {
  dailyRatePen: number;
  totalMoiPen: number;
  perUnitAvgPen: number;
}

export const DEFAULT_SUPERVISION_002: PanaderoSupervisionConfig = {
  enabled: true,
  supervisorName: 'Mejía Capiso Alexander',
  hourlyRatePen: 12.8, // CHA real Grist (S/ 29,320.28/año ÷ 2,291.14 h · en Planilla_mes, NO en Oficina_mes)
  workDays: 7.0, // Vie 20/11 (1) + Sáb 21 (0.5) + Lun-Vie 23-27 (5) + Sáb 28 mediodía (0.5) = 7.0 días laborables
  dedicationPct: 100,
  shiftMode: 'd_he_9_5h', // D+HE = 8.5h + 1 HE (125%) = S/ 124.80/día
};

export const DEFAULT_SUPERVISION_003: PanaderoSupervisionConfig = {
  enabled: true,
  supervisorName: 'Mejía Capiso Alexander',
  hourlyRatePen: 12.8, // CHA real Grist (S/ 29,320.28/año ÷ 2,291.14 h · Planilla_mes)
  workDays: 20.5, // Mié 25/11 → Mié 23/12 mediodía (cruza feriados 08/12 y 09/12; incluye 3.5d de traslape con 002-SS)
  dedicationPct: 100,
  shiftMode: 'd_the_11_5h', // D+THE = 8.5h + 2 HE (125%) + 1 THE (135%) = S/ 158.08/día
};

export type Contrato003PlanMode = 'plan_a_23dic' | 'plan_b_10dic';
export type ExpressHolidayPolicy =
  | 'arm_sold_movido_resto_triple'
  | 'todos_triple'
  | 'todos_movido';
export type ExpressCrewMode = 'base_2_ops' | 'paralelo_3_ops';

export interface Contrato003ExpressConfig {
  planMode: Contrato003PlanMode;
  holidayPolicy: ExpressHolidayPolicy;
  nightAllowancePerManDayPen: number; // S/ 20/pers/día cena + movilidad 10 pm
  fatiguePenaltyPct: number; // 10 = -10% eficiencia (rinde 90% => 12.15 HH útiles en 13.5h)
  crewMode: ExpressCrewMode;
}

export const DEFAULT_EXPRESS_003_CONFIG: Contrato003ExpressConfig = {
  planMode: 'plan_a_23dic',
  holidayPolicy: 'arm_sold_movido_resto_triple',
  nightAllowancePerManDayPen: 20,
  fatiguePenaltyPct: 10,
  crewMode: 'base_2_ops',
};

export interface ExpressModelDelta {
  id: string;
  name: string;
  qty: number;
  planAUnitCajaPen: number;
  planBUnitCajaPen: number;
  planAUnitEconPen: number;
  planBUnitEconPen: number;
  planAUnitPricePen: number;
  planBUnitPricePen: number;
  deltaUnitPricePen: number;
  deltaUnitPricePct: number;
  deltaLotSaleNoIgvPen: number;
}

export interface Contrato003ClientTubesConfig {
  enabled: boolean; // Cliente (Shop Smart) aporta tubos estructurales 2x1 y 1x1 (324 var netas + 6% merma = 344 var)
  profitRetentionPct: number; // 0..100 (default 50% de la ganancia original del tubo retenida por Estrumetal)
  keepAlmacen1Custody: boolean; // true = mantener 8% Almacén 1 VES por recepción/custodia de las 344 varillas
}

export const DEFAULT_CLIENT_TUBES_003_CONFIG: Contrato003ClientTubesConfig = {
  enabled: false,
  profitRetentionPct: 50,
  keepAlmacen1Custody: true,
};

export interface ClientTubesDeliveryLine {
  spec: string;
  netBars: number;
  scrapBars: number;
  totalDeliverBars: number;
  refUnitPricePen: number;
  refBaseValuePen: number;
}

export interface Contrato003ScenarioPoint {
  key: 'plan_a_full' | 'plan_b_full' | 'plan_a_tubes' | 'plan_b_tubes';
  planMode: Contrato003PlanMode;
  clientTubesEnabled: boolean;
  label: string;
  shortLabel: string;
  deliveryDateLabel: string;
  granelUnitPricePen: number;
  baguetteUnitPricePen: number;
  totalCajaPen: number;
  totalEconomicoPen: number;
  totalSaleNoIgvPen: number;
  totalSaleWithIgvPen: number;
  totalProfitEconPen: number;
  effectiveMarginEconPct: number;
  totalProfitCajaPen: number;
  deltaVsPlanAFullSalePen: number;
  deltaVsPlanAFullSalePct: number;
}

export interface ClientTubesSummary {
  config: Contrato003ClientTubesConfig;
  tubeScrapPct: number; // % real configurado en Parámetros Planta (ej. 8% Merma_tubos_perfiles)
  deliveryLines: ClientTubesDeliveryLine[];
  totalNetBars: number; // 324 varillas netas
  totalScrapBars: number; // varillas de merma según % real de planta
  totalDeliverBars: number; // total varillas físicas a recepcionar en Almacén 1 VES
  tubesBaseRemovedPen: number; // 8,701.80
  tubesScrapRemovedPen: number;
  tubesTotalCostRemovedPen: number;
  almacen1CustodyRetainedPen: number;
  originalTubeProfitPen: number; // Ganancia original del tubo pre-crédito (ej. S/ 4,966.72 @ 35%)
  retainedTubeProfitPen: number; // Ganancia retenida por Estrumetal (ej. S/ 2,483.36 @ 50%)
  cededTubeProfitPen: number; // Ganancia cedida al cliente (ej. S/ 2,483.36 @ 50%)
  clientTotalDiscountNoIgvPen: number; // Ahorro total en factura sin IGV vs escenario equivalente Todo Incluido
  clientDiscountPerUnitAvgPen: number; // Ahorro promedio por mueble (÷ 108)
  clientBreakEvenTotalPen: number; // Techo total que Shop Smart podría pagar por las 344 varillas para que le convenga
  clientBreakEvenPerBarDeliverPen: number; // ÷ 344 varillas (incl. merma 6%)
  clientBreakEvenPerBarNetPen: number; // ÷ 324 varillas netas
  effectiveMarginOnSalePct: number; // Margen efectivo sobre venta sin crédito resultante
  fourWayMatrix: Contrato003ScenarioPoint[];
}

export interface ExpressPlanComparison {
  expressConfig: Contrato003ExpressConfig;
  planA: {
    scheduleWindow: string;
    totalDirectHours: number;
    totalSupervisionMoiPen: number;
    totalCajaPen: number;
    totalEconomicoPen: number;
    totalSaleNoIgvPen: number;
    totalSaleWithIgvPen: number;
  };
  drivers: {
    labor5HeAndFatigueDeltaPen: number;
    nightAllowancePen: number;
    holidaySurchargeRestoPen: number;
    holidaySurchargeArmSoldPen: number;
    deferredHolidayLiabilityPen: number;
    supervisionDaysDeltaPen: number;
    fatigueIndirectsCajaDeltaPen: number;
    fatigueVesRentDeltaPen: number;
  };
  deltas: {
    directHoursDelta: number;
    cajaPen: number;
    cajaPerUnitPen: number;
    cajaPct: number;
    economicoPen: number;
    economicoPerUnitPen: number;
    economicoPct: number;
    saleNoIgvPen: number;
    saleNoIgvPerUnitPen: number;
    saleNoIgvPct: number;
    saleWithIgvPen: number;
    byModel: ExpressModelDelta[];
  };
  capacityCheck: {
    requiredProductiveHh: number;
    requiredClockHh: number;
    armSoldManDays13_5h: number;
    availableWorkDaysWindow: number;
    crewCount: number;
    effectiveHhPerPersonDay: number;
    availableProductiveHh: number;
    hhGap: number;
    isFeasibleForDec10: boolean;
    estimatedFinishLabel: string;
  };
}

export function computeSupervisionDailyRate(
  hourlyRatePen: number,
  shiftMode: PanaderoSupervisionShiftMode
): number {
  const rate = Math.max(0, hourlyRatePen);
  if (shiftMode === 'normal_8_5h') {
    return round2(rate * 8.5);
  }
  if (shiftMode === 'd_the_11_5h') {
    return round2(rate * 8.5 + 2 * rate * 1.25 + rate * 1.35);
  }
  return round2(rate * 8.5 + rate * 1.25);
}

/**
 * D+5HE (hasta 10:00 pm · 13.5h reloj/día):
 * 8.5h normales + 2 HE al 125% + 3 THE al 135% = 15.05 horas equivalentes/día.
 */
export function computeShift5HeDailyRate(hourlyRatePen: number): number {
  const rate = Math.max(0, hourlyRatePen);
  return round2(rate * 8.5 + 2 * rate * 1.25 + 3 * rate * 1.35);
}

export interface PanaderoModelComparison {
  id: string;
  name: string;
  qty: number;
  // Original User Excel Breakdown
  excelLaborPen: number;
  excelLaserPen: number;
  excelConsumablesPen: number;
  excelLuzPen: number;
  excelDesgastesPen: number;
  excelIndirectosPen: number;
  excelAlquilerPen: number;
  excelMaterialPen: number;
  excelTotalSinPinturaPen: number;
  excelUnitSinPinturaPen: number;
  // Corrected Economic & Cash Breakdown
  directHoursTotal: number; // Real clock hours (e.g. 9.5h/d in 002, 11.5h/d in 003)
  correctedLaborPen: number; // Real direct payroll with HE/THE (no double payroll!)
  correctedSupervisionMoiPen: number; // MOI Supervisión asignada al pedido (prorrateada por HH directas, sin duplicar Planilla_mes)
  correctedExpressExtraCajaPen?: number; // Viáticos 10 pm + recargo legal feriados 08/12 y 09/12 (Plan B)
  correctedMaterialBasePen: number;
  correctedScrapPen: number;
  correctedAlmacen1Pen: number; // +8% on material with scrap
  correctedMachinePosesionPen: number;
  correctedMachineOperacionPen: number;
  correctedConsumablesPen: number;
  correctedIndirectsCajaPen: number; // Clean indirects WITHOUT payroll & WITHOUT machine power
  correctedPlantRentPen: number; // 1,013.86 m² Planta Metal rent on real direct HH
  paintBakesAllocated: number;
  paintPowderAndLaborPen: number;
  paintOvenCajaPen: number;
  paintOvenRentPen: number;
  paintTotalCajaPen: number;
  paintTotalEconomicoPen: number;
  // Totals
  totalCostCajaPen: number;
  unitCostCajaPen: number;
  totalCostEconomicoPen: number;
  unitCostEconomicoPen: number;
  unitPriceMarginPen: number; // Active cost / (1 - targetMargin)
  unitPriceMarkup35Pen: number; // Active cost * 1.35
  creditSurchargePct: number;
  unitPriceFinalWithCreditPen: number;
  lotSaleNoIgvPen: number;
  lotSaleWithIgvPen: number;
  lotProfitCajaPen: number;
  lotProfitEconomicaPen: number;
  clientTubesCostRemovedPen?: number;
  clientTubesCustodyAlmacen1Pen?: number;
  clientTubesProfitRetentionPen?: number;
  clientTubesUnitRetentionPen?: number;
  bomLines: PanaderoBomLine[];
}

export interface PanaderoContractSummary {
  contractId: PanaderoContractId;
  planMode?: Contrato003PlanMode;
  title: string;
  statusLabel: string;
  scheduleWindow: string;
  totalUnits: number;
  totalDirectHours: number;
  totalPaintBakes: number;
  shiftFormulaLabel: string;
  indirectRateCajaWithoutPayrollHh: number; // Clean indirects (Fijos limpios + CIF + Oficina) / HH facturables
  plantRentRateHh: number; // Alquiler Planta Metal / HH facturables
  indirectPlusRentEconomicoHh: number;
  supervision: PanaderoSupervisionSummary;
  totalSupervisionMoiPen: number;
  models: PanaderoModelComparison[];
  // Aggregate Totals
  excelTotalSinPinturaPen: number;
  correctedTotalCajaPen: number;
  correctedTotalEconomicoPen: number;
  totalPaintCajaPen: number;
  totalPaintEconomicoPen: number;
  totalSaleNoIgvPen: number;
  totalSaleWithIgvPen: number;
  totalProfitCajaPen: number;
  totalProfitEconomicaPen: number;
  auditFindings: PanaderoAuditFinding[];
  expressComparison?: ExpressPlanComparison;
  clientTubesSummary?: ClientTubesSummary;
}

export interface PanaderoEvaluationOptions {
  costMode: EconomicCostMode;
  targetMarginPct: number; // e.g., 0.35 = 35% margin on sale
  includePaint: boolean;
  paintOvenBakesMonthBasis: number; // e.g., 23 real or 41 with Shop Smart load
  creditDays: number; // e.g., 0, 15, 30, 45
  applyCreditSurcharge: boolean;
  powderPricePerKg?: number; // default S/ 26.00/kg
  supervision?: Partial<PanaderoSupervisionConfig>;
  expressConfig?: Partial<Contrato003ExpressConfig>;
  clientTubes?: Partial<Contrato003ClientTubesConfig>;
  _skipAuxiliaryComparisons?: boolean;
}

// ============================================================================
// GANTT CALENDAR ENGINE (Sat = 0.5d = 4.25h, Sun = 0d, Peru Holidays 08/12 & 09/12)
// ============================================================================

export type CalendarDayType = 'weekday' | 'saturday' | 'sunday' | 'holiday';

export interface GanttCalendarDay {
  isoDate: string; // YYYY-MM-DD
  labelShort: string; // e.g. 'Vie 20/11'
  dayNum: string; // '20'
  monthShort: string; // 'Nov' | 'Dic'
  weekdayShort: string; // 'Lun'..'Dom'
  type: CalendarDayType;
  workCapacityDays: number; // 1.0 weekday, 0.5 saturday, 0 sunday/holiday
  workCapacityHours: number; // 8.5 weekday, 4.25 saturday, 0 sunday/holiday
  holidayName?: string;
}

export interface GanttTaskInput {
  id: string;
  contractId: PanaderoContractId;
  stage: string;
  owner: string;
  startDateIso: string; // YYYY-MM-DD
  workDays: number; // work days (not calendar days!)
  colorGroup: 'oficina' | 'corte' | 'laser' | 'armado' | 'soldado' | 'acabado' | 'pintura' | 'garruchas';
  workSaturdaysFull?: boolean;
  workHolidays?: boolean;
  shiftTag?: string; // e.g. '5 HE · 10 pm' | '3 HE'
  holidayCellBadge?: 'FM' | '3×';
}

export interface EvaluatedGanttTask extends GanttTaskInput {
  endDateIso: string;
  endIsHalfDay: boolean;
  dailyAllocations: Record<string, number>; // isoDate -> work fraction (0.5 or 1.0)
}

export const PERU_HOLIDAYS_DEC_2026: Record<string, string> = {
  '2026-12-08': 'Inmaculada Concepción',
  '2026-12-09': 'Batalla de Ayacucho',
};

const WEEKDAY_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function parseIsoUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIsoUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCalendarDayInfo(isoDate: string): GanttCalendarDay {
  const dt = parseIsoUtc(isoDate);
  const dow = dt.getUTCDay(); // 0=Sun, 6=Sat
  const dayNum = String(dt.getUTCDate()).padStart(2, '0');
  const monthIdx = dt.getUTCMonth();
  const monthNum = String(monthIdx + 1).padStart(2, '0');
  const weekdayShort = WEEKDAY_ES[dow];
  const holidayName = PERU_HOLIDAYS_DEC_2026[isoDate];

  let type: CalendarDayType = 'weekday';
  let workCapacityDays = 1.0;
  let workCapacityHours = 8.5;

  if (dow === 0) {
    type = 'sunday';
    workCapacityDays = 0;
    workCapacityHours = 0;
  } else if (holidayName) {
    type = 'holiday';
    workCapacityDays = 0;
    workCapacityHours = 0;
  } else if (dow === 6) {
    type = 'saturday';
    workCapacityDays = 0.5;
    workCapacityHours = 4.25;
  }

  return {
    isoDate,
    labelShort: `${weekdayShort} ${dayNum}/${monthNum}`,
    dayNum,
    monthShort: MONTH_ES[monthIdx],
    weekdayShort,
    type,
    workCapacityDays,
    workCapacityHours,
    holidayName,
  };
}

export function buildGanttCalendarDays(
  startIso: string = '2026-11-20',
  endIso: string = '2026-12-23'
): GanttCalendarDay[] {
  const days: GanttCalendarDay[] = [];
  const cur = parseIsoUtc(startIso);
  const end = parseIsoUtc(endIso);
  while (cur.getTime() <= end.getTime()) {
    days.push(getCalendarDayInfo(formatIsoUtc(cur)));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

/**
 * Evaluates a Gantt task's exact completion date and per-day load consumption,
 * following the plant calendar rules:
 * - Weekdays = 1.0 work day (8.5h)
 * - Saturdays = 0.5 work day (4.25h)
 * - Sundays & Peru legal holidays (08/12, 09/12) = 0.0 work day
 */
export function evaluateGanttTask(task: GanttTaskInput): EvaluatedGanttTask {
  let remaining = Math.max(0.5, task.workDays);
  const cur = parseIsoUtc(task.startDateIso);
  const dailyAllocations: Record<string, number> = {};
  let lastIso = task.startDateIso;
  let lastAlloc = 0;

  let guard = 0;
  while (remaining > 0.0001 && guard < 120) {
    guard++;
    const iso = formatIsoUtc(cur);
    const info = getCalendarDayInfo(iso);
    let cap = info.workCapacityDays;
    if (info.type === 'saturday' && task.workSaturdaysFull) {
      cap = 1.0;
    } else if (info.type === 'holiday' && task.workHolidays) {
      cap = 1.0;
    }
    if (cap > 0) {
      const used = Math.min(remaining, cap);
      dailyAllocations[iso] = Math.round(used * 100) / 100;
      remaining = Math.round((remaining - used) * 100) / 100;
      lastIso = iso;
      lastAlloc = dailyAllocations[iso];
    }
    if (remaining > 0.0001) {
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  }

  return {
    ...task,
    endDateIso: lastIso,
    endIsHalfDay: lastAlloc <= 0.5,
    dailyAllocations,
  };
}

/**
 * Complete P1 (002-2026-SS) + P2 (003-2026-SS) schedule from Vie 20/11 to Mié 23/12
 * matching the user's exact day-by-day plan.
 */
export const SHOPSMART_PANADEROS_GANTT_TASKS: GanttTaskInput[] = [
  // P1 — Contrato Marco 002-2026-SS (Cot 246 · Confirmado · 20 muebles)
  {
    id: 'p1-supervision',
    contractId: '002-2026-SS',
    stage: 'Supervisión de Planta (MOI)',
    owner: 'Mejía Capiso Alexander',
    startDateIso: '2026-11-20',
    workDays: 7.0,
    colorGroup: 'oficina',
  },
  {
    id: 'p1-compra',
    contractId: '002-2026-SS',
    stage: 'Compra de material',
    owner: 'Oficina',
    startDateIso: '2026-11-20',
    workDays: 0.5,
    colorGroup: 'oficina',
  },
  {
    id: 'p1-corte',
    contractId: '002-2026-SS',
    stage: 'Corte / Habilitado de tubos',
    owner: 'Torres Aparco',
    startDateIso: '2026-11-20',
    workDays: 3.5,
    colorGroup: 'corte',
  },
  {
    id: 'p1-laser',
    contractId: '002-2026-SS',
    stage: 'Corte Láser Juggernaut',
    owner: 'Otro (Op. Láser)',
    startDateIso: '2026-11-23',
    workDays: 2.0,
    colorGroup: 'laser',
  },
  {
    id: 'p1-armado',
    contractId: '002-2026-SS',
    stage: 'Armado / Apuntalado',
    owner: 'Eslander + Rodrigo',
    startDateIso: '2026-11-23',
    workDays: 4.0,
    colorGroup: 'armado',
  },
  {
    id: 'p1-soldado',
    contractId: '002-2026-SS',
    stage: 'Soldadura MIG',
    owner: 'Eslander + Rodrigo',
    startDateIso: '2026-11-24',
    workDays: 3.0,
    colorGroup: 'soldado',
  },
  {
    id: 'p1-acabado',
    contractId: '002-2026-SS',
    stage: 'Acabado / Esmerilado',
    owner: 'Otro (Litano)',
    startDateIso: '2026-11-26',
    workDays: 2.0,
    colorGroup: 'acabado',
  },
  {
    id: 'p1-pintura',
    contractId: '002-2026-SS',
    stage: 'Pintura Electrostática Celindi',
    owner: 'Otro (Pintura)',
    startDateIso: '2026-11-27',
    workDays: 1.5,
    colorGroup: 'pintura',
  },
  {
    id: 'p1-garruchas',
    contractId: '002-2026-SS',
    stage: 'Instalación de garruchas',
    owner: 'Otro (Litano)',
    startDateIso: '2026-11-27',
    workDays: 1.5,
    colorGroup: 'garruchas',
  },

  // P2 — Contrato Marco 003-2026-SS (Propuesta · 108 muebles: 81 Granel HB + 27 Baguette HB)
  {
    id: 'p2-supervision',
    contractId: '003-2026-SS',
    stage: 'Supervisión de Planta (MOI)',
    owner: 'Mejía Capiso Alexander',
    startDateIso: '2026-11-25',
    workDays: 20.5,
    colorGroup: 'oficina',
  },
  {
    id: 'p2-compra',
    contractId: '003-2026-SS',
    stage: 'Compra de material',
    owner: 'Oficina',
    startDateIso: '2026-11-25',
    workDays: 0.5,
    colorGroup: 'oficina',
  },
  {
    id: 'p2-corte',
    contractId: '003-2026-SS',
    stage: 'Corte / Habilitado de tubos',
    owner: 'Torres Aparco',
    startDateIso: '2026-11-25',
    workDays: 7.0,
    colorGroup: 'corte',
  },
  {
    id: 'p2-laser',
    contractId: '003-2026-SS',
    stage: 'Corte Láser Juggernaut',
    owner: 'Otro (Op. Láser)',
    startDateIso: '2026-11-30',
    workDays: 5.0,
    colorGroup: 'laser',
  },
  {
    id: 'p2-armado',
    contractId: '003-2026-SS',
    stage: 'Armado / Apuntalado + F.PM',
    owner: 'Eslander + Rodrigo',
    startDateIso: '2026-11-30',
    workDays: 8.5, // Cruza feriados 08/12 y 09/12 -> termina Vie 11/12!
    colorGroup: 'armado',
  },
  {
    id: 'p2-soldado',
    contractId: '003-2026-SS',
    stage: 'Soldadura MIG',
    owner: 'Eslander + Rodrigo',
    startDateIso: '2026-12-12',
    workDays: 6.0, // Arranca Sáb 12/12 (0.5) -> termina Sáb 19/12 mediodía!
    colorGroup: 'soldado',
  },
  {
    id: 'p2-acabado',
    contractId: '003-2026-SS',
    stage: 'Acabado / Esmerilado',
    owner: 'Otro (Litano / H. Rodrigo)',
    startDateIso: '2026-12-16',
    workDays: 4.5, // Mié 16 -> Lun 21/12
    colorGroup: 'acabado',
  },
  {
    id: 'p2-pintura',
    contractId: '003-2026-SS',
    stage: 'Pintura Electrostática Celindi',
    owner: 'Otro (Pintura)',
    startDateIso: '2026-12-17',
    workDays: 4.5, // Jue 17 -> Mar 22/12 (antes de garruchas)
    colorGroup: 'pintura',
  },
  {
    id: 'p2-garruchas',
    contractId: '003-2026-SS',
    stage: 'Instalación de garruchas',
    owner: 'Otro (Litano / H. Rodrigo)',
    startDateIso: '2026-12-22',
    workDays: 1.5, // Mar 22 (1.0) + Mié 23 (0.5 mediodía) -> fin justo en el límite!
    colorGroup: 'garruchas',
  },
];

export function buildPlanBExpressGanttTasks(
  crewMode: ExpressCrewMode = 'paralelo_3_ops',
  holidayPolicy: ExpressHolidayPolicy = 'arm_sold_movido_resto_triple'
): GanttTaskInput[] {
  const p1Tasks = SHOPSMART_PANADEROS_GANTT_TASKS.filter(
    (t) => t.contractId === '002-2026-SS'
  );
  const armSoldBadge: 'FM' | '3×' =
    holidayPolicy === 'todos_triple' ? '3×' : 'FM';
  const restoBadge: 'FM' | '3×' =
    holidayPolicy === 'todos_movido' ? 'FM' : '3×';

  if (crewMode === 'base_2_ops') {
    // 2 operarios (Eslander + Rodrigo) a 5 HE hasta 10 pm (-10% fatiga): 230.9 HH útiles hasta 09/12 -> desborda hasta Mar 15/12
    const p2Base2: GanttTaskInput[] = [
      {
        id: 'p2b-supervision',
        contractId: '003-2026-SS',
        stage: 'Supervisión de Planta (MOI · Plan B)',
        owner: 'Mejía Capiso Alexander (3 HE)',
        startDateIso: '2026-11-25',
        workDays: 14.0,
        colorGroup: 'oficina',
        workSaturdaysFull: true,
        workHolidays: true,
        shiftTag: '3 HE',
        holidayCellBadge: restoBadge,
      },
      {
        id: 'p2b-compra',
        contractId: '003-2026-SS',
        stage: 'Compra de material',
        owner: 'Oficina',
        startDateIso: '2026-11-25',
        workDays: 0.5,
        colorGroup: 'oficina',
        workSaturdaysFull: true,
      },
      {
        id: 'p2b-corte',
        contractId: '003-2026-SS',
        stage: 'Corte / Habilitado de tubos',
        owner: 'Torres Aparco (3 HE)',
        startDateIso: '2026-11-25',
        workDays: 6.0,
        colorGroup: 'corte',
        workSaturdaysFull: true,
        shiftTag: '3 HE',
      },
      {
        id: 'p2b-laser',
        contractId: '003-2026-SS',
        stage: 'Corte Láser Juggernaut',
        owner: 'Op. Láser (3 HE)',
        startDateIso: '2026-11-28',
        workDays: 4.0,
        colorGroup: 'laser',
        workSaturdaysFull: true,
        shiftTag: '3 HE',
      },
      {
        id: 'p2b-armado',
        contractId: '003-2026-SS',
        stage: 'Armado + F.PM (5 HE · 10 pm)',
        owner: 'Eslander + Rodrigo (2 pers.)',
        startDateIso: '2026-11-28',
        workDays: 8.5,
        colorGroup: 'armado',
        workSaturdaysFull: true,
        workHolidays: true,
        shiftTag: '5 HE · 10 pm',
        holidayCellBadge: armSoldBadge,
      },
      {
        id: 'p2b-soldado',
        contractId: '003-2026-SS',
        stage: 'Soldadura MIG (5 HE · 10 pm · Desborda)',
        owner: 'Eslander + Rodrigo (2 pers.)',
        startDateIso: '2026-12-09',
        workDays: 5.5,
        colorGroup: 'soldado',
        workSaturdaysFull: true,
        workHolidays: true,
        shiftTag: '5 HE · 10 pm',
        holidayCellBadge: armSoldBadge,
      },
      {
        id: 'p2b-acabado',
        contractId: '003-2026-SS',
        stage: 'Acabado / Esmerilado (3 HE)',
        owner: 'Litano / H. Rodrigo',
        startDateIso: '2026-12-10',
        workDays: 4.5,
        colorGroup: 'acabado',
        workSaturdaysFull: true,
        workHolidays: true,
        shiftTag: '3 HE',
        holidayCellBadge: restoBadge,
      },
      {
        id: 'p2b-pintura',
        contractId: '003-2026-SS',
        stage: 'Pintura Electrostática Celindi (18 horn.)',
        owner: 'Pintor Celindi (3 HE)',
        startDateIso: '2026-12-11',
        workDays: 4.0,
        colorGroup: 'pintura',
        workSaturdaysFull: true,
        workHolidays: true,
        shiftTag: '3 HE',
        holidayCellBadge: restoBadge,
      },
      {
        id: 'p2b-garruchas',
        contractId: '003-2026-SS',
        stage: 'Instalación de garruchas',
        owner: 'Litano / H. Rodrigo',
        startDateIso: '2026-12-14',
        workDays: 1.5,
        colorGroup: 'garruchas',
        workSaturdaysFull: true,
        shiftTag: '3 HE',
      },
    ];
    return [...p1Tasks, ...p2Base2];
  }

  // Paralelo 3 operarios (Eslander + Rodrigo + 1 apoyo en paralelo): Cierra Mié 09/12 noche -> Entrega Jue 10/12 mediodía!
  const p2Paralelo3: GanttTaskInput[] = [
    {
      id: 'p2b-supervision',
      contractId: '003-2026-SS',
      stage: 'Supervisión de Planta (MOI · Plan B)',
      owner: 'Mejía Capiso Alexander (3 HE)',
      startDateIso: '2026-11-25',
      workDays: 14.0,
      colorGroup: 'oficina',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '3 HE',
      holidayCellBadge: restoBadge,
    },
    {
      id: 'p2b-compra',
      contractId: '003-2026-SS',
      stage: 'Compra de material',
      owner: 'Oficina',
      startDateIso: '2026-11-25',
      workDays: 0.5,
      colorGroup: 'oficina',
      workSaturdaysFull: true,
    },
    {
      id: 'p2b-corte',
      contractId: '003-2026-SS',
      stage: 'Corte / Habilitado de tubos',
      owner: 'Torres Aparco (3 HE)',
      startDateIso: '2026-11-25',
      workDays: 6.0,
      colorGroup: 'corte',
      workSaturdaysFull: true,
      shiftTag: '3 HE',
    },
    {
      id: 'p2b-laser',
      contractId: '003-2026-SS',
      stage: 'Corte Láser Juggernaut',
      owner: 'Op. Láser (3 HE)',
      startDateIso: '2026-11-28',
      workDays: 4.0,
      colorGroup: 'laser',
      workSaturdaysFull: true,
      shiftTag: '3 HE',
    },
    {
      id: 'p2b-armado',
      contractId: '003-2026-SS',
      stage: 'Armado + F.PM (5 HE · 10 pm)',
      owner: 'Eslander + Rodrigo + Apoyo (paralelo)',
      startDateIso: '2026-11-28',
      workDays: 8.0, // Sáb 28 + Lun 30..Sáb 05 + Lun 07 -> termina Lun 07/12
      colorGroup: 'armado',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '5 HE · 10 pm',
      holidayCellBadge: armSoldBadge,
    },
    {
      id: 'p2b-soldado',
      contractId: '003-2026-SS',
      stage: 'Soldadura MIG por lotes (5 HE · 10 pm)',
      owner: 'Eslander + Rodrigo + Apoyo (paralelo)',
      startDateIso: '2026-12-01',
      workDays: 8.0, // Mar 01..Sáb 05 + Lun 07 + Mar 08[FM] + Mié 09[FM] -> termina Mié 09/12 noche!
      colorGroup: 'soldado',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '5 HE · 10 pm',
      holidayCellBadge: armSoldBadge,
    },
    {
      id: 'p2b-acabado',
      contractId: '003-2026-SS',
      stage: 'Acabado / Esmerilado por lotes (3 HE)',
      owner: 'Litano / H. Rodrigo',
      startDateIso: '2026-12-03',
      workDays: 5.0, // Jue 03..Sáb 05 + Lun 07 + Mar 08[3×] -> termina Mar 08/12!
      colorGroup: 'acabado',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '3 HE',
      holidayCellBadge: restoBadge,
    },
    {
      id: 'p2b-pintura',
      contractId: '003-2026-SS',
      stage: 'Pintura Electrostática Celindi (18 horn.)',
      owner: 'Pintor Celindi (3 HE · lotes continuos)',
      startDateIso: '2026-12-04',
      workDays: 5.0, // Vie 04, Sáb 05, Lun 07, Mar 08[3×], Mié 09[3×] -> termina Mié 09/12!
      colorGroup: 'pintura',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '3 HE',
      holidayCellBadge: restoBadge,
    },
    {
      id: 'p2b-garruchas',
      contractId: '003-2026-SS',
      stage: 'Instalación de garruchas y despacho',
      owner: 'Litano / H. Rodrigo',
      startDateIso: '2026-12-09',
      workDays: 1.5, // Mié 09[3×] (1.0) + Jue 10 (0.5 mediodía) -> ENTREGA Jue 10/12!
      colorGroup: 'garruchas',
      workSaturdaysFull: true,
      workHolidays: true,
      shiftTag: '3 HE',
      holidayCellBadge: restoBadge,
    },
  ];
  return [...p1Tasks, ...p2Paralelo3];
}

export function evaluatePanaderosGanttSchedule(
  planMode: Contrato003PlanMode = 'plan_a_23dic',
  crewMode: ExpressCrewMode = 'paralelo_3_ops',
  holidayPolicy: ExpressHolidayPolicy = 'arm_sold_movido_resto_triple'
): {
  days: GanttCalendarDay[];
  tasks: EvaluatedGanttTask[];
  planMode: Contrato003PlanMode;
  deliveryTargetIso: string;
} {
  if (planMode === 'plan_b_10dic') {
    const endIso = crewMode === 'base_2_ops' ? '2026-12-16' : '2026-12-11';
    const days = buildGanttCalendarDays('2026-11-20', endIso);
    const tasks = buildPlanBExpressGanttTasks(crewMode, holidayPolicy).map(
      evaluateGanttTask
    );
    return {
      days,
      tasks,
      planMode,
      deliveryTargetIso: '2026-12-10',
    };
  }
  const days = buildGanttCalendarDays('2026-11-20', '2026-12-23');
  const tasks = SHOPSMART_PANADEROS_GANTT_TASKS.map(evaluateGanttTask);
  return {
    days,
    tasks,
    planMode: 'plan_a_23dic',
    deliveryTargetIso: '2026-12-23',
  };
}

// ============================================================================
// HELPER: COMPUTE MATERIAL WITH DIFFERENTIATED SCRAP + ALMACEN 1 (+8%)
// ============================================================================
function computeBomEconomics(
  bomLines: PanaderoBomLine[],
  paramPlanta: EstrumetalParametros,
  recargoAlmacen1Pct: number,
  clientTubesCfg?: Contrato003ClientTubesConfig
): {
  basePen: number;
  scrapPen: number;
  almacen1Pen: number;
  fullExcelBasePen: number;
  tubesBaseRemovedPen: number;
  tubesScrapRemovedPen: number;
  tubesTotalCostRemovedPen: number;
  tubesAlmacen1CustodyPen: number;
  tubesAlmacen1ReferencePen: number;
  resolvedBomLines: PanaderoBomLine[];
} {
  let basePen = 0;
  let scrapPen = 0;
  let fullExcelBasePen = 0;
  let tubesBaseRemovedPen = 0;
  let tubesScrapRemovedPen = 0;

  const clientSuppliesTubes = Boolean(clientTubesCfg?.enabled);
  const keepCustody = clientTubesCfg?.keepAlmacen1Custody ?? true;

  const resolvedBomLines: PanaderoBomLine[] = bomLines.map((line) => {
    const lineBase = line.qty * line.unitPricePen;
    fullExcelBasePen += lineBase;

    const scrapRate =
      line.alreadyIncludesSpare || line.family === 'ferreteria_exacta'
        ? 0
        : line.family === 'ferreteria'
        ? 0.02
        : getScrapRateForFamily(line.family, paramPlanta);
    const lineScrap = lineBase * scrapRate;

    if (clientSuppliesTubes && line.isStructuralTube) {
      tubesBaseRemovedPen += lineBase;
      tubesScrapRemovedPen += lineScrap;
      return { ...line, suppliedByClient: true };
    }

    basePen += lineBase;
    scrapPen += lineScrap;
    return { ...line, suppliedByClient: false };
  });

  const tubesTotalCostRemovedPen = tubesBaseRemovedPen + tubesScrapRemovedPen;
  const tubesAlmacen1ReferencePen = tubesTotalCostRemovedPen * recargoAlmacen1Pct;
  const tubesAlmacen1CustodyPen = clientSuppliesTubes && keepCustody ? tubesAlmacen1ReferencePen : 0;
  const ownMaterialsAlmacen1Pen = (basePen + scrapPen) * recargoAlmacen1Pct;
  const almacen1Pen = ownMaterialsAlmacen1Pen + tubesAlmacen1CustodyPen;

  return {
    basePen: round2(basePen),
    scrapPen: round2(scrapPen),
    almacen1Pen: round2(almacen1Pen),
    fullExcelBasePen: round2(fullExcelBasePen),
    tubesBaseRemovedPen: round2(tubesBaseRemovedPen),
    tubesScrapRemovedPen: round2(tubesScrapRemovedPen),
    tubesTotalCostRemovedPen: round2(tubesTotalCostRemovedPen),
    tubesAlmacen1CustodyPen: round2(tubesAlmacen1CustodyPen),
    tubesAlmacen1ReferencePen: round2(tubesAlmacen1ReferencePen),
    resolvedBomLines,
  };
}

function getMachineRates(maquinas: EstrumetalMaquina[]) {
  const laser = maquinas.find((m) => m.id === 1 || m.Maquina.toLowerCase().includes('laser'));
  const plegadora = maquinas.find((m) => m.Maquina.toLowerCase().includes('plegadora'));
  const soldadora = maquinas.find((m) => m.Maquina.toLowerCase().includes('mig'));
  const cortadora = maquinas.find((m) => m.Maquina.toLowerCase().includes('cortadora'));

  return {
    laserPos: laser ? laser.Costo_posesion_hora : 30.45,
    laserOp: laser ? laser.Costo_operacion_hora : 32.7,
    plegadoraPos: plegadora ? plegadora.Costo_posesion_hora : 15.8,
    plegadoraOp: plegadora ? plegadora.Costo_operacion_hora : 8.5,
    soldadoraPos: soldadora ? soldadora.Costo_posesion_hora : 3.2,
    soldadoraOp: soldadora ? soldadora.Costo_operacion_hora : 6.1,
    cortadoraPos: cortadora ? cortadora.Costo_posesion_hora : 2.1,
    cortadoraOp: cortadora ? cortadora.Costo_operacion_hora : 4.2,
  };
}

// ============================================================================
// CONTRACT 002-2026-SS (COT 246 · CONFIRMADO · 20 MUEBLES PANADEROS)
// ============================================================================
export function evaluateContrato002Panaderos(
  paramPlanta: EstrumetalParametros,
  paramPintura: CelindiParamPintura,
  maquinas: EstrumetalMaquina[],
  options: PanaderoEvaluationOptions
): PanaderoContractSummary {
  const rates = calculateUnifiedPlantRates(paramPlanta, maquinas);
  const ovenEcon = calculateUnifiedCelindiOvenEconomics(
    paramPintura,
    paramPlanta,
    maquinas,
    options.paintOvenBakesMonthBasis
  );
  const machRates = getMachineRates(maquinas);

  // CRITICAL: Because direct payroll (CHA + HE) is charged explicitly per operator,
  // clean indirects MUST EXCLUDE Planilla_mes (no double payroll!) and machine power!
  const indirectsWithoutPayrollMes =
    rates.fijosLimpiosMes + (paramPlanta.CIF_mes || 0) + (paramPlanta.Oficina_mes || 0);
  const indirectRateCajaWithoutPayrollHh = round2(
    indirectsWithoutPayrollMes / Math.max(1, rates.hhFacturablesMes)
  );
  const plantRentRateHh = round2(
    rates.facility.alquilerPlantaMetalMesPen / Math.max(1, rates.hhFacturablesMes)
  );
  const indirectPlusRentEconomicoHh = round2(
    indirectRateCajaWithoutPayrollHh + plantRentRateHh
  );

  // Operators from user's 002 Excel (D+HE = 8.5h + 1 HE = 9.5h clock)
  const dTorres = 139.23; // 14.28
  const dPena = 150.6375; // 15.45
  const dRodrigo = 124.8; // 12.80
  const dLitano = 153.9525; // 15.79

  // Raw model specs from user's 002 Excel
  const rawModels: Array<{
    id: string;
    name: string;
    qty: number;
    corteDays: number;
    armadoDays: number;
    soldadoDays: number;
    acabadoDays: number;
    garruchasDays: number;
    excelLaserPen: number;
    laserHoursReal: number;
    plegadoraHoursReal: number;
    powderKgPerUnit: number;
    bakesAllocated: number;
    bomLines: PanaderoBomLine[];
  }> = [
    {
      id: '002-granel',
      name: 'Mueble Granel (Cot 246)',
      qty: 12,
      corteDays: 2.0,
      armadoDays: 2.0,
      soldadoDays: 1.5,
      acabadoDays: 2.0, // =1*D8*2
      garruchasDays: 1.2, // =2*D8*12/20
      excelLaserPen: 48.32,
      laserHoursReal: 3.6,
      plegadoraHoursReal: 2.0,
      powderKgPerUnit: 1.15,
      bakesAllocated: 2.4,
      bomLines: [
        { id: '002-g-t1', name: 'Tubo rectangular 2"×1"×1.2mm', qty: 24, unit: 'var', unitPricePen: 30.41, family: 'tubo_perfil' },
        { id: '002-g-t2', name: 'Tubo cuadrado 1"×1.2mm', qty: 24, unit: 'var', unitPricePen: 19.75, family: 'tubo_perfil' },
        { id: '002-g-ga', name: 'Garruchas industriales (4/u)', qty: 48, unit: 'und', unitPricePen: 8.5, family: 'ferreteria' },
      ],
    },
    {
      id: '002-bolleria',
      name: 'Mueble Bollería (Cot 246)',
      qty: 3,
      corteDays: 0.5,
      armadoDays: 0.5,
      soldadoDays: 0.375,
      acabadoDays: 0.5,
      garruchasDays: 0.3,
      excelLaserPen: 48.32,
      laserHoursReal: 1.2,
      plegadoraHoursReal: 0.75,
      powderKgPerUnit: 1.15,
      bakesAllocated: 0.6,
      bomLines: [
        { id: '002-b-t1', name: 'Tubo estructural 1 (6 var)', qty: 6, unit: 'var', unitPricePen: 46.2731, family: 'tubo_perfil' },
        { id: '002-b-t2', name: 'Tubo estructural 2 (6 var)', qty: 6, unit: 'var', unitPricePen: 24.4992, family: 'tubo_perfil' },
        { id: '002-b-pl', name: 'Plancha / accesorios corte (S/ 56.37 + 52.79)', qty: 1, unit: 'lote', unitPricePen: 109.16, family: 'plancha_laser' },
        { id: '002-b-ga', name: 'Garruchas industriales (4/u)', qty: 12, unit: 'und', unitPricePen: 8.5, family: 'ferreteria' },
      ],
    },
    {
      id: '002-empacados',
      name: 'Mueble Pan Empacados (Cot 246)',
      qty: 2,
      corteDays: 0.3333,
      armadoDays: 0.3333,
      soldadoDays: 0.25,
      acabadoDays: 0.3333,
      garruchasDays: 0.2,
      excelLaserPen: 48.32,
      laserHoursReal: 0.8,
      plegadoraHoursReal: 0.5,
      powderKgPerUnit: 0.95,
      bakesAllocated: 0.4,
      bomLines: [
        { id: '002-e-t1', name: 'Tubo estructural 1 (4 var)', qty: 4, unit: 'var', unitPricePen: 46.2731, family: 'tubo_perfil' },
        { id: '002-e-t2', name: 'Tubo estructural 2 (4 var)', qty: 4, unit: 'var', unitPricePen: 24.4992, family: 'tubo_perfil' },
        { id: '002-e-ga', name: 'Garruchas industriales (4/u)', qty: 8, unit: 'und', unitPricePen: 8.5, family: 'ferreteria' },
      ],
    },
    {
      id: '002-baguete',
      name: 'Mueble Pan Baguete (Cot 246)',
      qty: 3,
      corteDays: 0.5,
      armadoDays: 0.5,
      soldadoDays: 0.375,
      acabadoDays: 0.5,
      garruchasDays: 0.3,
      excelLaserPen: 48.32,
      laserHoursReal: 0.9,
      plegadoraHoursReal: 0.5,
      powderKgPerUnit: 0.95,
      bakesAllocated: 0.6,
      bomLines: [
        { id: '002-bg-t1', name: 'Tubo rectangular 2"×1"×1.2mm', qty: 6, unit: 'var', unitPricePen: 30.41, family: 'tubo_perfil' },
        { id: '002-bg-t2', name: 'Tubo cuadrado 1"×1.2mm', qty: 6, unit: 'var', unitPricePen: 19.75, family: 'tubo_perfil' },
        { id: '002-bg-ga', name: 'Garruchas industriales (4/u)', qty: 12, unit: 'und', unitPricePen: 8.5, family: 'ferreteria' },
      ],
    },
  ];

  const tasaMensualCapital = paramPlanta.Tasa_capital_trabajo_mensual ?? 0.02;
  const creditSurchargePct =
    options.applyCreditSurcharge && options.creditDays > 0
      ? (tasaMensualCapital / 30) * options.creditDays +
        ((paramPlanta.Incluir_impacto_detraccion ?? true)
          ? (paramPlanta.Tasa_detraccion_default ?? 0.1) * tasaMensualCapital * 2
          : 0)
      : 0;
  const powderPriceKg = options.powderPricePerKg ?? 26.0;
  const powderScrapPct = paramPlanta.Merma_pintura_polvo ?? 0.12;
  const targetMargin = Math.min(0.8, Math.max(0.05, options.targetMarginPct));

  const supervisionCfg: PanaderoSupervisionConfig = {
    ...DEFAULT_SUPERVISION_002,
    ...(options.supervision || {}),
  };
  const supDailyRate = computeSupervisionDailyRate(
    supervisionCfg.hourlyRatePen,
    supervisionCfg.shiftMode
  );
  const supDedication = Math.min(100, Math.max(0, supervisionCfg.dedicationPct));
  const totalSupervisionMoiPen = supervisionCfg.enabled
    ? round2(supDailyRate * Math.max(0, supervisionCfg.workDays) * (supDedication / 100))
    : 0;

  // Pre-compute total direct HH so Supervision MOI allocates strictly by HH share (without inflating rent/indirects)
  const rawDirectHoursList = rawModels.map((rm) => {
    const directManDays =
      rm.corteDays + rm.armadoDays + rm.soldadoDays + rm.acabadoDays + rm.garruchasDays;
    return round2(directManDays * 9.5 + rm.laserHoursReal);
  });
  const totalDirectHoursAll = rawDirectHoursList.reduce((a, h) => a + h, 0) || 1;

  const models: PanaderoModelComparison[] = rawModels.map((rm, idx) => {
    const shareOf20 = rm.qty / 20;
    const excelLaborPen = round2(
      rm.corteDays * dTorres +
        rm.armadoDays * dPena +
        rm.soldadoDays * dRodrigo +
        rm.acabadoDays * dLitano +
        rm.garruchasDays * dLitano
    );
    const excelConsumablesPen = round2(300.9 * shareOf20);
    const excelLuzPen = round2(6000 * shareOf20 * (6 / 26) * 0.5);
    const excelDesgastesPen = round2(710.16 * shareOf20);
    const excelIndirectosPen = round2(56.03 * 8.5 * 2.5 * 0.5 * (rm.qty / 12));
    const excelAlquilerPen = round2(8000 * (6 / 26) * (1 / 5) * shareOf20);

    const bomEcon = computeBomEconomics(rm.bomLines, paramPlanta, rates.facility.recargoAlmacen1Pct);
    const excelMaterialPen = bomEcon.basePen;

    const excelTotalSinPinturaPen = round2(
      excelLaborPen +
        rm.excelLaserPen +
        excelConsumablesPen +
        excelLuzPen +
        excelDesgastesPen +
        excelIndirectosPen +
        excelAlquilerPen +
        excelMaterialPen
    );

    // Real direct clock hours (9.5h per D+HE man-day) + laser operator hours
    const directHoursTotal = rawDirectHoursList[idx];
    const laserOperatorLaborPen = round2(rm.laserHoursReal * 14.28);
    const correctedLaborPen = round2(excelLaborPen + laserOperatorLaborPen);

    // MOI Supervision assigned to this contract (allocated by direct HH share; does NOT inflate plant rent or indirects)
    const correctedSupervisionMoiPen = round2(
      totalSupervisionMoiPen * (directHoursTotal / totalDirectHoursAll)
    );

    // Real machine possession + operation (Laser + Plegadora + Soldadoras MIG + Cortadora)
    const weldHours = rm.soldadoDays * 9.5 * 0.7;
    const cutHours = rm.corteDays * 9.5 * 0.6;
    const correctedMachinePosesionPen = round2(
      rm.laserHoursReal * machRates.laserPos +
        rm.plegadoraHoursReal * machRates.plegadoraPos +
        weldHours * machRates.soldadoraPos +
        cutHours * machRates.cortadoraPos
    );
    const correctedMachineOperacionPen = round2(
      rm.laserHoursReal * machRates.laserOp +
        rm.plegadoraHoursReal * machRates.plegadoraOp +
        weldHours * machRates.soldadoraOp +
        cutHours * machRates.cortadoraOp
    );

    // Clean Indirects (NO payroll, NO machine power) + Real VES Plant Rent (1,013.86 m²)
    const correctedIndirectsCajaPen = round2(directHoursTotal * indirectRateCajaWithoutPayrollHh);
    const correctedPlantRentPen = round2(directHoursTotal * plantRentRateHh);

    // Celindi Electrostatic Paint (before casters)
    const powderCostPen =
      rm.qty * rm.powderKgPerUnit * (1 + powderScrapPct) * powderPriceKg;
    const paintLaborHh = rm.qty * 0.45; // 27 min/mueble (limpieza, colgado, aplicación, descolgado)
    const paintLaborPen = paintLaborHh * 14.5; // MO directa pintor
    const paintPowderAndLaborPen = options.includePaint
      ? round2(powderCostPen + paintLaborPen)
      : 0;
    const paintOvenCajaPen = options.includePaint
      ? round2(rm.bakesAllocated * ovenEcon.costoCajaPorHorneada)
      : 0;
    const paintOvenRentPen = options.includePaint
      ? round2(rm.bakesAllocated * ovenEcon.alquilerPorHorneada)
      : 0;
    const paintTotalCajaPen = round2(paintPowderAndLaborPen + paintOvenCajaPen);
    const paintTotalEconomicoPen = round2(paintTotalCajaPen + paintOvenRentPen);

    const totalCostCajaPen = round2(
      correctedLaborPen +
        correctedSupervisionMoiPen +
        bomEcon.basePen +
        bomEcon.scrapPen +
        correctedMachinePosesionPen +
        correctedMachineOperacionPen +
        excelConsumablesPen +
        correctedIndirectsCajaPen +
        paintTotalCajaPen
    );

    const totalCostEconomicoPen = round2(
      totalCostCajaPen + bomEcon.almacen1Pen + correctedPlantRentPen + paintOvenRentPen
    );

    const unitCostCajaPen = round2(totalCostCajaPen / rm.qty);
    const unitCostEconomicoPen = round2(totalCostEconomicoPen / rm.qty);
    const activeUnitCost =
      options.costMode === 'caja' ? unitCostCajaPen : unitCostEconomicoPen;

    const unitPriceMarginPen = round2(activeUnitCost / (1 - targetMargin));
    const unitPriceMarkup35Pen = round2(activeUnitCost * 1.35);
    const unitPriceFinalWithCreditPen = round2(
      unitPriceMarginPen * (1 + creditSurchargePct)
    );
    const lotSaleNoIgvPen = round2(unitPriceFinalWithCreditPen * rm.qty);
    const lotSaleWithIgvPen = round2(lotSaleNoIgvPen * 1.18);

    return {
      id: rm.id,
      name: rm.name,
      qty: rm.qty,
      excelLaborPen,
      excelLaserPen: rm.excelLaserPen,
      excelConsumablesPen,
      excelLuzPen,
      excelDesgastesPen,
      excelIndirectosPen,
      excelAlquilerPen,
      excelMaterialPen,
      excelTotalSinPinturaPen,
      excelUnitSinPinturaPen: round2(excelTotalSinPinturaPen / rm.qty),
      directHoursTotal,
      correctedLaborPen,
      correctedSupervisionMoiPen,
      correctedMaterialBasePen: bomEcon.basePen,
      correctedScrapPen: bomEcon.scrapPen,
      correctedAlmacen1Pen: bomEcon.almacen1Pen,
      correctedMachinePosesionPen,
      correctedMachineOperacionPen,
      correctedConsumablesPen: excelConsumablesPen,
      correctedIndirectsCajaPen,
      correctedPlantRentPen,
      paintBakesAllocated: options.includePaint ? rm.bakesAllocated : 0,
      paintPowderAndLaborPen,
      paintOvenCajaPen,
      paintOvenRentPen,
      paintTotalCajaPen,
      paintTotalEconomicoPen,
      totalCostCajaPen,
      unitCostCajaPen,
      totalCostEconomicoPen,
      unitCostEconomicoPen,
      unitPriceMarginPen,
      unitPriceMarkup35Pen,
      creditSurchargePct: Math.round(creditSurchargePct * 10000) / 10000,
      unitPriceFinalWithCreditPen,
      lotSaleNoIgvPen,
      lotSaleWithIgvPen,
      lotProfitCajaPen: round2(lotSaleNoIgvPen - totalCostCajaPen),
      lotProfitEconomicaPen: round2(lotSaleNoIgvPen - totalCostEconomicoPen),
      bomLines: rm.bomLines,
    };
  });

  const excelTotalSinPinturaPen = round2(
    models.reduce((a, m) => a + m.excelTotalSinPinturaPen, 0)
  );
  const correctedTotalCajaPen = round2(
    models.reduce((a, m) => a + m.totalCostCajaPen, 0)
  );
  const correctedTotalEconomicoPen = round2(
    models.reduce((a, m) => a + m.totalCostEconomicoPen, 0)
  );
  const totalPaintCajaPen = round2(
    models.reduce((a, m) => a + m.paintTotalCajaPen, 0)
  );
  const totalPaintEconomicoPen = round2(
    models.reduce((a, m) => a + m.paintTotalEconomicoPen, 0)
  );
  const totalSaleNoIgvPen = round2(
    models.reduce((a, m) => a + m.lotSaleNoIgvPen, 0)
  );
  const totalExcelAlquiler = round2(models.reduce((a, m) => a + m.excelAlquilerPen, 0));
  const totalCorrectedRent = round2(
    models.reduce((a, m) => a + m.correctedPlantRentPen + m.correctedAlmacen1Pen + m.paintOvenRentPen, 0)
  );
  const totalExcelLuzDesg = round2(
    models.reduce((a, m) => a + m.excelLuzPen + m.excelDesgastesPen + m.excelLaserPen, 0)
  );
  const totalCorrectedMachines = round2(
    models.reduce((a, m) => a + m.correctedMachinePosesionPen + m.correctedMachineOperacionPen, 0)
  );

  const auditFindings: PanaderoAuditFinding[] = [
    {
      id: '002-f1',
      severity: 'critico',
      column: 'Alquiler Local (S/ 8,000 × 1/5)',
      excelOriginalPen: totalExcelAlquiler,
      correctedPen: totalCorrectedRent,
      deltaPen: round2(totalCorrectedRent - totalExcelAlquiler),
      title: 'Subvaluación severa del inmueble VES (1,403.86 m²)',
      explanation:
        'El Excel 002 valoró todo el terreno en S/ 8,000/mes y cargó solo 1/5 (S/ 369.23). Con 1,403.86 m² a S/ 22/m² (Almacén 1 +8% + Planta Metal 1,013.86 m² + Zona Pintura 150 m²), el costo real de oportunidad del lote es significativamente mayor.',
    },
    {
      id: '002-f2',
      severity: 'alto',
      column: 'Láser (S/ 48.32 fijo × fila)',
      excelOriginalPen: round2(48.32 * 4),
      correctedPen: round2(6.5 * (machRates.laserPos + machRates.laserOp)),
      deltaPen: round2(6.5 * (machRates.laserPos + machRates.laserOp) - 48.32 * 4),
      title: 'Prorrateo igualitario del Láser entre 12 muebles y 2 muebles',
      explanation:
        'Se repitió S/ 48.32 idéntico para Granel (12 u) y Empacados (2 u), distorsionando el costo unitario 6× y usando S/ 56.83/h en vez de S/ 63.15/h (Posesión + Operación al 60% encendido).',
    },
    {
      id: '002-f3',
      severity: 'alto',
      column: 'Luz + Desgastes + Indirectos',
      excelOriginalPen: totalExcelLuzDesg,
      correctedPen: totalCorrectedMachines,
      deltaPen: round2(totalCorrectedMachines - totalExcelLuzDesg),
      title: 'Mezcla de recibo BT4 con desgastes globales (sin Posesión real)',
      explanation:
        'Se cobró luz aparte (S/ 692) mientras Fijos_mes ya traía electricidad, y los indirectos usaron 2.5 días × 0.5 en vez de las ~143 HH reales del proyecto.',
    },
    {
      id: '002-f4',
      severity: 'medio',
      column: 'Pintura Celindi + Merma',
      excelOriginalPen: 0,
      correctedPen: totalPaintEconomicoPen,
      deltaPen: totalPaintEconomicoPen,
      title: 'Pintura electrostática (4 horneadas) y merma diferenciada fuera del cuadro',
      explanation:
        'La pintura va antes de instalar las garruchas (Vie 27/11 → Sáb 28/11). Ahora se integra con polvo poliéster, MO, horno Celindi y merma real (8% tubos, 15% plancha).',
    },
    ...(supervisionCfg.enabled
      ? [
          {
            id: '002-f5',
            severity: 'alto' as const,
            column: `Supervisión MOI (${supervisionCfg.supervisorName})`,
            excelOriginalPen: 0,
            correctedPen: totalSupervisionMoiPen,
            deltaPen: totalSupervisionMoiPen,
            title: `Supervisión de planta MOI asignada al pedido (${supervisionCfg.workDays}d · ${supDedication}% dedicación · S/ ${supDailyRate.toFixed(2)}/d)`,
            explanation:
              'Aunque el supervisor no transforma directamente el acero (contablemente es MOI / CIF de Orden, no MOD), Mejía Capiso Alexander pertenece a Planilla_mes de planta (CHA S/ 12.80/h, NO está en Oficina_mes). Como los Indirectos Limpios (S/ 6.60/HH) excluyen toda Planilla_mes, incluir su sueldo aquí NO duplica planilla y evita que quede sin cobrar. Se prorratea por HH directas sin inflar alquiler VES.',
          },
        ]
      : []),
  ];

  const supervisionSummary: PanaderoSupervisionSummary = {
    ...supervisionCfg,
    dedicationPct: supDedication,
    dailyRatePen: supDailyRate,
    totalMoiPen: totalSupervisionMoiPen,
    perUnitAvgPen: round2(totalSupervisionMoiPen / 20),
  };

  return {
    contractId: '002-2026-SS',
    title: 'Contrato Marco 002-2026-SS (Cot 246 · Muebles Panaderos)',
    statusLabel: 'Confirmado · Producción Vie 20/11 → Sáb 28/11',
    scheduleWindow: 'Vie 20/11 → Sáb 28/11 mediodía (7.0 días laborables)',
    totalUnits: 20,
    totalDirectHours: round2(models.reduce((a, m) => a + m.directHoursTotal, 0)),
    totalPaintBakes: options.includePaint ? 4 : 0,
    shiftFormulaLabel: 'D+HE = 8.5h + 1 HE (125%) · 9.5h reloj/día',
    indirectRateCajaWithoutPayrollHh,
    plantRentRateHh,
    indirectPlusRentEconomicoHh,
    supervision: supervisionSummary,
    totalSupervisionMoiPen,
    models,
    excelTotalSinPinturaPen,
    correctedTotalCajaPen,
    correctedTotalEconomicoPen,
    totalPaintCajaPen,
    totalPaintEconomicoPen,
    totalSaleNoIgvPen,
    totalSaleWithIgvPen: round2(totalSaleNoIgvPen * 1.18),
    totalProfitCajaPen: round2(totalSaleNoIgvPen - correctedTotalCajaPen),
    totalProfitEconomicaPen: round2(totalSaleNoIgvPen - correctedTotalEconomicoPen),
    auditFindings,
  };
}

// ============================================================================
// CONTRACT 003-2026-SS (PROPUESTA PENDIENTE · 108 MUEBLES: 81 GRANEL HB + 27 BAGUETTE HB)
// ============================================================================
export function evaluateContrato003Panaderos(
  paramPlanta: EstrumetalParametros,
  paramPintura: CelindiParamPintura,
  maquinas: EstrumetalMaquina[],
  options: PanaderoEvaluationOptions
): PanaderoContractSummary {
  const expressCfg: Contrato003ExpressConfig = {
    ...DEFAULT_EXPRESS_003_CONFIG,
    ...(options.expressConfig || {}),
  };
  const clientTubesCfg: Contrato003ClientTubesConfig = {
    ...DEFAULT_CLIENT_TUBES_003_CONFIG,
    ...(options.clientTubes || {}),
    profitRetentionPct: Math.min(
      100,
      Math.max(
        0,
        options.clientTubes?.profitRetentionPct ?? DEFAULT_CLIENT_TUBES_003_CONFIG.profitRetentionPct
      )
    ),
  };
  const isPlanB = expressCfg.planMode === 'plan_b_10dic';

  const rates = calculateUnifiedPlantRates(paramPlanta, maquinas);
  const ovenEcon = calculateUnifiedCelindiOvenEconomics(
    paramPintura,
    paramPlanta,
    maquinas,
    options.paintOvenBakesMonthBasis
  );
  const machRates = getMachineRates(maquinas);

  const indirectsWithoutPayrollMes =
    rates.fijosLimpiosMes + (paramPlanta.CIF_mes || 0) + (paramPlanta.Oficina_mes || 0);
  const indirectRateCajaWithoutPayrollHh = round2(
    indirectsWithoutPayrollMes / Math.max(1, rates.hhFacturablesMes)
  );
  const plantRentRateHh = round2(
    rates.facility.alquilerPlantaMetalMesPen / Math.max(1, rates.hhFacturablesMes)
  );
  const indirectPlusRentEconomicoHh = round2(
    indirectRateCajaWithoutPayrollHh + plantRentRateHh
  );

  // Operators from user's 003 Excel:
  // Plan A -> D+THE (8.5h + 2 HE 125% + 1 THE 135% = 11.5h clock / 12.35h eq)
  // Plan B (Armado/F.PM/Soldado) -> D+5HE (8.5h + 2 HE 125% + 3 THE 135% = 13.5h clock / 15.05h eq)
  const chaTorres = 14.28;
  const chaPena = 15.45;
  const chaRodrigo = 14.0;
  const chaLitano = 15.79;
  const chaHRodrigo = 12.8;

  const fTorres = 176.358; // F5 (3HE)
  const fPena = 190.8075; // F6 (3HE)
  const fRodrigo = 172.9; // F7 (3HE)
  const fLitano = 195.0065; // F8 (3HE)
  const fHRodrigo = 158.08; // F9 (3HE)

  const d5Pena = computeShift5HeDailyRate(chaPena); // 232.52
  const d5Rodrigo = computeShift5HeDailyRate(chaRodrigo); // 210.70
  const d5Litano = computeShift5HeDailyRate(chaLitano); // 237.64

  const fatiguePenaltyPct = Math.min(35, Math.max(0, expressCfg.fatiguePenaltyPct));
  const effFactor = isPlanB ? Math.max(0.5, 1 - fatiguePenaltyPct / 100) : 1;
  const effectiveHhPer13_5Day = 13.5 * effFactor; // 12.15 productive HH/day at -10% fatigue
  const nightAllowanceRate = Math.max(0, expressCfg.nightAllowancePerManDayPen);

  const rawModels: Array<{
    id: string;
    name: string;
    qty: number;
    excelLaborPen: number;
    nonArmSoldLaborPen: number;
    armSoldPlanALaborPen: number;
    armSoldProductiveHhByOp: Array<{ cha: number; d5Rate: number; productiveHh: number }>;
    nonArmSoldManDays: number;
    armSoldPlanAManDays: number;
    directManDays: number;
    excelLaserPen: number;
    excelConsumablesPen: number;
    excelLuzPen: number;
    excelDesgastesPen: number;
    excelIndirectosPen: number;
    laserHoursReal: number;
    plegadoraHoursReal: number;
    weldManDays: number;
    cutManDays: number;
    powderKgPerUnit: number;
    bakesAllocated: number;
    bomLines: PanaderoBomLine[];
  }> = [
    {
      id: '003-granel-hb',
      name: 'Mueble Panadería - Granel HB',
      qty: 81,
      // =5*F5 + 5*F6*2 + F6*2 + 2*4*F7 + 3*F8 + F8*1
      excelLaborPen: round2(
        5 * fTorres + 10 * fPena + 2 * fPena + 8 * fRodrigo + 3 * fLitano + 1 * fLitano
      ),
      nonArmSoldLaborPen: round2(5 * fTorres + 3 * fLitano + 1 * fLitano),
      armSoldPlanALaborPen: round2(12 * fPena + 8 * fRodrigo),
      armSoldProductiveHhByOp: [
        { cha: chaPena, d5Rate: d5Pena, productiveHh: 12 * 11.5 }, // Armado (10d) + F.PM (2d) = 138 HH
        { cha: chaRodrigo, d5Rate: d5Rodrigo, productiveHh: 8 * 11.5 }, // Soldado (8d) = 92 HH
      ],
      nonArmSoldManDays: 9.0, // Corte 5 + Acabado 3 + Ins.G 1
      armSoldPlanAManDays: 20.0, // Armado 10 + F.PM 2 + Soldado 8 -> 230 productive HH
      directManDays: 29.0,
      excelLaserPen: 2000.0,
      excelConsumablesPen: round2(6 * 200.6), // 1,203.60
      excelLuzPen: round2(6000 * (26 / 26) * (6 / 12)), // 3,000.00 (inflado!)
      excelDesgastesPen: 4000.0, // a ojo!
      excelIndirectosPen: round2((56.03 * 8.5 * 20 * 7) / 12), // 5,556.31
      laserHoursReal: 32.0, // 41 planchas 1.5mm + 3 planchas 3mm en Láser Juggernaut
      plegadoraHoursReal: 18.0, // Plegado bandejas/puertas 41 planchas
      weldManDays: 8.0,
      cutManDays: 5.0,
      powderKgPerUnit: 1.25, // Estructura + planchas/bandejas 1.5mm
      bakesAllocated: 14, // ~5.8 muebles/horneada en horno 6m
      bomLines: [
        { id: '003-g-t1', name: 'Tubo rectangular 2"×1"×1.2mm', qty: 162, unit: 'var', unitPricePen: 30.4199, family: 'tubo_perfil', isStructuralTube: true },
        { id: '003-g-t2', name: 'Tubo cuadrado 1"×1.2mm', qty: 81, unit: 'var', unitPricePen: 19.7324, family: 'tubo_perfil', isStructuralTube: true },
        { id: '003-g-ang', name: 'Ángulo de 5/8×1/8', qty: 11, unit: 'var', unitPricePen: 25.0, family: 'tubo_perfil' },
        { id: '003-g-bis', name: 'Bisagra Piano', qty: 155, unit: 'und', unitPricePen: 12.0, family: 'ferreteria' },
        { id: '003-g-p3', name: 'Plancha de 3mm', qty: 3, unit: 'pln', unitPricePen: 212.0637, family: 'plancha_laser' },
        { id: '003-g-p15', name: 'Plancha 1.5mm', qty: 41, unit: 'pln', unitPricePen: 51.912, family: 'plancha_laser' },
        { id: '003-g-al', name: 'Alambre 1/4', qty: 55, unit: 'var', unitPricePen: 7.0, family: 'alambre' },
        { id: '003-g-gar', name: 'Garruchas (=81×4+5 repuesto)', qty: 329, unit: 'und', unitPricePen: 8.5, family: 'ferreteria_exacta', alreadyIncludesSpare: true },
      ],
    },
    {
      id: '003-baguette-hb',
      name: 'Mueble Panadería Empacados - Baguette HB',
      qty: 27,
      // =2*F6 + 3*F7*2 + 2*2*F8 + 1*F9 + F9*0.5
      excelLaborPen: round2(
        2 * fPena + 6 * fRodrigo + 4 * fLitano + 1 * fHRodrigo + 0.5 * fHRodrigo
      ),
      nonArmSoldLaborPen: round2(2 * fPena + 1 * fHRodrigo + 0.5 * fHRodrigo),
      armSoldPlanALaborPen: round2(6 * fRodrigo + 4 * fLitano),
      armSoldProductiveHhByOp: [
        { cha: chaRodrigo, d5Rate: d5Rodrigo, productiveHh: 6 * 11.5 }, // Armado (6d) = 69 HH
        { cha: chaLitano, d5Rate: d5Litano, productiveHh: 4 * 11.5 }, // Soldado (4d) = 46 HH
      ],
      nonArmSoldManDays: 3.5, // Corte 2 + Acabado 1 + Ins.G 0.5
      armSoldPlanAManDays: 10.0, // Armado 6 + Soldado 4 -> 115 productive HH
      directManDays: 13.5,
      excelLaserPen: round2(0.4 * 50 * 7.5), // 150.00
      excelConsumablesPen: round2(2 * 200.6), // 401.20
      excelLuzPen: round2(6000 * (10 / 26) * (6 / 12)), // 1,153.85
      excelDesgastesPen: 1000.0,
      excelIndirectosPen: round2((56.03 * 8.5 * 10 * 6) / 12), // 2,381.28
      laserHoursReal: 4.5, // 0.5 plancha 3mm + soportes
      plegadoraHoursReal: 3.0,
      weldManDays: 4.0,
      cutManDays: 2.0,
      powderKgPerUnit: 0.95,
      bakesAllocated: 4, // ~6.75 muebles/horneada
      bomLines: [
        { id: '003-b-t1', name: 'Tubo rectangular 2"×1"×1.2mm', qty: 54, unit: 'var', unitPricePen: 30.4199, family: 'tubo_perfil', isStructuralTube: true },
        { id: '003-b-t2', name: 'Tubo cuadrado 1"×1.2mm', qty: 27, unit: 'var', unitPricePen: 19.7324, family: 'tubo_perfil', isStructuralTube: true },
        { id: '003-b-ang', name: 'Ángulo de 5/8×1/8', qty: 4, unit: 'var', unitPricePen: 25.0, family: 'tubo_perfil' },
        { id: '003-b-pla', name: 'Platina de 3/4×1/8', qty: 12, unit: 'var', unitPricePen: 12.01, family: 'tubo_perfil' },
        { id: '003-b-p3', name: 'Plancha de 3mm', qty: 0.5, unit: 'pln', unitPricePen: 212.0637, family: 'plancha_laser' },
        { id: '003-b-gar', name: 'Garruchas (=27×4+2 repuesto)', qty: 110, unit: 'und', unitPricePen: 8.5, family: 'ferreteria_exacta', alreadyIncludesSpare: true },
      ],
    },
  ];

  const tasaMensualCapital = paramPlanta.Tasa_capital_trabajo_mensual ?? 0.02;
  const creditSurchargePct =
    options.applyCreditSurcharge && options.creditDays > 0
      ? (tasaMensualCapital / 30) * options.creditDays +
        ((paramPlanta.Incluir_impacto_detraccion ?? true)
          ? (paramPlanta.Tasa_detraccion_default ?? 0.1) * tasaMensualCapital * 2
          : 0)
      : 0;
  const powderPriceKg = options.powderPricePerKg ?? 26.0;
  const powderScrapPct = paramPlanta.Merma_pintura_polvo ?? 0.12;
  const targetMargin = Math.min(0.8, Math.max(0.05, options.targetMarginPct));

  const defaultSupDaysForMode = isPlanB ? 14.0 : DEFAULT_SUPERVISION_003.workDays;
  const supervisionCfg: PanaderoSupervisionConfig = {
    ...DEFAULT_SUPERVISION_003,
    workDays: defaultSupDaysForMode,
    ...(options.supervision || {}),
  };
  const supDailyRate = computeSupervisionDailyRate(
    supervisionCfg.hourlyRatePen,
    supervisionCfg.shiftMode
  );
  const supDedication = Math.min(100, Math.max(0, supervisionCfg.dedicationPct));
  const totalSupervisionMoiPen = supervisionCfg.enabled
    ? round2(supDailyRate * Math.max(0, supervisionCfg.workDays) * (supDedication / 100))
    : 0;

  // Per-model direct clock hours & Armado/Soldado 5HE man-days (accounting for fatigue in Plan B)
  const perModelShiftMetrics = rawModels.map((rm) => {
    const armSoldProdHh = rm.armSoldPlanAManDays * 11.5; // 230 Granel, 115 Baguette
    const armSoldClockHh = isPlanB ? round2(armSoldProdHh / effFactor) : armSoldProdHh;
    const armSoldManDays13_5h = isPlanB ? armSoldClockHh / 13.5 : 0;
    const armSoldLaborPen = isPlanB
      ? round2(
          rm.armSoldProductiveHhByOp.reduce(
            (sum, op) => sum + (op.productiveHh / effectiveHhPer13_5Day) * op.d5Rate,
            0
          )
        )
      : rm.armSoldPlanALaborPen;
    const nonArmSoldHh = rm.nonArmSoldManDays * 11.5;
    const directHoursTotal = round2(nonArmSoldHh + armSoldClockHh + rm.laserHoursReal);
    const nightAllowanceModelPen = isPlanB
      ? round2(armSoldManDays13_5h * nightAllowanceRate)
      : 0;
    return {
      armSoldProdHh,
      armSoldClockHh,
      armSoldManDays13_5h,
      armSoldLaborPen,
      directHoursTotal,
      nightAllowanceModelPen,
    };
  });

  const totalDirectHoursAll =
    perModelShiftMetrics.reduce((a, m) => a + m.directHoursTotal, 0) || 1;

  // Plan B Holiday Surcharges for Dec 08 & Dec 09 (DL 713 Art. 9: +2x ordinary 8.5h day per holiday without substitute rest)
  const holidaySupTriplePen =
    isPlanB && expressCfg.holidayPolicy !== 'todos_movido' && supervisionCfg.enabled
      ? round2(2 * 2 * 8.5 * supervisionCfg.hourlyRatePen * (supDedication / 100))
      : 0;
  // Acabado/Garruchas active on holidays: Litano (08/12 & 09/12 = 2d) + H. Rodrigo (09/12 = 1d)
  const holidayAcabadoTriplePen =
    isPlanB && expressCfg.holidayPolicy !== 'todos_movido'
      ? round2((2 * chaLitano + 1 * chaHRodrigo) * 8.5 * 2)
      : 0;
  // Pintor Celindi (CHA 14.50) active on 08/12 & 09/12 to finish 18 bakes before casters
  const holidayPintorTriplePen =
    isPlanB && expressCfg.holidayPolicy !== 'todos_movido' && options.includePaint
      ? round2(2 * 2 * 8.5 * 14.5)
      : 0;
  const holidaySurchargeRestoPen = round2(
    holidaySupTriplePen + holidayAcabadoTriplePen + holidayPintorTriplePen
  );

  // Armado/Soldado (Eslander + Rodrigo) working 08/12 & 09/12
  const holidaySurchargeArmSoldPen =
    isPlanB && expressCfg.holidayPolicy === 'todos_triple'
      ? round2(2 * 2 * 8.5 * (chaPena + chaRodrigo))
      : 0;

  // Deferred holiday rest liability (1x ordinary 8.5h day per moved holiday — informative economic note)
  const deferredHolidayLiabilityPen = !isPlanB
    ? 0
    : expressCfg.holidayPolicy === 'todos_triple'
    ? 0
    : expressCfg.holidayPolicy === 'arm_sold_movido_resto_triple'
    ? round2(2 * 8.5 * (chaPena + chaRodrigo))
    : round2(
        2 * 8.5 * (chaPena + chaRodrigo) +
          (supervisionCfg.enabled ? 2 * 8.5 * supervisionCfg.hourlyRatePen * (supDedication / 100) : 0) +
          (2 * chaLitano + 1 * chaHRodrigo) * 8.5 +
          (options.includePaint ? 2 * 8.5 * 14.5 : 0)
      );

  const totalHolidaySurchargePen = round2(
    holidaySurchargeRestoPen + holidaySurchargeArmSoldPen
  );

  let totalTubesBaseRemovedPen = 0;
  let totalTubesScrapRemovedPen = 0;
  let totalTubesAlmacen1CustodyPen = 0;
  let totalOriginalTubeProfitPen = 0;
  let totalRetainedTubeProfitPen = 0;

  const models: PanaderoModelComparison[] = rawModels.map((rm, idx) => {
    const bomEcon = computeBomEconomics(
      rm.bomLines,
      paramPlanta,
      rates.facility.recargoAlmacen1Pct,
      clientTubesCfg
    );
    const excelMaterialPen = bomEcon.fullExcelBasePen;
    const sm = perModelShiftMetrics[idx];

    const excelTotalSinPinturaPen = round2(
      rm.excelLaborPen +
        rm.excelLaserPen +
        rm.excelConsumablesPen +
        rm.excelLuzPen +
        rm.excelDesgastesPen +
        rm.excelIndirectosPen +
        excelMaterialPen
    );

    const directHoursTotal = sm.directHoursTotal;
    const hhShare = directHoursTotal / totalDirectHoursAll;
    const laserOperatorLaborPen = round2(rm.laserHoursReal * chaTorres);
    const correctedLaborPen = round2(
      rm.nonArmSoldLaborPen + sm.armSoldLaborPen + laserOperatorLaborPen
    );
    const correctedSupervisionMoiPen = round2(totalSupervisionMoiPen * hhShare);
    const modelHolidayExtraPen = round2(totalHolidaySurchargePen * hhShare);
    const correctedExpressExtraCajaPen = isPlanB
      ? round2(sm.nightAllowanceModelPen + modelHolidayExtraPen)
      : 0;

    // Real machine Costo de Posesión + Costo de Operación (eliminates Luz S/ 4,154 + Desgastes S/ 5,000 a ojo!)
    const weldHours = rm.weldManDays * 11.5 * 0.65;
    const cutHours = rm.cutManDays * 11.5 * 0.6;
    const correctedMachinePosesionPen = round2(
      rm.laserHoursReal * machRates.laserPos +
        rm.plegadoraHoursReal * machRates.plegadoraPos +
        weldHours * machRates.soldadoraPos +
        cutHours * machRates.cortadoraPos
    );
    const correctedMachineOperacionPen = round2(
      rm.laserHoursReal * machRates.laserOp +
        rm.plegadoraHoursReal * machRates.plegadoraOp +
        weldHours * machRates.soldadoraOp +
        cutHours * machRates.cortadoraOp
    );

    // Clean Indirects (NO double payroll, NO machine electricity) + Real VES Planta Metal Rent
    const correctedIndirectsCajaPen = round2(directHoursTotal * indirectRateCajaWithoutPayrollHh);
    const correctedPlantRentPen = round2(directHoursTotal * plantRentRateHh);

    // Celindi Electrostatic Paint (18 bakes total, BEFORE casters)
    const powderCostPen =
      rm.qty * rm.powderKgPerUnit * (1 + powderScrapPct) * powderPriceKg;
    const paintLaborHh = rm.qty * 0.45;
    const paintLaborPen = paintLaborHh * 14.5;
    const paintPowderAndLaborPen = options.includePaint
      ? round2(powderCostPen + paintLaborPen)
      : 0;
    const paintOvenCajaPen = options.includePaint
      ? round2(rm.bakesAllocated * ovenEcon.costoCajaPorHorneada)
      : 0;
    const paintOvenRentPen = options.includePaint
      ? round2(rm.bakesAllocated * ovenEcon.alquilerPorHorneada)
      : 0;
    const paintTotalCajaPen = round2(paintPowderAndLaborPen + paintOvenCajaPen);
    const paintTotalEconomicoPen = round2(paintTotalCajaPen + paintOvenRentPen);

    const totalCostCajaPen = round2(
      correctedLaborPen +
        correctedSupervisionMoiPen +
        correctedExpressExtraCajaPen +
        bomEcon.basePen +
        bomEcon.scrapPen +
        correctedMachinePosesionPen +
        correctedMachineOperacionPen +
        rm.excelConsumablesPen +
        correctedIndirectsCajaPen +
        paintTotalCajaPen
    );

    const totalCostEconomicoPen = round2(
      totalCostCajaPen + bomEcon.almacen1Pen + correctedPlantRentPen + paintOvenRentPen
    );

    const unitCostCajaPen = round2(totalCostCajaPen / rm.qty);
    const unitCostEconomicoPen = round2(totalCostEconomicoPen / rm.qty);
    const activeUnitCost =
      options.costMode === 'caja' ? unitCostCajaPen : unitCostEconomicoPen;

    // Client-supplied structural tubes profit retention adjustment:
    // Removes tube purchase + 6% scrap from cost base (keeping 8% Almacen 1 custody if enabled),
    // and retains `profitRetentionPct`% of the profit that those tubes originally generated.
    const tubesCostRemovedForActiveMode = clientTubesCfg.enabled
      ? clientTubesCfg.keepAlmacen1Custody
        ? bomEcon.tubesTotalCostRemovedPen
        : options.costMode === 'economico'
        ? round2(bomEcon.tubesTotalCostRemovedPen + bomEcon.tubesAlmacen1ReferencePen)
        : bomEcon.tubesTotalCostRemovedPen
      : 0;

    const originalTubeProfitModelPen =
      tubesCostRemovedForActiveMode > 0
        ? round2(tubesCostRemovedForActiveMode * (targetMargin / (1 - targetMargin)))
        : 0;
    const retentionFraction = clientTubesCfg.profitRetentionPct / 100;
    const retainedTubeProfitModelPen = round2(originalTubeProfitModelPen * retentionFraction);
    const unitRetainedTubeProfitPen = round2(retainedTubeProfitModelPen / rm.qty);

    totalTubesBaseRemovedPen += bomEcon.tubesBaseRemovedPen;
    totalTubesScrapRemovedPen += bomEcon.tubesScrapRemovedPen;
    totalTubesAlmacen1CustodyPen += bomEcon.tubesAlmacen1CustodyPen;
    totalOriginalTubeProfitPen += originalTubeProfitModelPen;
    totalRetainedTubeProfitPen += retainedTubeProfitModelPen;

    const unitPriceMarginPen = round2(
      activeUnitCost / (1 - targetMargin) + unitRetainedTubeProfitPen
    );
    const unitPriceMarkup35Pen = round2(activeUnitCost * 1.35 + unitRetainedTubeProfitPen);
    const unitPriceFinalWithCreditPen = round2(
      unitPriceMarginPen * (1 + creditSurchargePct)
    );
    const lotSaleNoIgvPen = round2(unitPriceFinalWithCreditPen * rm.qty);
    const lotSaleWithIgvPen = round2(lotSaleNoIgvPen * 1.18);

    return {
      id: rm.id,
      name: rm.name,
      qty: rm.qty,
      excelLaborPen: rm.excelLaborPen,
      excelLaserPen: rm.excelLaserPen,
      excelConsumablesPen: rm.excelConsumablesPen,
      excelLuzPen: rm.excelLuzPen,
      excelDesgastesPen: rm.excelDesgastesPen,
      excelIndirectosPen: rm.excelIndirectosPen,
      excelAlquilerPen: 0,
      excelMaterialPen,
      excelTotalSinPinturaPen,
      excelUnitSinPinturaPen: round2(excelTotalSinPinturaPen / rm.qty),
      directHoursTotal,
      correctedLaborPen,
      correctedSupervisionMoiPen,
      correctedExpressExtraCajaPen,
      correctedMaterialBasePen: bomEcon.basePen,
      correctedScrapPen: bomEcon.scrapPen,
      correctedAlmacen1Pen: bomEcon.almacen1Pen,
      correctedMachinePosesionPen,
      correctedMachineOperacionPen,
      correctedConsumablesPen: rm.excelConsumablesPen,
      correctedIndirectsCajaPen,
      correctedPlantRentPen,
      paintBakesAllocated: options.includePaint ? rm.bakesAllocated : 0,
      paintPowderAndLaborPen,
      paintOvenCajaPen,
      paintOvenRentPen,
      paintTotalCajaPen,
      paintTotalEconomicoPen,
      totalCostCajaPen,
      unitCostCajaPen,
      totalCostEconomicoPen,
      unitCostEconomicoPen,
      unitPriceMarginPen,
      unitPriceMarkup35Pen,
      creditSurchargePct: Math.round(creditSurchargePct * 10000) / 10000,
      unitPriceFinalWithCreditPen,
      lotSaleNoIgvPen,
      lotSaleWithIgvPen,
      lotProfitCajaPen: round2(lotSaleNoIgvPen - totalCostCajaPen),
      lotProfitEconomicaPen: round2(lotSaleNoIgvPen - totalCostEconomicoPen),
      clientTubesCostRemovedPen: clientTubesCfg.enabled ? bomEcon.tubesTotalCostRemovedPen : 0,
      clientTubesCustodyAlmacen1Pen: clientTubesCfg.enabled ? bomEcon.tubesAlmacen1CustodyPen : 0,
      clientTubesProfitRetentionPen: clientTubesCfg.enabled ? retainedTubeProfitModelPen : 0,
      clientTubesUnitRetentionPen: clientTubesCfg.enabled ? unitRetainedTubeProfitPen : 0,
      bomLines: bomEcon.resolvedBomLines,
    };
  });

  const excelTotalSinPinturaPen = round2(
    models.reduce((a, m) => a + m.excelTotalSinPinturaPen, 0)
  );
  const correctedTotalCajaPen = round2(
    models.reduce((a, m) => a + m.totalCostCajaPen, 0)
  );
  const correctedTotalEconomicoPen = round2(
    models.reduce((a, m) => a + m.totalCostEconomicoPen, 0)
  );
  const totalPaintCajaPen = round2(
    models.reduce((a, m) => a + m.paintTotalCajaPen, 0)
  );
  const totalPaintEconomicoPen = round2(
    models.reduce((a, m) => a + m.paintTotalEconomicoPen, 0)
  );
  const totalSaleNoIgvPen = round2(
    models.reduce((a, m) => a + m.lotSaleNoIgvPen, 0)
  );
  const totalDirectHours = round2(models.reduce((a, m) => a + m.directHoursTotal, 0));

  const excelLuzDesgLaser = round2(
    models.reduce((a, m) => a + m.excelLuzPen + m.excelDesgastesPen + m.excelLaserPen, 0)
  );
  const correctedMachinesTotal = round2(
    models.reduce((a, m) => a + m.correctedMachinePosesionPen + m.correctedMachineOperacionPen, 0)
  );
  const excelIndirectosTotal = round2(models.reduce((a, m) => a + m.excelIndirectosPen, 0));
  const correctedIndPlusRent = round2(
    models.reduce((a, m) => a + m.correctedIndirectsCajaPen + m.correctedPlantRentPen, 0)
  );
  const correctedScrapAlmacen = round2(
    models.reduce((a, m) => a + m.correctedScrapPen + m.correctedAlmacen1Pen, 0)
  );

  // Build side-by-side comparison vs Plan A when in Plan B (skip in auxiliary sub-calls)
  let expressComparison: ExpressPlanComparison | undefined;
  if (isPlanB && !options._skipAuxiliaryComparisons) {
    const planABaseline = evaluateContrato003Panaderos(paramPlanta, paramPintura, maquinas, {
      ...options,
      _skipAuxiliaryComparisons: true,
      supervision: {
        ...supervisionCfg,
        workDays: DEFAULT_SUPERVISION_003.workDays,
      },
      expressConfig: {
        ...expressCfg,
        planMode: 'plan_a_23dic',
      },
    });

    const totalNightAllowancePen = round2(
      perModelShiftMetrics.reduce((a, m) => a + m.nightAllowanceModelPen, 0)
    );
    const totalArmSoldProdHh = round2(
      perModelShiftMetrics.reduce((a, m) => a + m.armSoldProdHh, 0)
    );
    const totalArmSoldClockHh = round2(
      perModelShiftMetrics.reduce((a, m) => a + m.armSoldClockHh, 0)
    );
    const totalArmSoldManDays13_5h = round2(
      perModelShiftMetrics.reduce((a, m) => a + m.armSoldManDays13_5h, 0)
    );

    const labor5HeAndFatigueDeltaPen = round2(
      models.reduce((a, m) => a + m.correctedLaborPen, 0) -
        planABaseline.models.reduce((a, m) => a + m.correctedLaborPen, 0)
    );
    const supervisionDaysDeltaPen = round2(
      totalSupervisionMoiPen - planABaseline.totalSupervisionMoiPen
    );
    const fatigueIndirectsCajaDeltaPen = round2(
      models.reduce((a, m) => a + m.correctedIndirectsCajaPen, 0) -
        planABaseline.models.reduce((a, m) => a + m.correctedIndirectsCajaPen, 0)
    );
    const fatigueVesRentDeltaPen = round2(
      models.reduce((a, m) => a + m.correctedPlantRentPen, 0) -
        planABaseline.models.reduce((a, m) => a + m.correctedPlantRentPen, 0)
    );

    const deltaCajaPen = round2(correctedTotalCajaPen - planABaseline.correctedTotalCajaPen);
    const deltaEconPen = round2(
      correctedTotalEconomicoPen - planABaseline.correctedTotalEconomicoPen
    );
    const deltaSaleNoIgvPen = round2(totalSaleNoIgvPen - planABaseline.totalSaleNoIgvPen);
    const deltaSaleWithIgvPen = round2(
      round2(totalSaleNoIgvPen * 1.18) - planABaseline.totalSaleWithIgvPen
    );

    const availableWorkDaysWindow = 9.5; // Sáb 28/11 tarde (0.5) + Lun 30/11..Mié 09/12 (9d incl. Sáb 05/12, 08/12, 09/12)
    const crewCount = expressCfg.crewMode === 'paralelo_3_ops' ? 3 : 2;
    const availableProductiveHh = round2(crewCount * availableWorkDaysWindow * effectiveHhPer13_5Day);
    const hhGap = round2(availableProductiveHh - totalArmSoldProdHh);
    const isFeasibleForDec10 = hhGap >= -2;

    expressComparison = {
      expressConfig: expressCfg,
      planA: {
        scheduleWindow: planABaseline.scheduleWindow,
        totalDirectHours: planABaseline.totalDirectHours,
        totalSupervisionMoiPen: planABaseline.totalSupervisionMoiPen,
        totalCajaPen: planABaseline.correctedTotalCajaPen,
        totalEconomicoPen: planABaseline.correctedTotalEconomicoPen,
        totalSaleNoIgvPen: planABaseline.totalSaleNoIgvPen,
        totalSaleWithIgvPen: planABaseline.totalSaleWithIgvPen,
      },
      drivers: {
        labor5HeAndFatigueDeltaPen,
        nightAllowancePen: totalNightAllowancePen,
        holidaySurchargeRestoPen,
        holidaySurchargeArmSoldPen,
        deferredHolidayLiabilityPen,
        supervisionDaysDeltaPen,
        fatigueIndirectsCajaDeltaPen,
        fatigueVesRentDeltaPen,
      },
      deltas: {
        directHoursDelta: round2(totalDirectHours - planABaseline.totalDirectHours),
        cajaPen: deltaCajaPen,
        cajaPerUnitPen: round2(deltaCajaPen / 108),
        cajaPct:
          planABaseline.correctedTotalCajaPen > 0
            ? round2((deltaCajaPen / planABaseline.correctedTotalCajaPen) * 100)
            : 0,
        economicoPen: deltaEconPen,
        economicoPerUnitPen: round2(deltaEconPen / 108),
        economicoPct:
          planABaseline.correctedTotalEconomicoPen > 0
            ? round2((deltaEconPen / planABaseline.correctedTotalEconomicoPen) * 100)
            : 0,
        saleNoIgvPen: deltaSaleNoIgvPen,
        saleNoIgvPerUnitPen: round2(deltaSaleNoIgvPen / 108),
        saleNoIgvPct:
          planABaseline.totalSaleNoIgvPen > 0
            ? round2((deltaSaleNoIgvPen / planABaseline.totalSaleNoIgvPen) * 100)
            : 0,
        saleWithIgvPen: deltaSaleWithIgvPen,
        byModel: models.map((mb, i) => {
          const ma = planABaseline.models[i];
          const deltaUnitPricePen = round2(
            mb.unitPriceFinalWithCreditPen - ma.unitPriceFinalWithCreditPen
          );
          return {
            id: mb.id,
            name: mb.name,
            qty: mb.qty,
            planAUnitCajaPen: ma.unitCostCajaPen,
            planBUnitCajaPen: mb.unitCostCajaPen,
            planAUnitEconPen: ma.unitCostEconomicoPen,
            planBUnitEconPen: mb.unitCostEconomicoPen,
            planAUnitPricePen: ma.unitPriceFinalWithCreditPen,
            planBUnitPricePen: mb.unitPriceFinalWithCreditPen,
            deltaUnitPricePen,
            deltaUnitPricePct:
              ma.unitPriceFinalWithCreditPen > 0
                ? round2((deltaUnitPricePen / ma.unitPriceFinalWithCreditPen) * 100)
                : 0,
            deltaLotSaleNoIgvPen: round2(mb.lotSaleNoIgvPen - ma.lotSaleNoIgvPen),
          };
        }),
      },
      capacityCheck: {
        requiredProductiveHh: totalArmSoldProdHh,
        requiredClockHh: totalArmSoldClockHh,
        armSoldManDays13_5h: totalArmSoldManDays13_5h,
        availableWorkDaysWindow,
        crewCount,
        effectiveHhPerPersonDay: round2(effectiveHhPer13_5Day),
        availableProductiveHh,
        hhGap,
        isFeasibleForDec10,
        estimatedFinishLabel: isFeasibleForDec10
          ? 'Cierra Mié 09/12 noche → Despacho Jue 10/12 mediodía'
          : `Déficit de ${Math.abs(hhGap).toFixed(1)} HH útiles (cierra ~Mar 15/12 salvo sumar 1 apoyo en paralelo)`,
      },
    };
  }

  const auditFindings: PanaderoAuditFinding[] = [
    {
      id: '003-f1',
      severity: 'critico',
      column: 'Luz (S/ 4,154) + Desgastes (S/ 5,000) + Láser (S/ 2,150)',
      excelOriginalPen: excelLuzDesgLaser,
      correctedPen: correctedMachinesTotal,
      deltaPen: round2(correctedMachinesTotal - excelLuzDesgLaser),
      title: 'Triple conteo de electricidad y S/ 5,000 de desgastes a ojo',
      explanation:
        'Granel puso Luz = 6000*(26/26)*(6/12) = S/ 3,000 y Baguette = S/ 1,154 (36 días en total!), más S/ 5,000 de Desgastes manuales, más S/ 2,150 de Láser (total S/ 11,304). Con Costo de Posesión + Operación real de Láser (36.5h), Plegadora (21h), MIG y Cortadora, el costo real de maquinaria y energía fuerza motriz es mucho más limpio y trazable.',
    },
    {
      id: '003-f2',
      severity: 'critico',
      column: 'Indirectos (S/ 7,938) vs Indirectos Limpios + Local VES',
      excelOriginalPen: excelIndirectosTotal,
      correctedPen: correctedIndPlusRent,
      deltaPen: round2(correctedIndPlusRent - excelIndirectosTotal),
      title: 'Fórmula manual 56.03×8.5×días×(7/12) mezclaba planilla y omitía alquiler VES',
      explanation: `Al pagar ya MO Directa con horas extras reales, los indirectos NO deben volver a cargar planilla: aplicamos S/ ${indirectRateCajaWithoutPayrollHh.toFixed(2)}/HH de indirectos limpios de caja + S/ ${plantRentRateHh.toFixed(2)}/HH de alquiler real de Planta Metal (1,013.86 m²) sobre las ${totalDirectHours.toFixed(1)} HH reloj del lote.`,
    },
    {
      id: '003-f3',
      severity: 'alto',
      column: 'Materiales (Merma diferenciada + Almacén 1)',
      excelOriginalPen: 0,
      correctedPen: correctedScrapAlmacen,
      deltaPen: correctedScrapAlmacen,
      title: 'Faltaba merma de corte (Plancha 15%, Tubos 8%, Alambre 4.5%) y Almacén 1 (+8%)',
      explanation:
        'Las garruchas (329 y 110 u) ya traen +5 y +2 de repuesto en tu fórmula (se dejan en 0% merma extra), pero las 44.5 planchas y 324 tubos sí generan retazos reales + costo de almacenaje en los 240 m² de Almacén 1.',
    },
    {
      id: '003-f4',
      severity: 'alto',
      column: 'Pintura Electrostática Celindi (18 horneadas)',
      excelOriginalPen: 0,
      correctedPen: totalPaintEconomicoPen,
      deltaPen: totalPaintEconomicoPen,
      title: 'Pintura al horno antes de garruchas integrada al precio final',
      explanation: isPlanB
        ? '108 muebles requieren ~18 horneadas continuas (14 Granel HB + 4 Baguette HB) del Vie 04/12 al Mié 09/12 (incluyendo feriados 08/12 y 09/12) antes de instalar garruchas.'
        : '108 muebles requieren ~18 horneadas (14 Granel HB + 4 Baguette HB) del Jue 17/12 al Mar 22/12, con polvo poliéster (+12% merma), MO pintor, costo marginal, posesión del horno y alquiler de los 150 m².',
    },
    {
      id: '003-f5',
      severity: 'medio',
      column: 'Baguette HB · Corte = 2*F6',
      excelOriginalPen: round2(2 * fPena),
      correctedPen: round2(2 * fTorres),
      deltaPen: round2(2 * (fTorres - fPena)),
      title: 'Desfase de fila en operarios de Baguette HB (F6..F9 en vez de F5..F8)',
      explanation:
        'En el Excel 003, Baguette desplazó 1 fila los operarios (Corte apuntó a Peña F6 en vez de Torres F5, Armado a Rodrigo F7, etc.). Se conserva trazado y verificable en el Gantt real.',
    },
    ...(supervisionCfg.enabled
      ? [
          {
            id: '003-f6',
            severity: 'alto' as const,
            column: `Supervisión MOI (${supervisionCfg.supervisorName})`,
            excelOriginalPen: 0,
            correctedPen: totalSupervisionMoiPen,
            deltaPen: totalSupervisionMoiPen,
            title: `Supervisión de planta MOI asignada al pedido (${supervisionCfg.workDays}d · ${supDedication}% dedicación · S/ ${supDailyRate.toFixed(2)}/d)`,
            explanation: isPlanB
              ? `En Plan B Exprés (25/11 → 10/12), la supervisión se reduce a ${supervisionCfg.workDays} días (ahorro en días calendario frente a 20.5d de Plan A), manteniendo turno D+THE (3 HE) y sumando el recargo legal de feriados 08/12 y 09/12 aparte si aplica.`
              : 'Mejía Capiso Alexander pertenece a Planilla_mes de planta (CHA S/ 12.80/h, no está en Oficina_mes). Su sueldo se imputa como MOI / CIF de Orden prorrateado por HH directas (69.6% Granel HB · 30.4% Baguette HB) sin duplicar planilla ni inflar alquiler VES. Nota: 3.5 días (Mié 25/11 → Sáb 28/11) se traslapan con 002-SS; si prefieres no cobrar el traslape dos veces entre ambos contratos, puedes ajustar días a 18.75d o 17.0d.',
          },
        ]
      : []),
    ...(isPlanB && expressComparison
      ? [
          {
            id: '003-f7',
            severity: 'critico' as const,
            column: 'Plan B Exprés 10/12 (5 HE · Fatiga · Viáticos · Feriados)',
            excelOriginalPen: expressComparison.planA.totalEconomicoPen,
            correctedPen: correctedTotalEconomicoPen,
            deltaPen: expressComparison.deltas.economicoPen,
            title: `Compresión a entrega Jue 10/12: 5 HE hasta 10 pm (-${fatiguePenaltyPct}% fatiga) + S/ ${nightAllowanceRate}/d cena + feriados 08 y 09/12`,
            explanation: `Armado y Soldadura pasan a D+5HE (13.5h reloj; 12.15 HH útiles/d con -${fatiguePenaltyPct}% fatiga => +${expressComparison.deltas.directHoursDelta.toFixed(1)} HH reloj). Esto suma +S/ ${expressComparison.drivers.labor5HeAndFatigueDeltaPen.toFixed(0)} en MO 5 HE/fatiga, +S/ ${expressComparison.drivers.nightAllowancePen.toFixed(0)} en cena/movilidad 10 pm, +S/ ${(expressComparison.drivers.holidaySurchargeRestoPen + expressComparison.drivers.holidaySurchargeArmSoldPen).toFixed(0)} en feriados legales 3× y +S/ ${(expressComparison.drivers.fatigueIndirectsCajaDeltaPen + expressComparison.drivers.fatigueVesRentDeltaPen).toFixed(0)} en Ind+VES, parcialmente compensado por ${expressComparison.drivers.supervisionDaysDeltaPen.toFixed(0)} en menos días de supervisión.`,
          },
        ]
      : []),
  ];

  // Always compute Client-Supplied Tubes summary & 4-way Commercial Matrix on top-level 003 evaluation
  let clientTubesSummary: ClientTubesSummary | undefined;
  if (!options._skipAuxiliaryComparisons) {
    const tubeScrapRate = getScrapRateForFamily('tubo_perfil', paramPlanta); // 0.06 (6%)
    const deliveryLines: ClientTubesDeliveryLine[] = [
      {
        spec: 'Tubo rectangular 2"×1"×1.2mm (6m)',
        netBars: 162 + 54, // 216 varillas
        scrapBars: Math.ceil((162 + 54) * tubeScrapRate), // 13 varillas
        totalDeliverBars: 162 + 54 + Math.ceil((162 + 54) * tubeScrapRate), // 229 varillas
        refUnitPricePen: 30.4199,
        refBaseValuePen: round2((162 + 54) * 30.4199),
      },
      {
        spec: 'Tubo cuadrado 1"×1.2mm (6m)',
        netBars: 81 + 27, // 108 varillas
        scrapBars: Math.ceil((81 + 27) * tubeScrapRate), // 7 varillas
        totalDeliverBars: 81 + 27 + Math.ceil((81 + 27) * tubeScrapRate), // 115 varillas
        refUnitPricePen: 19.7324,
        refBaseValuePen: round2((81 + 27) * 19.7324),
      },
    ];
    const totalNetBars = deliveryLines.reduce((a, l) => a + l.netBars, 0); // 324
    const totalScrapBars = deliveryLines.reduce((a, l) => a + l.scrapBars, 0); // 20
    const totalDeliverBars = deliveryLines.reduce((a, l) => a + l.totalDeliverBars, 0); // 344

    // Evaluate all 4 corners of the commercial matrix (Plan A/B × Todo Incluido / Cliente pone tubos)
    const evalCorner = (
      mode: Contrato003PlanMode,
      tubesOn: boolean
    ): PanaderoContractSummary =>
      evaluateContrato003Panaderos(paramPlanta, paramPintura, maquinas, {
        ...options,
        _skipAuxiliaryComparisons: true,
        supervision: {
          ...supervisionCfg,
          workDays: mode === 'plan_b_10dic' ? 14.0 : DEFAULT_SUPERVISION_003.workDays,
        },
        expressConfig: {
          ...expressCfg,
          planMode: mode,
        },
        clientTubes: {
          ...clientTubesCfg,
          enabled: tubesOn,
        },
      });

    const cAFull = evalCorner('plan_a_23dic', false);
    const cBFull = evalCorner('plan_b_10dic', false);
    const cATubes = evalCorner('plan_a_23dic', true);
    const cBTubes = evalCorner('plan_b_10dic', true);

    const baseSaleAFull = cAFull.totalSaleNoIgvPen;
    const toPoint = (
      key: Contrato003ScenarioPoint['key'],
      mode: Contrato003PlanMode,
      tubesOn: boolean,
      label: string,
      shortLabel: string,
      deliveryDateLabel: string,
      s: PanaderoContractSummary
    ): Contrato003ScenarioPoint => {
      const deltaSale = round2(s.totalSaleNoIgvPen - baseSaleAFull);
      return {
        key,
        planMode: mode,
        clientTubesEnabled: tubesOn,
        label,
        shortLabel,
        deliveryDateLabel,
        granelUnitPricePen: s.models[0].unitPriceFinalWithCreditPen,
        baguetteUnitPricePen: s.models[1].unitPriceFinalWithCreditPen,
        totalCajaPen: s.correctedTotalCajaPen,
        totalEconomicoPen: s.correctedTotalEconomicoPen,
        totalSaleNoIgvPen: s.totalSaleNoIgvPen,
        totalSaleWithIgvPen: s.totalSaleWithIgvPen,
        totalProfitEconPen: s.totalProfitEconomicaPen,
        effectiveMarginEconPct:
          s.totalSaleNoIgvPen > 0
            ? round2((s.totalProfitEconomicaPen / s.totalSaleNoIgvPen) * 100)
            : 0,
        totalProfitCajaPen: s.totalProfitCajaPen,
        deltaVsPlanAFullSalePen: deltaSale,
        deltaVsPlanAFullSalePct:
          baseSaleAFull > 0 ? round2((deltaSale / baseSaleAFull) * 100) : 0,
      };
    };

    const fourWayMatrix: Contrato003ScenarioPoint[] = [
      toPoint(
        'plan_a_full',
        'plan_a_23dic',
        false,
        'Plan A (23/12) · Todo Incluido',
        'Plan A · Todo Incl.',
        'Mié 23/12',
        cAFull
      ),
      toPoint(
        'plan_b_full',
        'plan_b_10dic',
        false,
        'Plan B (10/12) · Todo Incluido',
        'Plan B · Todo Incl.',
        'Jue 10/12',
        cBFull
      ),
      toPoint(
        'plan_a_tubes',
        'plan_a_23dic',
        true,
        'Plan A (23/12) · Cliente pone tubos',
        'Plan A · Tubos Cliente',
        'Mié 23/12',
        cATubes
      ),
      toPoint(
        'plan_b_tubes',
        'plan_b_10dic',
        true,
        'Plan B (10/12) · Cliente pone tubos',
        'Plan B · Tubos Cliente',
        'Jue 10/12',
        cBTubes
      ),
    ];

    // Exact reference values for the active plan (Full vs Tubes)
    const activeFullRef = isPlanB ? cBFull : cAFull;
    const activeTubesRef = isPlanB ? cBTubes : cATubes;

    const refTubesBase = round2(deliveryLines.reduce((a, l) => a + l.refBaseValuePen, 0)); // 8,701.80
    const refTubesScrap = round2(refTubesBase * tubeScrapRate); // 522.11
    const refTubesTotalRemoved = round2(refTubesBase + refTubesScrap); // 9,223.91
    const refCustodyPen = clientTubesCfg.keepAlmacen1Custody
      ? round2(refTubesTotalRemoved * rates.facility.recargoAlmacen1Pct)
      : 0; // 737.91

    const tubesBaseRemovedPen = clientTubesCfg.enabled
      ? round2(totalTubesBaseRemovedPen)
      : refTubesBase;
    const tubesScrapRemovedPen = clientTubesCfg.enabled
      ? round2(totalTubesScrapRemovedPen)
      : refTubesScrap;
    const tubesTotalCostRemovedPen = round2(tubesBaseRemovedPen + tubesScrapRemovedPen);
    const almacen1CustodyRetainedPen = clientTubesCfg.enabled
      ? round2(totalTubesAlmacen1CustodyPen)
      : refCustodyPen;

    const effectiveRemovedForProfit = clientTubesCfg.keepAlmacen1Custody
      ? tubesTotalCostRemovedPen
      : options.costMode === 'economico'
      ? round2(
          tubesTotalCostRemovedPen +
            tubesTotalCostRemovedPen * rates.facility.recargoAlmacen1Pct
        )
      : tubesTotalCostRemovedPen;

    const originalTubeProfitPen = clientTubesCfg.enabled
      ? round2(totalOriginalTubeProfitPen)
      : round2(effectiveRemovedForProfit * (targetMargin / (1 - targetMargin)));
    const retainedTubeProfitPen = clientTubesCfg.enabled
      ? round2(totalRetainedTubeProfitPen)
      : round2(originalTubeProfitPen * (clientTubesCfg.profitRetentionPct / 100));
    const cededTubeProfitPen = round2(originalTubeProfitPen - retainedTubeProfitPen);

    const clientTotalDiscountNoIgvPen = round2(
      activeFullRef.totalSaleNoIgvPen - activeTubesRef.totalSaleNoIgvPen
    );
    const activeTubesCost =
      options.costMode === 'caja'
        ? activeTubesRef.correctedTotalCajaPen
        : activeTubesRef.correctedTotalEconomicoPen;
    const activeTubesPreCreditSale = round2(
      activeTubesRef.models.reduce((a, m) => a + m.unitPriceMarginPen * m.qty, 0)
    );
    const effectiveMarginOnSalePct =
      activeTubesPreCreditSale > 0
        ? round2(((activeTubesPreCreditSale - activeTubesCost) / activeTubesPreCreditSale) * 100)
        : 0;

    const tubeScrapPct = round2(tubeScrapRate * 100);
    clientTubesSummary = {
      config: clientTubesCfg,
      tubeScrapPct,
      deliveryLines,
      totalNetBars,
      totalScrapBars,
      totalDeliverBars,
      tubesBaseRemovedPen,
      tubesScrapRemovedPen,
      tubesTotalCostRemovedPen,
      almacen1CustodyRetainedPen,
      originalTubeProfitPen,
      retainedTubeProfitPen,
      cededTubeProfitPen,
      clientTotalDiscountNoIgvPen,
      clientDiscountPerUnitAvgPen: round2(clientTotalDiscountNoIgvPen / 108),
      clientBreakEvenTotalPen: clientTotalDiscountNoIgvPen,
      clientBreakEvenPerBarDeliverPen: round2(clientTotalDiscountNoIgvPen / totalDeliverBars),
      clientBreakEvenPerBarNetPen: round2(clientTotalDiscountNoIgvPen / totalNetBars),
      effectiveMarginOnSalePct,
      fourWayMatrix,
    };

    if (clientTubesCfg.enabled) {
      auditFindings.push({
        id: '003-f8',
        severity: 'alto',
        column: 'Aporte de Tubos por Cliente (Maquila Parcial)',
        excelOriginalPen: refTubesBase,
        correctedPen: 0,
        deltaPen: -tubesTotalCostRemovedPen,
        title: `Cliente aporta tubos 2×1 y 1×1 (${totalDeliverBars} varillas c/${tubeScrapPct}% merma) · Retención ${clientTubesCfg.profitRetentionPct}% de ganancia del tubo`,
        explanation: `Se retiran S/ ${tubesTotalCostRemovedPen.toFixed(2)} de compra y merma de tubos (S/ ${tubesBaseRemovedPen.toFixed(2)} base + S/ ${tubesScrapRemovedPen.toFixed(2)} merma ${tubeScrapPct}%), manteniendo S/ ${almacen1CustodyRetainedPen.toFixed(2)} de custodia en Almacén 1 VES (+8%). De los S/ ${originalTubeProfitPen.toFixed(2)} de ganancia que generaban esos tubos al ${Math.round(targetMargin * 100)}%, Estrumetal retiene S/ ${retainedTubeProfitPen.toFixed(2)} (${clientTubesCfg.profitRetentionPct}%) y cede S/ ${cededTubeProfitPen.toFixed(2)} al cliente, generando un descuento total de S/ ${clientTotalDiscountNoIgvPen.toFixed(2)} sin IGV (-S/ ${round2(clientTotalDiscountNoIgvPen / 108).toFixed(2)}/u).`,
      });
    }
  }

  const supervisionSummary: PanaderoSupervisionSummary = {
    ...supervisionCfg,
    dedicationPct: supDedication,
    dailyRatePen: supDailyRate,
    totalMoiPen: totalSupervisionMoiPen,
    perUnitAvgPen: round2(totalSupervisionMoiPen / 108),
  };

  const tubesTitleSuffix = clientTubesCfg.enabled
    ? ` · Tubos Cliente (Ret. ${clientTubesCfg.profitRetentionPct}%)`
    : '';

  return {
    contractId: '003-2026-SS',
    planMode: expressCfg.planMode,
    title: isPlanB
      ? `Contrato Marco 003-2026-SS — Plan B Exprés (Entrega 10/12 · 5 HE hasta 10 pm)${tubesTitleSuffix}`
      : `Contrato Marco 003-2026-SS (Propuesta Pendiente · Muebles Panaderos HB)${tubesTitleSuffix}`,
    statusLabel: isPlanB
      ? `Plan B Exprés · Entrega Jue 10/12 (5 HE Armado/Soldado + Feriados 08 y 09/12)${tubesTitleSuffix}`
      : `Por Cotizar · Producción Mié 25/11 → Mié 23/12${tubesTitleSuffix}`,
    scheduleWindow: isPlanB
      ? 'Mié 25/11 → Jue 10/12 mediodía (14.0d · sábados completos + feriados 08/12 y 09/12)'
      : 'Mié 25/11 → Mié 23/12 mediodía (cruza feriados 08/12 y 09/12)',
    totalUnits: 108,
    totalDirectHours,
    totalPaintBakes: options.includePaint ? 18 : 0,
    shiftFormulaLabel: isPlanB
      ? `Arm/Sold: D+5HE (13.5h · -${fatiguePenaltyPct}% fat.) · Resto: D+THE (11.5h)`
      : 'D+THE = 8.5h + 2 HE (125%) + 1 THE (135%) · 11.5h reloj/día',
    indirectRateCajaWithoutPayrollHh,
    plantRentRateHh,
    indirectPlusRentEconomicoHh,
    supervision: supervisionSummary,
    totalSupervisionMoiPen,
    models,
    excelTotalSinPinturaPen,
    correctedTotalCajaPen,
    correctedTotalEconomicoPen,
    totalPaintCajaPen,
    totalPaintEconomicoPen,
    totalSaleNoIgvPen,
    totalSaleWithIgvPen: round2(totalSaleNoIgvPen * 1.18),
    totalProfitCajaPen: round2(totalSaleNoIgvPen - correctedTotalCajaPen),
    totalProfitEconomicaPen: round2(totalSaleNoIgvPen - correctedTotalEconomicoPen),
    auditFindings,
    expressComparison,
    clientTubesSummary,
  };
}

// ============================================================================
// ONE-CLICK PRESETS FOR THE 3-ZONE EXCEL SHEET (ExcelProductionQuoterView)
// ============================================================================
export function createShopSmart002ExcelPreset(
  summary: PanaderoContractSummary
): ExcelCostSheetConfig {
  const opTorres = 'op-002-torres';
  const opPena = 'op-002-pena';
  const opRodrigo = 'op-002-rodrigo';
  const opLitano = 'op-002-litano';

  const procCorte = 'proc-002-corte';
  const procArmado = 'proc-002-armado';
  const procSoldado = 'proc-002-soldado';
  const procAcabado = 'proc-002-acabado';
  const procInsG = 'proc-002-insg';

  const machPosOp = 'mach-002-posop';
  const machIndCaja = 'mach-002-indcaja';
  const machLocalVes = 'mach-002-ves';
  const machSupervisionMoi = 'mach-002-sup-moi';

  const consId = 'cons-002-gen';

  const totalMach = round2(
    summary.models.reduce(
      (a, m) => a + m.correctedMachinePosesionPen + m.correctedMachineOperacionPen,
      0
    )
  );
  const totalInd = round2(
    summary.models.reduce((a, m) => a + m.correctedIndirectsCajaPen, 0)
  );
  const totalVes = round2(
    summary.models.reduce((a, m) => a + m.correctedPlantRentPen, 0)
  );
  const totalSupMoi = round2(summary.totalSupervisionMoiPen || 0);

  const daysByModel: Record<string, [number, number, number, number, number]> = {
    '002-granel': [2, 2, 1.5, 2, 1.2],
    '002-bolleria': [0.5, 0.5, 0.375, 0.5, 0.3],
    '002-empacados': [0.33, 0.33, 0.25, 0.33, 0.2],
    '002-baguete': [0.5, 0.5, 0.375, 0.5, 0.3],
  };

  return {
    clientOrOrderTitle: 'Shop Smart · Contrato Marco 002-2026-SS (Cot 246 · 20 Panaderos)',
    dateStr: '2026-11-20',
    operators: [
      { id: opTorres, name: 'Torres Aparco Rubén Pedro', role: 'Corte', hourlyRate: 14.28, includeDailyOvertime: true, dailyOvertimeHours: 1 },
      { id: opPena, name: 'Peña Borbor Eslander', role: 'Armado', hourlyRate: 15.45, includeDailyOvertime: true, dailyOvertimeHours: 1 },
      { id: opRodrigo, name: 'Rodrigo', role: 'Soldado', hourlyRate: 12.8, includeDailyOvertime: true, dailyOvertimeHours: 1 },
      { id: opLitano, name: 'Litano Castillo Edi Omar', role: 'Acabado / Garruchas', hourlyRate: 15.79, includeDailyOvertime: true, dailyOvertimeHours: 1 },
    ],
    machines: [
      {
        id: machPosOp,
        name: 'Máquinas (Pos.+Op.)',
        category: 'maquina',
        totalCostPen: totalMach,
        hourlyRatePen: 63.15,
        sourceLabel: 'Láser+Pleg.+MIG+Cort.',
      },
      {
        id: machIndCaja,
        name: 'Indirectos Limpios',
        category: 'taller',
        totalCostPen: totalInd,
        hourlyRatePen: summary.indirectRateCajaWithoutPayrollHh,
        sourceLabel: 'Sin planilla ni luz máq.',
      },
      {
        id: machLocalVes,
        name: 'Alquiler Planta VES',
        category: 'taller',
        totalCostPen: totalVes,
        hourlyRatePen: summary.plantRentRateHh,
        sourceLabel: '1,013.86 m² × S/22',
      },
      ...(totalSupMoi > 0
        ? [
            {
              id: machSupervisionMoi,
              name: 'Supervisión MOI',
              category: 'taller' as const,
              totalCostPen: totalSupMoi,
              hourlyRatePen: summary.supervision.hourlyRatePen,
              sourceLabel: `${summary.supervision.supervisorName} (${summary.supervision.workDays}d · ${summary.supervision.dedicationPct}%)`,
            },
          ]
        : []),
    ],
    processes: [
      { id: procCorte, name: 'Corte', assignedOperatorIds: [opTorres] },
      { id: procArmado, name: 'Armado', assignedOperatorIds: [opPena] },
      { id: procSoldado, name: 'Soldado', assignedOperatorIds: [opRodrigo] },
      { id: procAcabado, name: 'Acabado', assignedOperatorIds: [opLitano] },
      { id: procInsG, name: 'Ins. Garruchas', assignedOperatorIds: [opLitano] },
    ],
    consumables: [{ id: consId, name: 'Consumibles', unitCostPen: 200.6 }],
    products: summary.models.map((m) => {
      const [dC, dA, dS, dAc, dG] = daysByModel[m.id] || [0.5, 0.5, 0.5, 0.5, 0.25];
      return {
        id: m.id,
        name: m.name,
        qty: m.qty,
        processDays: {
          [procCorte]: { [opTorres]: dC },
          [procArmado]: { [opPena]: dA },
          [procSoldado]: { [opRodrigo]: dS },
          [procAcabado]: { [opLitano]: dAc },
          [procInsG]: { [opLitano]: dG },
        },
        machineHours: {
          [machPosOp]: round2(m.correctedMachinePosesionPen + m.correctedMachineOperacionPen),
          [machIndCaja]: m.directHoursTotal,
          [machLocalVes]: m.directHoursTotal,
          ...(totalSupMoi > 0 ? { [machSupervisionMoi]: m.directHoursTotal } : {}),
        },
        sharedWorkshopHours: m.directHoursTotal,
        consumableUnits: { [consId]: round2((m.qty / 20) * 1.5) },
        materials: [
          ...m.bomLines.map((b) => ({
            id: b.id,
            materialId: b.id,
            name: b.name,
            unit: b.unit,
            quantity: b.qty,
            unitPricePen: b.unitPricePen,
          })),
          {
            id: `${m.id}-merma-alm`,
            materialId: `${m.id}-merma-alm`,
            name: 'Merma diferenciada + Almacén 1 (+8%)',
            unit: 'lote',
            quantity: 1,
            unitPricePen: round2(m.correctedScrapPen + m.correctedAlmacen1Pen),
          },
        ],
        manualMaterialCostPen: 0,
        extraPerPieceS: round2(m.paintTotalEconomicoPen / m.qty), // Pintura Celindi por unidad (antes de garruchas)
      };
    }),
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent: 35,
    minFreeColumnsInCostBlock: 13,
  };
}

export function createShopSmart003ExcelPreset(
  summary: PanaderoContractSummary
): ExcelCostSheetConfig {
  const isPlanB = summary.planMode === 'plan_b_10dic';
  const opTorres = 'op-003-torres';
  const opPena = 'op-003-pena';
  const opRodrigo = 'op-003-rodrigo';
  const opLitano = 'op-003-litano';
  const opHRodrigo = 'op-003-hrodrigo';

  const procCorte = 'proc-003-corte';
  const procArmado = 'proc-003-armado';
  const procFpm = 'proc-003-fpm';
  const procSoldado = 'proc-003-soldado';
  const procAcabado = 'proc-003-acabado';
  const procInsG = 'proc-003-insg';

  const machPosOp = 'mach-003-posop';
  const machIndCaja = 'mach-003-indcaja';
  const machLocalVes = 'mach-003-ves';
  const machSupervisionMoi = 'mach-003-sup-moi';
  const machExpressExtra = 'mach-003-express-extra';

  const consId = 'cons-003-gen';

  const totalMach = round2(
    summary.models.reduce(
      (a, m) => a + m.correctedMachinePosesionPen + m.correctedMachineOperacionPen,
      0
    )
  );
  const totalInd = round2(
    summary.models.reduce((a, m) => a + m.correctedIndirectsCajaPen, 0)
  );
  const totalVes = round2(
    summary.models.reduce((a, m) => a + m.correctedPlantRentPen, 0)
  );
  const totalSupMoi = round2(summary.totalSupervisionMoiPen || 0);
  const totalExpressExtras = isPlanB
    ? round2(
        summary.models.reduce((a, m) => a + (m.correctedExpressExtraCajaPen || 0), 0) +
          (summary.expressComparison?.drivers.labor5HeAndFatigueDeltaPen || 0)
      )
    : 0;

  const granel = summary.models[0];
  const baguette = summary.models[1];
  const clientTubesOn = Boolean(summary.clientTubesSummary?.config.enabled);
  const tubesSuffix = clientTubesOn
    ? ` · Tubos Cliente (Ret. ${summary.clientTubesSummary?.config.profitRetentionPct}%)`
    : '';

  return {
    clientOrOrderTitle: isPlanB
      ? `Shop Smart · Contrato Marco 003-2026-SS — Plan B Exprés 10/12 (108 Panaderos HB · 5 HE)${tubesSuffix}`
      : `Shop Smart · Contrato Marco 003-2026-SS (108 Panaderos HB · D+THE)${tubesSuffix}`,
    dateStr: '2026-11-18',
    operators: [
      { id: opTorres, name: 'Torres Aparco Rubén Pedro', role: 'Corte', hourlyRate: 14.28, includeDailyOvertime: true, dailyOvertimeHours: 3 },
      { id: opPena, name: 'Peña Borbor Eslander', role: isPlanB ? 'Armado / F.PM (5 HE)' : 'Armado / F.PM', hourlyRate: 15.45, includeDailyOvertime: true, dailyOvertimeHours: 3 },
      { id: opRodrigo, name: 'Rodrigo', role: isPlanB ? 'Soldado / Armado (5 HE)' : 'Soldado / Armado', hourlyRate: 14.0, includeDailyOvertime: true, dailyOvertimeHours: 3 },
      { id: opLitano, name: 'Litano Castillo Edi Omar', role: 'Acabado / Ins. G.', hourlyRate: 15.79, includeDailyOvertime: true, dailyOvertimeHours: 3 },
      { id: opHRodrigo, name: 'H. Rodrigo', role: 'Acabado / Ins. G.', hourlyRate: 12.8, includeDailyOvertime: true, dailyOvertimeHours: 3 },
    ],
    machines: [
      {
        id: machPosOp,
        name: 'Máquinas (Pos.+Op.)',
        category: 'maquina',
        totalCostPen: totalMach,
        hourlyRatePen: 63.15,
        sourceLabel: 'Láser 36.5h + Pleg. + MIG',
      },
      {
        id: machIndCaja,
        name: 'Indirectos Limpios',
        category: 'taller',
        totalCostPen: totalInd,
        hourlyRatePen: summary.indirectRateCajaWithoutPayrollHh,
        sourceLabel: 'Sin planilla ni luz máq.',
      },
      {
        id: machLocalVes,
        name: 'Alquiler Planta VES',
        category: 'taller',
        totalCostPen: totalVes,
        hourlyRatePen: summary.plantRentRateHh,
        sourceLabel: '1,013.86 m² × S/22',
      },
      ...(totalSupMoi > 0
        ? [
            {
              id: machSupervisionMoi,
              name: 'Supervisión MOI',
              category: 'taller' as const,
              totalCostPen: totalSupMoi,
              hourlyRatePen: summary.supervision.hourlyRatePen,
              sourceLabel: `${summary.supervision.supervisorName} (${summary.supervision.workDays}d · ${summary.supervision.dedicationPct}%)`,
            },
          ]
        : []),
      ...(isPlanB && totalExpressExtras > 0
        ? [
            {
              id: machExpressExtra,
              name: 'Exprés 10/12 (5HE+Cena+Fer.)',
              category: 'taller' as const,
              totalCostPen: totalExpressExtras,
              hourlyRatePen: 20,
              sourceLabel: 'Recargo 5 HE/fatiga + Viáticos 10 pm + Feriados 08 y 09/12',
            },
          ]
        : []),
    ],
    processes: [
      { id: procCorte, name: 'Corte', assignedOperatorIds: [opTorres, opPena] },
      { id: procArmado, name: 'Armado', assignedOperatorIds: [opPena, opRodrigo] },
      { id: procFpm, name: 'F. PM', assignedOperatorIds: [opPena] },
      { id: procSoldado, name: 'Soldado', assignedOperatorIds: [opRodrigo, opLitano] },
      { id: procAcabado, name: 'Acabado', assignedOperatorIds: [opLitano, opHRodrigo] },
      { id: procInsG, name: 'Ins. G.', assignedOperatorIds: [opLitano, opHRodrigo] },
    ],
    consumables: [{ id: consId, name: 'Consumibles', unitCostPen: 200.6 }],
    products: [
      {
        id: granel.id,
        name: granel.name,
        qty: granel.qty,
        processDays: {
          [procCorte]: { [opTorres]: 5, [opPena]: 0 },
          [procArmado]: { [opPena]: 10, [opRodrigo]: 0 },
          [procFpm]: { [opPena]: 2 },
          [procSoldado]: { [opRodrigo]: 8, [opLitano]: 0 },
          [procAcabado]: { [opLitano]: 3, [opHRodrigo]: 0 },
          [procInsG]: { [opLitano]: 1, [opHRodrigo]: 0 },
        },
        machineHours: {
          [machPosOp]: round2(granel.correctedMachinePosesionPen + granel.correctedMachineOperacionPen),
          [machIndCaja]: granel.directHoursTotal,
          [machLocalVes]: granel.directHoursTotal,
          ...(totalSupMoi > 0 ? { [machSupervisionMoi]: granel.directHoursTotal } : {}),
          ...(isPlanB && totalExpressExtras > 0 ? { [machExpressExtra]: granel.directHoursTotal } : {}),
        },
        sharedWorkshopHours: granel.directHoursTotal,
        consumableUnits: { [consId]: 6 },
        materials: [
          ...granel.bomLines
            .filter((b) => !b.suppliedByClient)
            .map((b) => ({
              id: b.id,
              materialId: b.id,
              name: b.name,
              unit: b.unit,
              quantity: b.qty,
              unitPricePen: b.unitPricePen,
            })),
          {
            id: '003-g-merma-alm',
            materialId: '003-g-merma-alm',
            name: clientTubesOn
              ? 'Merma material propio + Custodia Almacén 1 (+8% incl. tubos cliente)'
              : 'Merma diferenciada (15%/8%/4.5%) + Almacén 1 (+8%)',
            unit: 'lote',
            quantity: 1,
            unitPricePen: round2(granel.correctedScrapPen + granel.correctedAlmacen1Pen),
          },
        ],
        manualMaterialCostPen: 0,
        extraPerPieceS: round2(granel.paintTotalEconomicoPen / granel.qty),
      },
      {
        id: baguette.id,
        name: baguette.name,
        qty: baguette.qty,
        processDays: {
          [procCorte]: { [opTorres]: 0, [opPena]: 2 },
          [procArmado]: { [opPena]: 0, [opRodrigo]: 6 },
          [procFpm]: { [opPena]: 0 },
          [procSoldado]: { [opRodrigo]: 0, [opLitano]: 4 },
          [procAcabado]: { [opLitano]: 0, [opHRodrigo]: 1 },
          [procInsG]: { [opLitano]: 0, [opHRodrigo]: 0.5 },
        },
        machineHours: {
          [machPosOp]: round2(baguette.correctedMachinePosesionPen + baguette.correctedMachineOperacionPen),
          [machIndCaja]: baguette.directHoursTotal,
          [machLocalVes]: baguette.directHoursTotal,
          ...(totalSupMoi > 0 ? { [machSupervisionMoi]: baguette.directHoursTotal } : {}),
          ...(isPlanB && totalExpressExtras > 0 ? { [machExpressExtra]: baguette.directHoursTotal } : {}),
        },
        sharedWorkshopHours: baguette.directHoursTotal,
        consumableUnits: { [consId]: 2 },
        materials: [
          ...baguette.bomLines
            .filter((b) => !b.suppliedByClient)
            .map((b) => ({
              id: b.id,
              materialId: b.id,
              name: b.name,
              unit: b.unit,
              quantity: b.qty,
              unitPricePen: b.unitPricePen,
            })),
          {
            id: '003-b-merma-alm',
            materialId: '003-b-merma-alm',
            name: clientTubesOn
              ? 'Merma material propio + Custodia Almacén 1 (+8% incl. tubos cliente)'
              : 'Merma diferenciada (15%/8%) + Almacén 1 (+8%)',
            unit: 'lote',
            quantity: 1,
            unitPricePen: round2(baguette.correctedScrapPen + baguette.correctedAlmacen1Pen),
          },
        ],
        manualMaterialCostPen: 0,
        extraPerPieceS: round2(baguette.paintTotalEconomicoPen / baguette.qty),
      },
    ],
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent:
      clientTubesOn && summary.clientTubesSummary
        ? summary.clientTubesSummary.effectiveMarginOnSalePct
        : 35,
    minFreeColumnsInCostBlock: 13,
  };
}
