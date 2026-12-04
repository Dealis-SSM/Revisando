import { EstrumetalParametros, recalculateEstrumetalMachinePossession } from './gristDataLoader';
import { UnifiedPlantRates } from './economicCostingEngine';
import { REAL_GRIST_WORKERS } from '../data/gristRealData';

export type MeshLaborRateMode = 'operario_real_mas_overhead' | 'tarifa_planta_unificada';
export type MeshDispatchGrouping = 'un_camion_grande' | 'dos_camiones_separados';
export type MeshPresetId = 'pedido_actual_484' | 'servicio_completo_maquila';
export type MeshPricingBasis = 'economico' | 'caja';
export type MeshBendingMachineId = 'plegadora_jfy' | 'plegadora_durma' | 'dobladora_manual';

export interface PlantShiftSchedule {
  weekdayStartHour: number; // 8.0 = 08:00
  weekdayEndHour: number; // 17.5 = 17:30
  weekdayLunchStartHour: number; // 13.0 = 13:00
  weekdayLunchHours: number; // 1.0 h -> 8.5 h/day net
  saturdayStartHour: number; // 8.0 = 08:00
  saturdayEndHour: number; // 13.5 = 13:30 -> 5.5 h/day net
  worksSaturday: boolean;
}

export interface FloorTimingSample {
  unitsProduced: number; // 250 pisos medidos
  startDayIndex: number; // 0=Lun, 1=Mar, 2=Mie, 3=Jue, 4=Vie, 5=Sab
  startHour: number; // 10.5 = 10:30 am
  endDayIndex: number; // 0=Lun (semana siguiente si endDayIndex <= startDayIndex)
  endHour: number; // 15.5 = 3:30 pm
  extraFullWeeks: number; // 0
  manualOverrideHours: number | null; // null = calcular automaticamente con horario
}

export interface HomemadeWelderSpec {
  id: 'tejedora_grande' | 'tejedora_pequena';
  name: string;
  yearBuilt: number; // 2011
  nominalKw: number;
  lowEfficiencyFactor: number; // e.g. 1.35 por ser hechiza 2011
  dutyCyclePct: number; // 0.65 (65% tiempo efectivo de arco/transformador)
  copperBarLengthCm: number; // 20
  copperBarWidthCm: number; // 2.5
  copperBarHeightCm: number; // 2.5
  copperBarsPerSet: number; // 8 grande, 6 pequena
  copperSetCostPen: number; // Costo de reposicion del juego de barras de cobre
  copperLifeHours: number; // Vida util estimada en horas efectivas (duran anos)
  maintenancePenPerHour: number; // Mantenimiento correctivo/preventivo
  replacementValuePen: number; // Valor de reposicion/modernizacion (solo Costo Economico)
  replacementLifeYears: number; // 10 anos
  monthlyEffectiveHours: number; // Horas reales de uso al mes para amortizar reserva
  palletWearPenPerUnit: number; // Desgaste pallet de madera (dura anos)
}

export interface MeshProcessToggles {
  descarga: boolean;
  almacenajeEstadia: boolean;
  enderezadoraJorge: boolean;
  tejidoPisos: boolean;
  tejidoTechos: boolean;
  recorteCizalla: boolean;
  pulidoFlap: boolean;
  doblezPlegadora: boolean;
  precintosEmpaque: boolean;
  trasladoYCarga: boolean;
}

export interface MeshServiceOrderConfig {
  presetId: MeshPresetId;
  orderTitle: string;
  clientId: string; // 'custom' or SUNAT client id
  clientName: string;
  clientRuc: string;
  attention: string;
  cageType: 'ponedoras' | 'levante' | 'mixto';

  // Cantidades y geometria
  pisosQty: number; // 484
  pisosAlreadyDelivered: number; // 250 (ya fabricados y despachados)
  pisoWidthM: number; // 1.20
  pisoLengthM: number; // 2.40

  techosQty: number; // 484
  techosAlreadyDelivered: number; // 0
  techoWidthM: number; // 0.84
  techoLengthM: number; // 2.40

  // Horario y cronometraje real
  schedule: PlantShiftSchedule;
  floorTimingSample: FloorTimingSample;
  roofUnitsPerDay: number; // 130 techos/dia (jornada normal 8.5h)

  // Operarios y supervision
  laborRateMode: MeshLaborRateMode;
  weaverOperatorName: 'Geiser' | 'Gustavo';
  jorgeSupervisionPct: number; // % de horas de tejido dedicadas por Jorge Torres (ej. 12%)
  jorgeSetupHoursPerModel: number; // Setup inicial por modelo (ej. 0.5 h)

  // Switches de procesos
  toggles: MeshProcessToggles;

  // Parametros proceso 1: Descarga (2 llegadas = solo material de 250 pisos -> 4 viajes p/ 484 pisos)
  unloadTripsPisos: number; // 4 viajes (2 ya realizados para 250 pisos + 2 para 234 pisos saldo)
  unloadTripsTechos: number; // 2 viajes estimados para 484 techos (0.84 x 2.40 m)
  unloadMinutesPerTrip: number; // 10 min
  unloadWorkersCount: number; // 3 personas
  unloadFixedFeePerTripPen: number; // Tarifa fija adicional de descarga (opcional, 0 por defecto)

  // Parametros proceso 2: Almacenaje y estadia en planta VES
  storageAreaM2Override: number | null; // null = auto calculado por m2 de pilas + varillas
  storageDaysTotal: number; // 14 dias totales en planta (produccion + espera)
  freeStorageDaysClause: number; // 3 dias libres tras aviso de lote listo
  overstayFeePerPalletDayPen: number; // Tarifa contractual por dia extra / pallet (S/ 15)

  // Parametros proceso 3: Enderezadora (Jorge Torres - OFF en este pedido)
  wireKgPerPiso: number; // ~2.2 kg por piso 1.20x2.40
  wireKgPerTecho: number; // ~1.45 kg por techo 0.84x2.40
  straightenerKgPerRoll: number; // 100 kg
  straightenerHoursPerRoll: number; // 3.5 h / rollo de 100 kg (alambre 2.1mm)
  straightenerPowerKw: number; // 5.5 kW
  straightenerTransfer5mMinPerRoll: number; // 5 min traslado de 5 m al area de mallas

  // Parametros procesos 4 y 5: Tejedoras hechizas 2011
  bigWelder: HomemadeWelderSpec;
  smallWelder: HomemadeWelderSpec;

  // Parametros proceso 6: Recorte cizalla + Pulido flap (Ismael y Gilberto - OFF en este pedido)
  trimUnitsPerHourTwoWorkers: number; // 55 mallas/h entre Ismael y Gilberto (traslado 7m + cizalla)
  polishUnitsPerHourTwoWorkers: number; // 45 mallas/h entre Ismael y Gilberto (discos flap)
  flapDiscsPer100Units: number; // 2.5 discos flap por cada 100 mallas
  flapDiscUnitCostPen: number; // S/ 9.50 por disco flap

  // Parametros proceso 6C: Doblez en Plegadora (Ruben Torres - activo en Servicio Completo)
  bendingMachineId: MeshBendingMachineId;
  bendingBendsPerPiso: number; // 4 a 6 bajadas por piso (defecto 5)
  bendingBendsPerTecho: number; // 2 a 3 bajadas por techo (defecto 2.5)
  bendingBendsPerHour: number; // 90 bajadas/hora en plegadora JFY
  bendingOperatorsCount: number; // 1 (Ruben) o 2 si requiere ayudante en malla larga
  bendingSetupHoursPerModel: number; // 0.25 h seteo de topes/matriz por modelo
  bendingEnergyLoadPct: number; // % de potencia nominal electrica (defecto 100%)

  // Parametros proceso 7: Precintos y empaque
  unitsPerBundle: number; // 10 mallas por paquete
  unitsPerPalletStack: number; // 250 mallas por pila/pallet
  zipTiesPerBundle: number; // 5 (rango real: 4 a 6 por cada 10 pisos)
  zipTieUnitCostPen: number; // S/ 0.12 por precinto
  bundlingSecondsPerBundle: number; // 35 seg por paquete (si ya lo amarra al apilar)

  // Parametros proceso 8: Traslado 25 m y Carga al camion
  minutesPerBundleLoading: number; // 1.0 min por paquete de 10
  transfer25mMinutesPerPallet: number; // 2.5 min por pallet de 250 u (25 m, 1 persona)
  remainingDispatchGrouping: MeshDispatchGrouping;

  // Parametros comerciales y comparador de subida de precios
  targetMarginPct: number; // 0.40 (rango 0.35 - 0.50 editable)
  pricingBasis: MeshPricingBasis; // 'economico' por defecto
  currentTariffPisoPen: number; // Tarifa actual que se venia cobrando al cliente (editable)
  currentTariffTechoPen: number; // Tarifa actual techo (editable)
  qualityPositioningPremiumPct: number; // Prima opcional por calidad superior (0% por defecto, editable)
}

export interface ShiftDaySegment {
  dayName: string;
  startLabel: string;
  endLabel: string;
  lunchDeductedHours: number;
  netHours: number;
}

export interface FloorTimingCalculation {
  segments: ShiftDaySegment[];
  totalHoursMeasured: number;
  isManualOverride: boolean;
  unitsPerHour: number;
  unitsPerShiftDay: number;
  minutesPerUnit: number;
}

export interface ProcessCostRow {
  key: keyof MeshProcessToggles | 'supervision_jorge';
  stepNumber: string;
  label: string;
  responsible: string;
  enabled: boolean;
  hhTotal: number;
  machineHours: number;
  cajaPisosPen: number;
  cajaTechosPen: number;
  cajaTotalPen: number;
  econPisosPen: number;
  econTechosPen: number;
  econTotalPen: number;
  detailNote: string;
}

export interface ModelUnitEconomics {
  modelKey: 'pisos' | 'techos';
  label: string;
  dimensionsLabel: string;
  qty: number;
  deliveredQty: number;
  pendingQty: number;
  weavingHoursTotal: number;
  weavingShiftDays: number;
  unitsPerHour: number;
  unitsPerDay: number;
  totalCajaPen: number;
  totalEconPen: number;
  unitCajaPen: number;
  unitEconPen: number;
  suggestedPriceAtMarginPen: number; // Sobre pricingBasis activo + prima calidad
  suggestedPriceEcon35Pen: number;
  suggestedPriceEcon40Pen: number;
  suggestedPriceEcon45Pen: number;
  suggestedPriceEcon50Pen: number;
  suggestedPriceCajaAtMarginPen: number;
  currentTariffPen: number;
  gapVsCurrentPen: number; // suggested - current
  increasePctNeeded: number; // (suggested - current) / current * 100
  actualMarginEconAtCurrentPct: number;
  actualMarginCajaAtCurrentPct: number;
  statusVsCurrent: 'perdida_caja' | 'perdida_economica' | 'margen_bajo' | 'saludable';
}

export interface DispatchLegSummary {
  legLabel: string;
  units: number;
  bundles: number;
  pallets: number;
  workersRequired: 3 | 4;
  loadingMinutes: number;
  loadingHh: number;
  transfer25mHh: number;
  alreadyCompleted: boolean;
}

export interface WelderHourlyBreakdown {
  id: 'tejedora_grande' | 'tejedora_pequena';
  name: string;
  effectiveKw: number;
  energyPenPerHour: number;
  copperBarVolumeCm3: number;
  copperBarWeightKg: number;
  copperPenPerHour: number;
  maintenancePenPerHour: number;
  replacementReservePenPerHour: number;
  cajaRatePerHour: number;
  econRatePerHour: number;
}

export interface BendingHourlyBreakdown {
  machineId: MeshBendingMachineId;
  machineName: string;
  bendsPisosTotal: number;
  bendsTechosTotal: number;
  machineHoursPisos: number;
  machineHoursTechos: number;
  machineHoursTotal: number;
  hhTotal: number;
  energiaHora: number;
  consumiblesMantHora: number;
  operacionCajaHora: number;
  posesionHora: number;
  tarifaTotalEconHora: number;
}

export interface MeshServiceEconomicsResult {
  weekdayNetHours: number;
  saturdayNetHours: number;
  weeklyHours: number;
  floorTiming: FloorTimingCalculation;
  roofUnitsPerHour: number;
  roofMinutesPerUnit: number;

  // Tarifas efectivas de mano de obra aplicadas
  overheadCajaPorHh: number;
  alquilerPlantaPorHh: number;
  workerRates: {
    geiserDirect: number;
    gustavoDirect: number;
    jorgeDirect: number;
    rubenDirect: number;
    ayudanteDirect: number;
    weaverCaja: number;
    weaverEcon: number;
    jorgeCaja: number;
    jorgeEcon: number;
    rubenCaja: number;
    rubenEcon: number;
    ayudanteCaja: number;
    ayudanteEcon: number;
    crewMixCaja: number;
    crewMixEcon: number;
  };

  bigWelderRates: WelderHourlyBreakdown;
  smallWelderRates: WelderHourlyBreakdown;
  bendingSummary: BendingHourlyBreakdown;

  storageAreaAutoM2: number;
  storageAreaEffectiveM2: number;
  storageTotalPallets: number;
  storageCostPerDayEconPen: number;
  dispatchLegs: DispatchLegSummary[];

  processRows: ProcessCostRow[];
  pisos: ModelUnitEconomics;
  techos: ModelUnitEconomics;

  totals: {
    totalUnits: number;
    totalWeavingHours: number;
    totalWeavingShiftDays: number;
    totalLaborHh: number;
    totalCajaPen: number;
    totalEconPen: number;
    totalRevenueSuggestedPen: number;
    totalRevenueCurrentTariffPen: number;
    revenueDeltaPen: number;
    revenueDeltaPct: number;
    igvSuggestedPen: number;
    totalWithIgvSuggestedPen: number;
    detraccion10Pen: number; // Anexo 3 Cod. 025 Fabricacion por encargo (10% si total > S/ 700)
    netoCuentaCorrientePen: number;
    profitCajaAtSuggestedPen: number;
    profitEconAtSuggestedPen: number;
    marginCajaAtSuggestedPct: number;
    marginEconAtSuggestedPct: number;
    profitCajaAtCurrentPen: number;
    profitEconAtCurrentPen: number;
    marginEconAtCurrentPct: number;
  };

  scopeBullets: string[];
  exclusionBullets: string[];
  negotiationArguments: string[];
}

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function r2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function r4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function formatHourClock(hourDecimal: number): string {
  const clamped = Math.max(0, Math.min(24, hourDecimal));
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getRealWorkerDirectRates() {
  const findRate = (needle: string, fallback: number): number => {
    const found = REAL_GRIST_WORKERS.find((w) =>
      w.nombre.toLowerCase().includes(needle.toLowerCase())
    );
    return found && found.costoHoraActualPen > 0 ? found.costoHoraActualPen : fallback;
  };
  return {
    geiserDirect: findRate('geiser', 11.32),
    gustavoDirect: findRate('gustavo', 11.98),
    jorgeDirect: findRate('torres aparco jorge', 14.71),
    rubenDirect: findRate('torres aparco rub', 12.01),
    ismaelDirect: findRate('ismael', 7.15),
    gilbertoDirect: findRate('gilberto', 7.15),
  };
}

export const DEFAULT_PLANT_SCHEDULE: PlantShiftSchedule = {
  weekdayStartHour: 8.0,
  weekdayEndHour: 17.5,
  weekdayLunchStartHour: 13.0,
  weekdayLunchHours: 1.0,
  saturdayStartHour: 8.0,
  saturdayEndHour: 13.5,
  worksSaturday: true,
};

export const DEFAULT_BIG_WELDER_2011: HomemadeWelderSpec = {
  id: 'tejedora_grande',
  name: 'Tejedora Pisos Hechiza (2011)',
  yearBuilt: 2011,
  nominalKw: 14.0,
  lowEfficiencyFactor: 1.35,
  dutyCyclePct: 0.65,
  copperBarLengthCm: 20,
  copperBarWidthCm: 2.5,
  copperBarHeightCm: 2.5,
  copperBarsPerSet: 8,
  copperSetCostPen: 1440,
  copperLifeHours: 3000,
  maintenancePenPerHour: 3.2,
  replacementValuePen: 95000,
  replacementLifeYears: 10,
  monthlyEffectiveHours: 110,
  palletWearPenPerUnit: 0.04,
};

export const DEFAULT_SMALL_WELDER_2011: HomemadeWelderSpec = {
  id: 'tejedora_pequena',
  name: 'Tejedora Techos Hechiza (2011)',
  yearBuilt: 2011,
  nominalKw: 10.0,
  lowEfficiencyFactor: 1.35,
  dutyCyclePct: 0.6,
  copperBarLengthCm: 20,
  copperBarWidthCm: 2.5,
  copperBarHeightCm: 2.5,
  copperBarsPerSet: 6,
  copperSetCostPen: 1080,
  copperLifeHours: 3000,
  maintenancePenPerHour: 2.5,
  replacementValuePen: 68000,
  replacementLifeYears: 10,
  monthlyEffectiveHours: 110,
  palletWearPenPerUnit: 0.03,
};

export function createPresetOrderConfig(presetId: MeshPresetId): MeshServiceOrderConfig {
  const isFullService = presetId === 'servicio_completo_maquila';
  return {
    presetId,
    orderTitle: isFullService
      ? 'Servicio Completo de Fabricación de Mallas (Enderezado → Tejido → Pulido → Doblez)'
      : 'Servicio de Tejido de Mallas (484 Pisos + 484 Techos · Cliente Trae Varillas)',
    clientId: 'custom',
    clientName: isFullService
      ? 'CLIENTE TERCERO AVÍCOLA (MAQUILA COMPLETA)'
      : 'CLIENTE TERCERO AVÍCOLA (SERVICIO MALLAS 484+484)',
    clientRuc: '',
    attention: 'Área de Producción / Compras',
    cageType: 'ponedoras',

    pisosQty: 484,
    pisosAlreadyDelivered: isFullService ? 0 : 250,
    pisoWidthM: 1.2,
    pisoLengthM: 2.4,

    techosQty: 484,
    techosAlreadyDelivered: 0,
    techoWidthM: 0.84,
    techoLengthM: 2.4,

    schedule: { ...DEFAULT_PLANT_SCHEDULE },
    floorTimingSample: {
      unitsProduced: 250,
      startDayIndex: 3, // Jueves
      startHour: 10.5, // 10:30 am
      endDayIndex: 0, // Lunes siguiente
      endHour: 15.5, // 3:30 pm
      extraFullWeeks: 0,
      manualOverrideHours: null,
    },
    roofUnitsPerDay: 130,

    laborRateMode: 'operario_real_mas_overhead',
    weaverOperatorName: 'Geiser',
    jorgeSupervisionPct: 12,
    jorgeSetupHoursPerModel: 0.5,

    toggles: {
      descarga: true,
      almacenajeEstadia: true,
      enderezadoraJorge: isFullService,
      tejidoPisos: true,
      tejidoTechos: true,
      recorteCizalla: isFullService,
      pulidoFlap: isFullService,
      doblezPlegadora: isFullService,
      precintosEmpaque: true,
      trasladoYCarga: true,
    },

    unloadTripsPisos: 4,
    unloadTripsTechos: 2,
    unloadMinutesPerTrip: 10,
    unloadWorkersCount: 3,
    unloadFixedFeePerTripPen: 0,

    storageAreaM2Override: null,
    storageDaysTotal: 14,
    freeStorageDaysClause: 3,
    overstayFeePerPalletDayPen: 15,

    wireKgPerPiso: 2.2,
    wireKgPerTecho: 1.45,
    straightenerKgPerRoll: 100,
    straightenerHoursPerRoll: 3.5,
    straightenerPowerKw: 5.5,
    straightenerTransfer5mMinPerRoll: 5,

    bigWelder: { ...DEFAULT_BIG_WELDER_2011 },
    smallWelder: { ...DEFAULT_SMALL_WELDER_2011 },

    trimUnitsPerHourTwoWorkers: 55,
    polishUnitsPerHourTwoWorkers: 45,
    flapDiscsPer100Units: 2.5,
    flapDiscUnitCostPen: 9.5,

    bendingMachineId: 'plegadora_jfy',
    bendingBendsPerPiso: 5,
    bendingBendsPerTecho: 2.5,
    bendingBendsPerHour: 90,
    bendingOperatorsCount: 1,
    bendingSetupHoursPerModel: 0.25,
    bendingEnergyLoadPct: 100,

    unitsPerBundle: 10,
    unitsPerPalletStack: 250,
    zipTiesPerBundle: 5,
    zipTieUnitCostPen: 0.12,
    bundlingSecondsPerBundle: 35,

    minutesPerBundleLoading: 1.0,
    transfer25mMinutesPerPallet: 2.5,
    remainingDispatchGrouping: 'dos_camiones_separados',

    targetMarginPct: 0.4,
    pricingBasis: 'economico',
    currentTariffPisoPen: isFullService ? 11.5 : 7.5,
    currentTariffTechoPen: isFullService ? 7.5 : 5.0,
    qualityPositioningPremiumPct: 0,
  };
}

/**
 * Calculates net productive hours between a start day/hour and end day/hour
 * respecting Lun-Vie shift + lunch deduction and Sabado shift (Sunday = 0).
 * Verified default: Jue 10:30 -> Lun 15:30 = 6.0 + 8.5 + 5.5 + 0 + 6.5 = 26.50 h.
 */
export function calculateShiftHoursBetween(
  sample: FloorTimingSample,
  schedule: PlantShiftSchedule
): FloorTimingCalculation {
  const weekdayNet = Math.max(
    1,
    schedule.weekdayEndHour - schedule.weekdayStartHour - schedule.weekdayLunchHours
  );

  if (sample.manualOverrideHours !== null && sample.manualOverrideHours > 0) {
    const hrs = sample.manualOverrideHours;
    const units = Math.max(1, sample.unitsProduced);
    const uph = units / hrs;
    return {
      segments: [],
      totalHoursMeasured: r2(hrs),
      isManualOverride: true,
      unitsPerHour: r4(uph),
      unitsPerShiftDay: r2(uph * weekdayNet),
      minutesPerUnit: r2(60 / uph),
    };
  }

  const startDay = Math.max(0, Math.min(5, Math.floor(sample.startDayIndex)));
  const endDay = Math.max(0, Math.min(5, Math.floor(sample.endDayIndex)));
  const extraWeeks = Math.max(0, Math.floor(sample.extraFullWeeks || 0));

  let spanDays = endDay - startDay;
  if (spanDays < 0 || (spanDays === 0 && sample.endHour <= sample.startHour)) {
    spanDays += 7;
  }
  spanDays += extraWeeks * 7;

  const segments: ShiftDaySegment[] = [];
  let totalHours = 0;

  for (let offset = 0; offset <= spanDays; offset++) {
    const dayIdx = (startDay + offset) % 7;
    if (dayIdx === 6) continue; // Domingo no laborable

    const isSat = dayIdx === 5;
    if (isSat && !schedule.worksSaturday) continue;

    const shiftStart = isSat ? schedule.saturdayStartHour : schedule.weekdayStartHour;
    const shiftEnd = isSat ? schedule.saturdayEndHour : schedule.weekdayEndHour;

    const segStart = offset === 0 ? Math.max(shiftStart, sample.startHour) : shiftStart;
    const segEnd = offset === spanDays ? Math.min(shiftEnd, sample.endHour) : shiftEnd;

    if (segEnd <= segStart) continue;

    let lunchDeduct = 0;
    if (!isSat && schedule.weekdayLunchHours > 0) {
      const lunchStart = schedule.weekdayLunchStartHour;
      const lunchEnd = lunchStart + schedule.weekdayLunchHours;
      const overlap = Math.max(0, Math.min(segEnd, lunchEnd) - Math.max(segStart, lunchStart));
      lunchDeduct = overlap;
    }

    const net = Math.max(0, segEnd - segStart - lunchDeduct);
    if (net > 0) {
      totalHours += net;
      segments.push({
        dayName: DAY_NAMES[dayIdx],
        startLabel: formatHourClock(segStart),
        endLabel: formatHourClock(segEnd),
        lunchDeductedHours: r2(lunchDeduct),
        netHours: r2(net),
      });
    }
  }

  const safeHours = Math.max(0.25, totalHours);
  const units = Math.max(1, sample.unitsProduced);
  const uph = units / safeHours;

  return {
    segments,
    totalHoursMeasured: r2(safeHours),
    isManualOverride: false,
    unitsPerHour: r4(uph),
    unitsPerShiftDay: r2(uph * weekdayNet),
    minutesPerUnit: r2(60 / uph),
  };
}

export function calculateHomemadeWelderRates(
  spec: HomemadeWelderSpec,
  kwhRatePen: number
): WelderHourlyBreakdown {
  const effectiveKw = spec.nominalKw * spec.lowEfficiencyFactor * spec.dutyCyclePct;
  const energyPenPerHour = effectiveKw * kwhRatePen;

  const copperBarVolumeCm3 = spec.copperBarLengthCm * spec.copperBarWidthCm * spec.copperBarHeightCm;
  // Densidad cobre electrolitico = 8.96 g/cm3 = 0.00896 kg/cm3
  const copperBarWeightKg = copperBarVolumeCm3 * 0.00896;
  const copperPenPerHour = spec.copperSetCostPen / Math.max(100, spec.copperLifeHours);

  const maintenancePenPerHour = Math.max(0, spec.maintenancePenPerHour);
  const replacementMonthlyPen =
    spec.replacementValuePen / Math.max(12, spec.replacementLifeYears * 12);
  const replacementReservePenPerHour =
    replacementMonthlyPen / Math.max(20, spec.monthlyEffectiveHours);

  const cajaRatePerHour = energyPenPerHour + copperPenPerHour + maintenancePenPerHour;
  const econRatePerHour = cajaRatePerHour + replacementReservePenPerHour;

  return {
    id: spec.id,
    name: spec.name,
    effectiveKw: r2(effectiveKw),
    energyPenPerHour: r2(energyPenPerHour),
    copperBarVolumeCm3: r2(copperBarVolumeCm3),
    copperBarWeightKg: r2(copperBarWeightKg),
    copperPenPerHour: r2(copperPenPerHour),
    maintenancePenPerHour: r2(maintenancePenPerHour),
    replacementReservePenPerHour: r2(replacementReservePenPerHour),
    cajaRatePerHour: r2(cajaRatePerHour),
    econRatePerHour: r2(econRatePerHour),
  };
}

function buildDispatchLeg(
  legLabel: string,
  units: number,
  unitsPerBundle: number,
  unitsPerPallet: number,
  minutesPerBundle: number,
  transfer25mMinPerPallet: number,
  alreadyCompleted: boolean
): DispatchLegSummary {
  const safeUnits = Math.max(0, Math.round(units));
  const bundles = safeUnits > 0 ? Math.ceil(safeUnits / Math.max(1, unitsPerBundle)) : 0;
  const pallets = safeUnits > 0 ? Math.ceil(safeUnits / Math.max(1, unitsPerPallet)) : 0;
  const workersRequired: 3 | 4 = safeUnits > 250 ? 4 : 3;
  const loadingMinutes = bundles * minutesPerBundle;
  const loadingHh = (loadingMinutes * workersRequired) / 60;
  const transfer25mHh = (pallets * transfer25mMinPerPallet) / 60;

  return {
    legLabel,
    units: safeUnits,
    bundles,
    pallets,
    workersRequired,
    loadingMinutes: r2(loadingMinutes),
    loadingHh: r4(loadingHh),
    transfer25mHh: r4(transfer25mHh),
    alreadyCompleted,
  };
}

export function calculateMeshServiceEconomics(
  config: MeshServiceOrderConfig,
  parametros: EstrumetalParametros,
  unifiedRates: UnifiedPlantRates
): MeshServiceEconomicsResult {
  const kwhRatePen = Math.max(0.2, parametros.Tarifa_energia_kwh || 0.65);
  const rentM2MonthPen = Math.max(0, unifiedRates.facility.tarifaM2Pen || 22);

  const weekdayNetHours = Math.max(
    1,
    config.schedule.weekdayEndHour -
      config.schedule.weekdayStartHour -
      config.schedule.weekdayLunchHours
  );
  const saturdayNetHours = config.schedule.worksSaturday
    ? Math.max(0, config.schedule.saturdayEndHour - config.schedule.saturdayStartHour)
    : 0;
  const weeklyHours = r2(weekdayNetHours * 5 + saturdayNetHours);

  // 1. Ritmos reales de tejido
  const floorTiming = calculateShiftHoursBetween(config.floorTimingSample, config.schedule);
  const roofUnitsPerDay = Math.max(10, config.roofUnitsPerDay);
  const roofUnitsPerHour = roofUnitsPerDay / weekdayNetHours;
  const roofMinutesPerUnit = 60 / roofUnitsPerHour;

  const pisosQty = Math.max(0, Math.round(config.pisosQty));
  const techosQty = Math.max(0, Math.round(config.techosQty));
  const totalUnits = pisosQty + techosQty;

  const pisosDelivered = Math.min(pisosQty, Math.max(0, Math.round(config.pisosAlreadyDelivered)));
  const techosDelivered = Math.min(techosQty, Math.max(0, Math.round(config.techosAlreadyDelivered)));
  const pisosPending = pisosQty - pisosDelivered;
  const techosPending = techosQty - techosDelivered;

  const pisosWeavingHours =
    config.toggles.tejidoPisos && pisosQty > 0 ? pisosQty / floorTiming.unitsPerHour : 0;
  const techosWeavingHours =
    config.toggles.tejidoTechos && techosQty > 0 ? techosQty / roofUnitsPerHour : 0;
  const totalWeavingHours = pisosWeavingHours + techosWeavingHours;

  // Ponderadores para prorratear costos compartidos (descarga, estadia)
  const pisoWeightShare =
    totalUnits > 0
      ? (pisosQty * config.pisoWidthM * config.pisoLengthM) /
        Math.max(
          0.01,
          pisosQty * config.pisoWidthM * config.pisoLengthM +
            techosQty * config.techoWidthM * config.techoLengthM
        )
      : 0.5;
  const techoWeightShare = 1 - pisoWeightShare;

  const pisoUnitShare = totalUnits > 0 ? pisosQty / totalUnits : 0.5;
  const techoUnitShare = 1 - pisoUnitShare;

  // 2. Tarifas efectivas de mano de obra sin doble conteo
  const realWorkers = getRealWorkerDirectRates();
  const hhFact = Math.max(1, unifiedRates.hhFacturablesMes);
  const nonLaborCajaPool =
    unifiedRates.fijosLimpiosMes + (parametros.CIF_mes || 0) + (parametros.Oficina_mes || 0);
  const overheadCajaPorHh = nonLaborCajaPool / hhFact;
  const alquilerPlantaPorHh = unifiedRates.sobrecostoAlquilerHh;

  const weaverDirect =
    config.weaverOperatorName === 'Gustavo'
      ? realWorkers.gustavoDirect
      : realWorkers.geiserDirect;
  const ayudanteDirect = (realWorkers.ismaelDirect + realWorkers.gilbertoDirect) / 2;
  const crewMixDirect = (weaverDirect + realWorkers.ismaelDirect + realWorkers.gilbertoDirect) / 3;

  const resolveLaborRates = (directRate: number) => {
    if (config.laborRateMode === 'tarifa_planta_unificada') {
      return {
        caja: unifiedRates.tarifaHhCaja,
        econ: unifiedRates.tarifaHhEconomica,
      };
    }
    return {
      caja: directRate + overheadCajaPorHh,
      econ: directRate + overheadCajaPorHh + alquilerPlantaPorHh,
    };
  };

  const weaverRates = resolveLaborRates(weaverDirect);
  const jorgeRates = resolveLaborRates(realWorkers.jorgeDirect);
  const rubenRates = resolveLaborRates(realWorkers.rubenDirect);
  const ayudanteRates = resolveLaborRates(ayudanteDirect);
  const crewMixRates = resolveLaborRates(crewMixDirect);

  // 3. Tarifas de las tejedoras hechizas 2011 y plegadoras
  const bigWelderRates = calculateHomemadeWelderRates(config.bigWelder, kwhRatePen);
  const smallWelderRates = calculateHomemadeWelderRates(config.smallWelder, kwhRatePen);

  const BENDING_MACHINE_CATALOG: Record<
    MeshBendingMachineId,
    { id: number; Maquina: string; Rotacion: string; Precio: number; Vida_anios: number }
  > = {
    plegadora_jfy: { id: 6, Maquina: 'Plegadora JFY', Rotacion: 'media', Precio: 570000, Vida_anios: 14 },
    plegadora_durma: { id: 7, Maquina: 'Plegadora Durma', Rotacion: 'media', Precio: 380000, Vida_anios: 14 },
    dobladora_manual: { id: 13, Maquina: 'Dobladora Manual (2 u)', Rotacion: 'baja', Precio: 15000, Vida_anios: 14 },
  };
  const selectedBendSpec =
    BENDING_MACHINE_CATALOG[config.bendingMachineId || 'plegadora_jfy'] ||
    BENDING_MACHINE_CATALOG.plegadora_jfy;
  const horasTurnoMes = Math.max(100, parametros.Horas_maquina_mes || 208);
  const bendMachineEval = recalculateEstrumetalMachinePossession(
    {
      ...selectedBendSpec,
      Pct_uso: 0.45,
      Pct_tiempo: 0.45,
      Tarifa_uso_hora: 0,
      Desgaste_tiempo_mes: 0,
    },
    horasTurnoMes,
    kwhRatePen
  );
  const bendEnergyFactor = Math.max(0.1, Math.min(1.5, (config.bendingEnergyLoadPct ?? 100) / 100));
  const bendEnergiaHora = bendMachineEval.Energia_hora * bendEnergyFactor;
  const bendConsumiblesHora = bendMachineEval.Consumibles_mant_hora;
  const bendCajaMachineHora = bendEnergiaHora + bendConsumiblesHora;
  const bendPosesionHora = bendMachineEval.Costo_posesion_hora;
  const bendEconMachineHora = bendCajaMachineHora + bendPosesionHora;

  // 4. Evaluacion de los 8 procesos + supervision Jorge Torres
  const processRows: ProcessCostRow[] = [];

  // P1: Descarga (separada por modelo: 2 llegadas fueron solo para 250 pisos -> 4 viajes p/ 484 pisos)
  const unloadTripsPisos = Math.max(0, Math.round(config.unloadTripsPisos));
  const unloadTripsTechos = Math.max(0, Math.round(config.unloadTripsTechos));
  const totalUnloadTrips = unloadTripsPisos + unloadTripsTechos;
  const unloadPisosHh = config.toggles.descarga
    ? (unloadTripsPisos * config.unloadMinutesPerTrip * config.unloadWorkersCount) / 60
    : 0;
  const unloadTechosHh = config.toggles.descarga
    ? (unloadTripsTechos * config.unloadMinutesPerTrip * config.unloadWorkersCount) / 60
    : 0;
  const unloadHh = unloadPisosHh + unloadTechosHh;
  const unloadPisosFixedFee = config.toggles.descarga
    ? unloadTripsPisos * config.unloadFixedFeePerTripPen
    : 0;
  const unloadTechosFixedFee = config.toggles.descarga
    ? unloadTripsTechos * config.unloadFixedFeePerTripPen
    : 0;
  const unloadFixedFee = unloadPisosFixedFee + unloadTechosFixedFee;
  const unloadCajaPisos = unloadPisosHh * crewMixRates.caja + unloadPisosFixedFee;
  const unloadCajaTechos = unloadTechosHh * crewMixRates.caja + unloadTechosFixedFee;
  const unloadEconPisos = unloadPisosHh * crewMixRates.econ + unloadPisosFixedFee;
  const unloadEconTechos = unloadTechosHh * crewMixRates.econ + unloadTechosFixedFee;
  processRows.push({
    key: 'descarga',
    stepNumber: '01',
    label: 'Descarga de Material del Cliente',
    responsible: `Cuadrilla (${config.unloadWorkersCount} personas)`,
    enabled: config.toggles.descarga,
    hhTotal: r2(unloadHh),
    machineHours: 0,
    cajaPisosPen: r2(unloadCajaPisos),
    cajaTechosPen: r2(unloadCajaTechos),
    cajaTotalPen: r2(unloadCajaPisos + unloadCajaTechos),
    econPisosPen: r2(unloadEconPisos),
    econTechosPen: r2(unloadEconTechos),
    econTotalPen: r2(unloadEconPisos + unloadEconTechos),
    detailNote: config.toggles.descarga
      ? `${unloadTripsPisos} viajes pisos + ${unloadTripsTechos} viajes techos = ${totalUnloadTrips} viajes × ${config.unloadMinutesPerTrip} min × ${config.unloadWorkersCount} pers.${unloadFixedFee > 0 ? ` + S/ ${unloadFixedFee.toFixed(0)} tarifa` : ''}`
      : 'Excluido del alcance',
  });

  // P2: Almacenaje y Estadia en Planta VES
  const pisosPallets =
    pisosQty > 0 ? Math.ceil(pisosQty / Math.max(1, config.unitsPerPalletStack)) : 0;
  const techosPallets =
    techosQty > 0 ? Math.ceil(techosQty / Math.max(1, config.unitsPerPalletStack)) : 0;
  const storageTotalPallets = pisosPallets + techosPallets;
  const pisosStackArea = pisosPallets * config.pisoWidthM * config.pisoLengthM * 1.35; // +35% pasillo/maniobra
  const techosStackArea = techosPallets * config.techoWidthM * config.techoLengthM * 1.35;
  const rawMaterialZoneM2 = totalUnits > 0 ? 6.5 : 0; // Zona varillas/rollos entrantes
  const storageAreaAutoM2 = r2(pisosStackArea + techosStackArea + rawMaterialZoneM2);
  const storageAreaEffectiveM2 =
    config.storageAreaM2Override !== null && config.storageAreaM2Override > 0
      ? config.storageAreaM2Override
      : storageAreaAutoM2;
  const storageCostPerDayEconPen = (storageAreaEffectiveM2 * rentM2MonthPen) / 30;
  const storageEconTotal = config.toggles.almacenajeEstadia
    ? storageCostPerDayEconPen * Math.max(0, config.storageDaysTotal)
    : 0;
  const storagePisoShare =
    pisosStackArea + techosStackArea > 0
      ? pisosStackArea / (pisosStackArea + techosStackArea)
      : pisoWeightShare;
  processRows.push({
    key: 'almacenajeEstadia',
    stepNumber: '02',
    label: 'Almacenaje y Estadía en Planta (VES)',
    responsible: 'Inmueble Planta VES (Almacén / Acopio)',
    enabled: config.toggles.almacenajeEstadia,
    hhTotal: 0,
    machineHours: 0,
    cajaPisosPen: 0, // Terreno propio -> desembolso caja S/ 0, costo oportunidad economico real
    cajaTechosPen: 0,
    cajaTotalPen: 0,
    econPisosPen: r2(storageEconTotal * storagePisoShare),
    econTechosPen: r2(storageEconTotal * (1 - storagePisoShare)),
    econTotalPen: r2(storageEconTotal),
    detailNote: config.toggles.almacenajeEstadia
      ? `${storageAreaEffectiveM2.toFixed(1)} m² × ${config.storageDaysTotal} días × S/ ${(rentM2MonthPen / 30).toFixed(2)}/m²·día (S/ ${rentM2MonthPen.toFixed(0)}/m²·mes)`
      : 'No imputado en cotización',
  });

  // P3: Enderezadora y Corte (Jorge Torres - OFF en este pedido)
  const pisosWireKg = pisosQty * config.wireKgPerPiso;
  const techosWireKg = techosQty * config.wireKgPerTecho;
  const kgPerRoll = Math.max(10, config.straightenerKgPerRoll);
  const pisosRolls = config.toggles.enderezadoraJorge ? pisosWireKg / kgPerRoll : 0;
  const techosRolls = config.toggles.enderezadoraJorge ? techosWireKg / kgPerRoll : 0;
  const totalRolls = pisosRolls + techosRolls;

  const pisosStraightHours = pisosRolls * config.straightenerHoursPerRoll;
  const techosStraightHours = techosRolls * config.straightenerHoursPerRoll;
  const totalStraightMachineHours = pisosStraightHours + techosStraightHours;

  const pisosTransfer5mHh = (pisosRolls * config.straightenerTransfer5mMinPerRoll) / 60;
  const techosTransfer5mHh = (techosRolls * config.straightenerTransfer5mMinPerRoll) / 60;

  // Jorge configura, repone y monitorea (~45% atencion activa durante enderezado + 100% traslado 5m)
  const pisosJorgeStraightHh = pisosStraightHours * 0.45 + pisosTransfer5mHh;
  const techosJorgeStraightHh = techosStraightHours * 0.45 + techosTransfer5mHh;

  const straightEnergyRate = config.straightenerPowerKw * 0.65 * kwhRatePen + 1.8; // energia + mant
  const straightReserveRate = 2.4; // posesion economica enderezadora

  const straightCajaPisos =
    pisosJorgeStraightHh * jorgeRates.caja + pisosStraightHours * straightEnergyRate;
  const straightCajaTechos =
    techosJorgeStraightHh * jorgeRates.caja + techosStraightHours * straightEnergyRate;
  const straightEconPisos =
    pisosJorgeStraightHh * jorgeRates.econ +
    pisosStraightHours * (straightEnergyRate + straightReserveRate);
  const straightEconTechos =
    techosJorgeStraightHh * jorgeRates.econ +
    techosStraightHours * (straightEnergyRate + straightReserveRate);

  processRows.push({
    key: 'enderezadoraJorge',
    stepNumber: '03',
    label: 'Enderezado, Corte y Traslado 5 m',
    responsible: 'Jorge Torres · Enderezadora Alambre',
    enabled: config.toggles.enderezadoraJorge,
    hhTotal: r2(pisosJorgeStraightHh + techosJorgeStraightHh),
    machineHours: r2(totalStraightMachineHours),
    cajaPisosPen: r2(straightCajaPisos),
    cajaTechosPen: r2(straightCajaTechos),
    cajaTotalPen: r2(straightCajaPisos + straightCajaTechos),
    econPisosPen: r2(straightEconPisos),
    econTechosPen: r2(straightEconTechos),
    econTotalPen: r2(straightEconPisos + straightEconTechos),
    detailNote: config.toggles.enderezadoraJorge
      ? `${totalRolls.toFixed(1)} rollos (${Math.round(pisosWireKg + techosWireKg)} kg) · ${config.straightenerHoursPerRoll} h/rollo 100 kg`
      : 'OFF — Cliente trae varillas ya enderezadas y cortadas',
  });

  // P4: Tejido Pisos (Tejedora Grande 2011)
  const pisosPalletWear = config.toggles.tejidoPisos
    ? pisosQty * config.bigWelder.palletWearPenPerUnit
    : 0;
  const tejidoPisosCaja =
    pisosWeavingHours * (weaverRates.caja + bigWelderRates.cajaRatePerHour) + pisosPalletWear;
  const tejidoPisosEcon =
    pisosWeavingHours * (weaverRates.econ + bigWelderRates.econRatePerHour) + pisosPalletWear;
  processRows.push({
    key: 'tejidoPisos',
    stepNumber: '04',
    label: `Tejido Pisos (${config.pisoWidthM.toFixed(2)}×${config.pisoLengthM.toFixed(2)} m)`,
    responsible: `${config.weaverOperatorName} · Tejedora Grande 2011`,
    enabled: config.toggles.tejidoPisos,
    hhTotal: r2(pisosWeavingHours),
    machineHours: r2(pisosWeavingHours),
    cajaPisosPen: r2(tejidoPisosCaja),
    cajaTechosPen: 0,
    cajaTotalPen: r2(tejidoPisosCaja),
    econPisosPen: r2(tejidoPisosEcon),
    econTechosPen: 0,
    econTotalPen: r2(tejidoPisosEcon),
    detailNote: config.toggles.tejidoPisos
      ? `${pisosQty} u ÷ ${floorTiming.unitsPerHour.toFixed(2)} u/h = ${pisosWeavingHours.toFixed(2)} h · Máq. S/ ${bigWelderRates.cajaRatePerHour.toFixed(2)} caja / S/ ${bigWelderRates.econRatePerHour.toFixed(2)} econ.`
      : 'Desactivado',
  });

  // P5: Tejido Techos (Tejedora Pequena 2011)
  const techosPalletWear = config.toggles.tejidoTechos
    ? techosQty * config.smallWelder.palletWearPenPerUnit
    : 0;
  const tejidoTechosCaja =
    techosWeavingHours * (weaverRates.caja + smallWelderRates.cajaRatePerHour) + techosPalletWear;
  const tejidoTechosEcon =
    techosWeavingHours * (weaverRates.econ + smallWelderRates.econRatePerHour) + techosPalletWear;
  processRows.push({
    key: 'tejidoTechos',
    stepNumber: '05',
    label: `Tejido Techos (${config.techoWidthM.toFixed(2)}×${config.techoLengthM.toFixed(2)} m)`,
    responsible: `${config.weaverOperatorName} · Tejedora Pequeña 2011`,
    enabled: config.toggles.tejidoTechos,
    hhTotal: r2(techosWeavingHours),
    machineHours: r2(techosWeavingHours),
    cajaPisosPen: 0,
    cajaTechosPen: r2(tejidoTechosCaja),
    cajaTotalPen: r2(tejidoTechosCaja),
    econPisosPen: 0,
    econTechosPen: r2(tejidoTechosEcon),
    econTotalPen: r2(tejidoTechosEcon),
    detailNote: config.toggles.tejidoTechos
      ? `${techosQty} u ÷ ${roofUnitsPerHour.toFixed(2)} u/h (${roofUnitsPerDay}/día) = ${techosWeavingHours.toFixed(2)} h · Máq. S/ ${smallWelderRates.cajaRatePerHour.toFixed(2)} caja / S/ ${smallWelderRates.econRatePerHour.toFixed(2)} econ.`
      : 'Desactivado',
  });

  // Supervision Jorge Torres (Encargado de Mallas y Alambres)
  const supRatio = Math.max(0, config.jorgeSupervisionPct) / 100;
  const setupPisosHh = config.toggles.tejidoPisos && pisosQty > 0 ? config.jorgeSetupHoursPerModel : 0;
  const setupTechosHh = config.toggles.tejidoTechos && techosQty > 0 ? config.jorgeSetupHoursPerModel : 0;
  const jorgeSupPisosHh = pisosWeavingHours * supRatio + setupPisosHh;
  const jorgeSupTechosHh = techosWeavingHours * supRatio + setupTechosHh;
  const jorgeSupTotalHh = jorgeSupPisosHh + jorgeSupTechosHh;
  processRows.push({
    key: 'supervision_jorge',
    stepNumber: '05B',
    label: 'Supervisión, Seteo y Control Calidad',
    responsible: 'Jorge Torres (Encargado Mallas y Alambres)',
    enabled: jorgeSupTotalHh > 0,
    hhTotal: r2(jorgeSupTotalHh),
    machineHours: 0,
    cajaPisosPen: r2(jorgeSupPisosHh * jorgeRates.caja),
    cajaTechosPen: r2(jorgeSupTechosHh * jorgeRates.caja),
    cajaTotalPen: r2(jorgeSupTotalHh * jorgeRates.caja),
    econPisosPen: r2(jorgeSupPisosHh * jorgeRates.econ),
    econTechosPen: r2(jorgeSupTechosHh * jorgeRates.econ),
    econTotalPen: r2(jorgeSupTotalHh * jorgeRates.econ),
    detailNote: `${config.jorgeSupervisionPct}% dedicación sobre tejido + ${config.jorgeSetupHoursPerModel} h setup/modelo`,
  });

  // P6A: Recorte Remanentes con Cizalla Manual (Ismael y Gilberto, traslado 7 m)
  const trimRate = Math.max(5, config.trimUnitsPerHourTwoWorkers);
  const trimPisosHh = config.toggles.recorteCizalla && pisosQty > 0 ? (pisosQty / trimRate) * 2 + pisosPallets * (2 / 60) : 0;
  const trimTechosHh = config.toggles.recorteCizalla && techosQty > 0 ? (techosQty / trimRate) * 2 + techosPallets * (2 / 60) : 0;
  processRows.push({
    key: 'recorteCizalla',
    stepNumber: '06A',
    label: 'Traslado 7 m y Recorte Cizalla Manual',
    responsible: 'Ismael & Gilberto (Apilador + Cizalla)',
    enabled: config.toggles.recorteCizalla,
    hhTotal: r2(trimPisosHh + trimTechosHh),
    machineHours: 0,
    cajaPisosPen: r2(trimPisosHh * ayudanteRates.caja),
    cajaTechosPen: r2(trimTechosHh * ayudanteRates.caja),
    cajaTotalPen: r2((trimPisosHh + trimTechosHh) * ayudanteRates.caja),
    econPisosPen: r2(trimPisosHh * ayudanteRates.econ),
    econTechosPen: r2(trimTechosHh * ayudanteRates.econ),
    econTotalPen: r2((trimPisosHh + trimTechosHh) * ayudanteRates.econ),
    detailNote: config.toggles.recorteCizalla
      ? `${trimRate} mallas/h (2 operarios) + traslado apilador 7 m`
      : 'OFF — Cliente realiza el recorte lateral',
  });

  // P6B: Pulido Lateral con Discos Flap (Ismael y Gilberto)
  const polishRate = Math.max(5, config.polishUnitsPerHourTwoWorkers);
  const polishPisosHh = config.toggles.pulidoFlap && pisosQty > 0 ? (pisosQty / polishRate) * 2 : 0;
  const polishTechosHh = config.toggles.pulidoFlap && techosQty > 0 ? (techosQty / polishRate) * 2 : 0;
  const flapPisosCost = config.toggles.pulidoFlap
    ? (pisosQty / 100) * config.flapDiscsPer100Units * config.flapDiscUnitCostPen
    : 0;
  const flapTechosCost = config.toggles.pulidoFlap
    ? (techosQty / 100) * config.flapDiscsPer100Units * config.flapDiscUnitCostPen
    : 0;
  processRows.push({
    key: 'pulidoFlap',
    stepNumber: '06B',
    label: 'Pulido Lateral con Discos Flap',
    responsible: 'Ismael & Gilberto (Amoladora + Flap)',
    enabled: config.toggles.pulidoFlap,
    hhTotal: r2(polishPisosHh + polishTechosHh),
    machineHours: 0,
    cajaPisosPen: r2(polishPisosHh * ayudanteRates.caja + flapPisosCost),
    cajaTechosPen: r2(polishTechosHh * ayudanteRates.caja + flapTechosCost),
    cajaTotalPen: r2((polishPisosHh + polishTechosHh) * ayudanteRates.caja + flapPisosCost + flapTechosCost),
    econPisosPen: r2(polishPisosHh * ayudanteRates.econ + flapPisosCost),
    econTechosPen: r2(polishTechosHh * ayudanteRates.econ + flapTechosCost),
    econTotalPen: r2((polishPisosHh + polishTechosHh) * ayudanteRates.econ + flapPisosCost + flapTechosCost),
    detailNote: config.toggles.pulidoFlap
      ? `${polishRate} mallas/h (2 op.) + ${config.flapDiscsPer100Units} discos/100 u (S/ ${(flapPisosCost + flapTechosCost).toFixed(2)})`
      : 'OFF — Cliente realiza el pulido lateral',
  });

  // P6C: Doblez en Plegadora (4-6 bajadas/piso, 2-3 bajadas/techo)
  const bendsPerPiso = Math.max(0, config.bendingBendsPerPiso ?? 5);
  const bendsPerTecho = Math.max(0, config.bendingBendsPerTecho ?? 2.5);
  const bendsPerHour = Math.max(10, config.bendingBendsPerHour || 90);
  const bendingOps = Math.max(1, Math.min(3, Math.round(config.bendingOperatorsCount || 1)));
  const extraBendOps = Math.max(0, bendingOps - 1);

  const bendsPisosTotal = config.toggles.doblezPlegadora && pisosQty > 0 ? pisosQty * bendsPerPiso : 0;
  const bendsTechosTotal = config.toggles.doblezPlegadora && techosQty > 0 ? techosQty * bendsPerTecho : 0;
  const bendMachineHoursPisos = bendsPisosTotal / bendsPerHour;
  const bendMachineHoursTechos = bendsTechosTotal / bendsPerHour;
  const bendMachineHoursTotal = bendMachineHoursPisos + bendMachineHoursTechos;

  const bendSetupPisosHh =
    config.toggles.doblezPlegadora && pisosQty > 0 && bendsPerPiso > 0
      ? Math.max(0, config.bendingSetupHoursPerModel ?? 0.25)
      : 0;
  const bendSetupTechosHh =
    config.toggles.doblezPlegadora && techosQty > 0 && bendsPerTecho > 0
      ? Math.max(0, config.bendingSetupHoursPerModel ?? 0.25)
      : 0;
  const bendPisosHh = bendMachineHoursPisos * bendingOps + bendSetupPisosHh;
  const bendTechosHh = bendMachineHoursTechos * bendingOps + bendSetupTechosHh;
  const bendTotalHh = bendPisosHh + bendTechosHh;

  const bendCajaPisos =
    bendMachineHoursPisos * (rubenRates.caja + extraBendOps * ayudanteRates.caja + bendCajaMachineHora) +
    bendSetupPisosHh * rubenRates.caja;
  const bendCajaTechos =
    bendMachineHoursTechos * (rubenRates.caja + extraBendOps * ayudanteRates.caja + bendCajaMachineHora) +
    bendSetupTechosHh * rubenRates.caja;
  const bendEconPisos =
    bendMachineHoursPisos * (rubenRates.econ + extraBendOps * ayudanteRates.econ + bendEconMachineHora) +
    bendSetupPisosHh * rubenRates.econ;
  const bendEconTechos =
    bendMachineHoursTechos * (rubenRates.econ + extraBendOps * ayudanteRates.econ + bendEconMachineHora) +
    bendSetupTechosHh * rubenRates.econ;

  const bendingSummary: BendingHourlyBreakdown = {
    machineId: config.bendingMachineId || 'plegadora_jfy',
    machineName: bendMachineEval.Maquina,
    bendsPisosTotal: r2(bendsPisosTotal),
    bendsTechosTotal: r2(bendsTechosTotal),
    machineHoursPisos: r2(bendMachineHoursPisos),
    machineHoursTechos: r2(bendMachineHoursTechos),
    machineHoursTotal: r2(bendMachineHoursTotal),
    hhTotal: r2(bendTotalHh),
    energiaHora: r2(bendEnergiaHora),
    consumiblesMantHora: r2(bendConsumiblesHora),
    operacionCajaHora: r2(bendCajaMachineHora),
    posesionHora: r2(bendPosesionHora),
    tarifaTotalEconHora: r2(bendEconMachineHora),
  };

  processRows.push({
    key: 'doblezPlegadora',
    stepNumber: '06C',
    label: 'Doblez en Plegadora (Bajadas)',
    responsible:
      bendingOps > 1
        ? `Rubén + ${extraBendOps} ayud. · ${bendMachineEval.Maquina}`
        : `Rubén Torres · ${bendMachineEval.Maquina}`,
    enabled: config.toggles.doblezPlegadora,
    hhTotal: r2(bendTotalHh),
    machineHours: r2(bendMachineHoursTotal),
    cajaPisosPen: r2(bendCajaPisos),
    cajaTechosPen: r2(bendCajaTechos),
    cajaTotalPen: r2(bendCajaPisos + bendCajaTechos),
    econPisosPen: r2(bendEconPisos),
    econTechosPen: r2(bendEconTechos),
    econTotalPen: r2(bendEconPisos + bendEconTechos),
    detailNote: config.toggles.doblezPlegadora
      ? `${bendsPisosTotal.toLocaleString('es-PE')} baj. pisos (${bendsPerPiso}/u) + ${bendsTechosTotal.toLocaleString('es-PE')} baj. techos (${bendsPerTecho}/u) @ ${bendsPerHour} baj./h · Máq. S/ ${bendCajaMachineHora.toFixed(2)} caja / S/ ${bendEconMachineHora.toFixed(2)} econ.`
      : 'OFF — Mallas planas sin doblez / cliente realiza el plegado',
  });

  // P7: Precintos y Empaque en Paquetes de 10
  const bundleSize = Math.max(1, config.unitsPerBundle);
  const pisosBundles = pisosQty > 0 ? Math.ceil(pisosQty / bundleSize) : 0;
  const techosBundles = techosQty > 0 ? Math.ceil(techosQty / bundleSize) : 0;
  const zipPisosCost = config.toggles.precintosEmpaque
    ? pisosBundles * config.zipTiesPerBundle * config.zipTieUnitCostPen
    : 0;
  const zipTechosCost = config.toggles.precintosEmpaque
    ? techosBundles * config.zipTiesPerBundle * config.zipTieUnitCostPen
    : 0;
  const bundlePisosHh = config.toggles.precintosEmpaque
    ? (pisosBundles * config.bundlingSecondsPerBundle) / 3600
    : 0;
  const bundleTechosHh = config.toggles.precintosEmpaque
    ? (techosBundles * config.bundlingSecondsPerBundle) / 3600
    : 0;

  processRows.push({
    key: 'precintosEmpaque',
    stepNumber: '07',
    label: `Atado con Precintos (${config.zipTiesPerBundle} por paq. de ${bundleSize})`,
    responsible: 'Planta · Empaque para Camión',
    enabled: config.toggles.precintosEmpaque,
    hhTotal: r2(bundlePisosHh + bundleTechosHh),
    machineHours: 0,
    cajaPisosPen: r2(zipPisosCost + bundlePisosHh * ayudanteRates.caja),
    cajaTechosPen: r2(zipTechosCost + bundleTechosHh * ayudanteRates.caja),
    cajaTotalPen: r2(zipPisosCost + zipTechosCost + (bundlePisosHh + bundleTechosHh) * ayudanteRates.caja),
    econPisosPen: r2(zipPisosCost + bundlePisosHh * ayudanteRates.econ),
    econTechosPen: r2(zipTechosCost + bundleTechosHh * ayudanteRates.econ),
    econTotalPen: r2(zipPisosCost + zipTechosCost + (bundlePisosHh + bundleTechosHh) * ayudanteRates.econ),
    detailNote: config.toggles.precintosEmpaque
      ? `${(pisosBundles + techosBundles) * config.zipTiesPerBundle} precintos (${pisosBundles + techosBundles} paq.) · Mat. S/ ${(zipPisosCost + zipTechosCost).toFixed(2)}`
      : 'OFF — Sin precintos / cliente provee atado',
  });

  // P8: Traslado 25 m y Carga al Camión (Regla <=250 = 3 pers, >250 = 4 pers)
  const transfer25mMin = Math.max(0, config.transfer25mMinutesPerPallet ?? 2.5);
  const dispatchLegs: DispatchLegSummary[] = [];
  if (pisosDelivered + techosDelivered > 0) {
    dispatchLegs.push(
      buildDispatchLeg(
        `Despacho 1 (Realizado · ${pisosDelivered} pisos${techosDelivered > 0 ? ` + ${techosDelivered} techos` : ''})`,
        pisosDelivered + techosDelivered,
        bundleSize,
        config.unitsPerPalletStack,
        config.minutesPerBundleLoading,
        transfer25mMin,
        true
      )
    );
  }

  const totalPending = pisosPending + techosPending;
  if (totalPending > 0) {
    if (
      config.remainingDispatchGrouping === 'dos_camiones_separados' &&
      pisosPending > 0 &&
      techosPending > 0
    ) {
      dispatchLegs.push(
        buildDispatchLeg(
          `Despacho Saldo Pisos (${pisosPending} u)`,
          pisosPending,
          bundleSize,
          config.unitsPerPalletStack,
          config.minutesPerBundleLoading,
          transfer25mMin,
          false
        )
      );
      dispatchLegs.push(
        buildDispatchLeg(
          `Despacho Saldo Techos (${techosPending} u)`,
          techosPending,
          bundleSize,
          config.unitsPerPalletStack,
          config.minutesPerBundleLoading,
          transfer25mMin,
          false
        )
      );
    } else {
      dispatchLegs.push(
        buildDispatchLeg(
          `Despacho Saldo Consolidado (${pisosPending} pisos + ${techosPending} techos)`,
          totalPending,
          bundleSize,
          config.unitsPerPalletStack,
          config.minutesPerBundleLoading,
          transfer25mMin,
          false
        )
      );
    }
  }

  const totalLoadAndTransferHh = config.toggles.trasladoYCarga
    ? dispatchLegs.reduce((acc, leg) => acc + leg.loadingHh + leg.transfer25mHh, 0)
    : 0;
  const loadCajaTotal = totalLoadAndTransferHh * crewMixRates.caja;
  const loadEconTotal = totalLoadAndTransferHh * crewMixRates.econ;

  processRows.push({
    key: 'trasladoYCarga',
    stepNumber: '08',
    label: 'Traslado 25 m y Carga al Camión',
    responsible: 'Cuadrilla (3 pers. ≤250 u · 4 pers. >250 u)',
    enabled: config.toggles.trasladoYCarga,
    hhTotal: r2(totalLoadAndTransferHh),
    machineHours: 0,
    cajaPisosPen: r2(loadCajaTotal * pisoUnitShare),
    cajaTechosPen: r2(loadCajaTotal * techoUnitShare),
    cajaTotalPen: r2(loadCajaTotal),
    econPisosPen: r2(loadEconTotal * pisoUnitShare),
    econTechosPen: r2(loadEconTotal * techoUnitShare),
    econTotalPen: r2(loadEconTotal),
    detailNote: config.toggles.trasladoYCarga
      ? `${dispatchLegs.length} despacho(s) · traslado 25 m (${transfer25mMin} min/pallet) + carga (${dispatchLegs.map((l) => `${l.units}u:${l.workersRequired}p`).join(' + ')})`
      : 'Excluido del alcance',
  });

  // 5. Consolidado por modelo (Pisos y Techos) + Comparador Comercial 35%-50%
  const sumRows = (selector: (r: ProcessCostRow) => number) =>
    processRows.reduce((acc, r) => acc + selector(r), 0);

  const pisosTotalCaja = sumRows((r) => r.cajaPisosPen);
  const pisosTotalEcon = sumRows((r) => r.econPisosPen);
  const techosTotalCaja = sumRows((r) => r.cajaTechosPen);
  const techosTotalEcon = sumRows((r) => r.econTechosPen);

  const marginClamped = Math.min(0.75, Math.max(0.05, config.targetMarginPct));
  const qualityMultiplier = 1 + Math.max(0, config.qualityPositioningPremiumPct) / 100;

  const buildModelEcon = (
    modelKey: 'pisos' | 'techos',
    label: string,
    dimensionsLabel: string,
    qty: number,
    deliveredQty: number,
    pendingQty: number,
    weavingHoursTotal: number,
    unitsPerHour: number,
    unitsPerDay: number,
    totalCajaPen: number,
    totalEconPen: number,
    currentTariffPen: number
  ): ModelUnitEconomics => {
    const unitCaja = qty > 0 ? totalCajaPen / qty : 0;
    const unitEcon = qty > 0 ? totalEconPen / qty : 0;
    const basisUnit = config.pricingBasis === 'caja' ? unitCaja : unitEcon;

    const priceAtMargin = (cost: number, margin: number) =>
      cost > 0 ? (cost / (1 - margin)) * qualityMultiplier : 0;

    const suggestedPrice = priceAtMargin(basisUnit, marginClamped);
    const gap = suggestedPrice - currentTariffPen;
    const increasePct = currentTariffPen > 0 ? (gap / currentTariffPen) * 100 : 0;
    const actualMarginEcon =
      currentTariffPen > 0 ? ((currentTariffPen - unitEcon) / currentTariffPen) * 100 : 0;
    const actualMarginCaja =
      currentTariffPen > 0 ? ((currentTariffPen - unitCaja) / currentTariffPen) * 100 : 0;

    let statusVsCurrent: ModelUnitEconomics['statusVsCurrent'] = 'saludable';
    if (currentTariffPen < unitCaja) {
      statusVsCurrent = 'perdida_caja';
    } else if (currentTariffPen < unitEcon) {
      statusVsCurrent = 'perdida_economica';
    } else if (actualMarginEcon < marginClamped * 100 - 1) {
      statusVsCurrent = 'margen_bajo';
    }

    return {
      modelKey,
      label,
      dimensionsLabel,
      qty,
      deliveredQty,
      pendingQty,
      weavingHoursTotal: r2(weavingHoursTotal),
      weavingShiftDays: r2(weavingHoursTotal / weekdayNetHours),
      unitsPerHour: r2(unitsPerHour),
      unitsPerDay: r2(unitsPerDay),
      totalCajaPen: r2(totalCajaPen),
      totalEconPen: r2(totalEconPen),
      unitCajaPen: r2(unitCaja),
      unitEconPen: r2(unitEcon),
      suggestedPriceAtMarginPen: r2(suggestedPrice),
      suggestedPriceEcon35Pen: r2(priceAtMargin(unitEcon, 0.35)),
      suggestedPriceEcon40Pen: r2(priceAtMargin(unitEcon, 0.4)),
      suggestedPriceEcon45Pen: r2(priceAtMargin(unitEcon, 0.45)),
      suggestedPriceEcon50Pen: r2(priceAtMargin(unitEcon, 0.5)),
      suggestedPriceCajaAtMarginPen: r2(priceAtMargin(unitCaja, marginClamped)),
      currentTariffPen: r2(currentTariffPen),
      gapVsCurrentPen: r2(gap),
      increasePctNeeded: r2(increasePct),
      actualMarginEconAtCurrentPct: r2(actualMarginEcon),
      actualMarginCajaAtCurrentPct: r2(actualMarginCaja),
      statusVsCurrent,
    };
  };

  const pisos = buildModelEcon(
    'pisos',
    'Malla de Piso (Jaula Avícola)',
    `${config.pisoWidthM.toFixed(2)} m × ${config.pisoLengthM.toFixed(2)} m`,
    pisosQty,
    pisosDelivered,
    pisosPending,
    pisosWeavingHours,
    floorTiming.unitsPerHour,
    floorTiming.unitsPerShiftDay,
    pisosTotalCaja,
    pisosTotalEcon,
    config.currentTariffPisoPen
  );

  const techos = buildModelEcon(
    'techos',
    'Malla de Techo (Jaula Avícola)',
    `${config.techoWidthM.toFixed(2)} m × ${config.techoLengthM.toFixed(2)} m`,
    techosQty,
    techosDelivered,
    techosPending,
    techosWeavingHours,
    roofUnitsPerHour,
    roofUnitsPerDay,
    techosTotalCaja,
    techosTotalEcon,
    config.currentTariffTechoPen
  );

  const totalCajaPen = r2(pisosTotalCaja + techosTotalCaja);
  const totalEconPen = r2(pisosTotalEcon + techosTotalEcon);
  const totalLaborHh = r2(sumRows((r) => r.hhTotal));

  const totalRevenueSuggestedPen = r2(
    pisos.suggestedPriceAtMarginPen * pisosQty + techos.suggestedPriceAtMarginPen * techosQty
  );
  const totalRevenueCurrentTariffPen = r2(
    config.currentTariffPisoPen * pisosQty + config.currentTariffTechoPen * techosQty
  );
  const revenueDeltaPen = r2(totalRevenueSuggestedPen - totalRevenueCurrentTariffPen);
  const revenueDeltaPct =
    totalRevenueCurrentTariffPen > 0
      ? r2((revenueDeltaPen / totalRevenueCurrentTariffPen) * 100)
      : 0;
  const igvSuggestedPen = r2(totalRevenueSuggestedPen * 0.18);
  const totalWithIgvSuggestedPen = r2(totalRevenueSuggestedPen + igvSuggestedPen);
  const detraccion10Pen =
    totalWithIgvSuggestedPen > 700 ? Math.round(totalWithIgvSuggestedPen * 0.1) : 0;
  const netoCuentaCorrientePen = r2(totalWithIgvSuggestedPen - detraccion10Pen);

  const profitCajaAtSuggestedPen = r2(totalRevenueSuggestedPen - totalCajaPen);
  const profitEconAtSuggestedPen = r2(totalRevenueSuggestedPen - totalEconPen);
  const marginCajaAtSuggestedPct =
    totalRevenueSuggestedPen > 0
      ? r2((profitCajaAtSuggestedPen / totalRevenueSuggestedPen) * 100)
      : 0;
  const marginEconAtSuggestedPct =
    totalRevenueSuggestedPen > 0
      ? r2((profitEconAtSuggestedPen / totalRevenueSuggestedPen) * 100)
      : 0;

  const profitCajaAtCurrentPen = r2(totalRevenueCurrentTariffPen - totalCajaPen);
  const profitEconAtCurrentPen = r2(totalRevenueCurrentTariffPen - totalEconPen);
  const marginEconAtCurrentPct =
    totalRevenueCurrentTariffPen > 0
      ? r2((profitEconAtCurrentPen / totalRevenueCurrentTariffPen) * 100)
      : 0;

  // 6. Textos comerciales listos para Emisor y PDF
  const scopeBullets: string[] = [];
  if (config.toggles.descarga) {
    scopeBullets.push(
      `Recepción y descarga de material provisto por el cliente (${unloadTripsPisos} viaje(s) pisos + ${unloadTripsTechos} viaje(s) techos en planta VES).`
    );
  }
  if (config.toggles.enderezadoraJorge) {
    scopeBullets.push(
      `Enderezado y corte a medida de alambre en rollo (rendimiento planta ${config.straightenerKgPerRoll} kg / ${config.straightenerHoursPerRoll} h).`
    );
  }
  if (config.toggles.tejidoPisos && pisosQty > 0) {
    scopeBullets.push(
      `Electrosoldado / tejido de ${pisosQty} mallas de piso (${config.pisoWidthM.toFixed(2)} m × ${config.pisoLengthM.toFixed(2)} m) con control de calidad de punto.`
    );
  }
  if (config.toggles.tejidoTechos && techosQty > 0) {
    scopeBullets.push(
      `Electrosoldado / tejido de ${techosQty} mallas de techo (${config.techoWidthM.toFixed(2)} m × ${config.techoLengthM.toFixed(2)} m) en tejedora dedicada.`
    );
  }
  if (config.toggles.recorteCizalla) {
    scopeBullets.push('Recorte manual de remanentes laterales con cizalla.');
  }
  if (config.toggles.pulidoFlap) {
    scopeBullets.push('Pulido lateral de terminaciones con discos flap para acabado liso.');
  }
  if (config.toggles.doblezPlegadora) {
    scopeBullets.push(
      `Doblez / plegado en ${bendMachineEval.Maquina} (${bendsPerPiso} bajadas/piso y ${bendsPerTecho} bajadas/techo).`
    );
  }
  if (config.toggles.precintosEmpaque) {
    scopeBullets.push(
      `Empaquetado en atados de ${bundleSize} unidades con ${config.zipTiesPerBundle} precintos plásticos por paquete, apilados en pallets.`
    );
  }
  if (config.toggles.trasladoYCarga) {
    scopeBullets.push(
      'Traslado interno a zona de despacho (25 m) y estiba/carga en camión del cliente.'
    );
  }
  if (config.toggles.almacenajeEstadia) {
    scopeBullets.push(
      `Incluye hasta ${config.freeStorageDaysClause} días calendario de custodia libre tras aviso de lote listo; pasado ese plazo aplica tarifa de estadía de S/ ${config.overstayFeePerPalletDayPen.toFixed(2)} por pallet/día.`
    );
  }

  const exclusionBullets: string[] = [
    'El cliente suministra el material (alambre / varillas) bajo su responsabilidad.',
  ];
  if (!config.toggles.enderezadoraJorge) {
    exclusionBullets.push(
      'NO incluye enderezado ni corte de alambre: el cliente entrega las varillas ya enderezadas y cortadas a medida.'
    );
  }
  if (!config.toggles.recorteCizalla && !config.toggles.pulidoFlap) {
    exclusionBullets.push(
      'NO incluye recorte de remanentes ni pulido lateral (acabado a cargo del cliente).'
    );
  } else if (!config.toggles.pulidoFlap) {
    exclusionBullets.push('NO incluye pulido lateral con discos flap.');
  } else if (!config.toggles.recorteCizalla) {
    exclusionBullets.push('NO incluye recorte de remanentes con cizalla.');
  }
  if (!config.toggles.doblezPlegadora) {
    exclusionBullets.push('NO incluye doblez / plegado de mallas (entrega plana).');
  }
  exclusionBullets.push(
    'Precios expresados en Soles (S/), no incluyen IGV (18%) ni flete.' +
      (detraccion10Pen > 0
        ? ` Aplica Detracción SUNAT 10% (Anexo 3 · Cód. 025 Fabricación por encargo): S/ ${detraccion10Pen.toLocaleString('es-PE')} a Cta. BN + S/ ${netoCuentaCorrientePen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} a Cta. Cte.`
        : '')
  );

  const negotiationArguments: string[] = [
    `Calidad de soldadura superior y repetibilidad geométrica: el cliente mantiene su maquila con Estrumetal porque otros talleres no logran la misma resistencia de punto ni escuadre en mallas de jaulas.`,
    `Ocupación real de planta en VES: este pedido inmoviliza ~${storageAreaEffectiveM2.toFixed(1)} m² durante ${config.storageDaysTotal} días (S/ ${storageEconTotal.toFixed(2)} de costo económico de espacio a S/ ${rentM2MonthPen.toFixed(0)}/m²·mes), más cláusula explícita de S/ ${config.overstayFeePerPalletDayPen.toFixed(2)}/pallet·día por recojo tardío.`,
    `Alto consumo energético y consumibles de cobre: las tejedoras consumen ${bigWelderRates.effectiveKw.toFixed(1)} kW y ${smallWelderRates.effectiveKw.toFixed(1)} kW efectivos más reposición de electrodos/barras de cobre macizo (${config.bigWelder.copperBarLengthCm}×${config.bigWelder.copperBarWidthCm}×${config.bigWelder.copperBarHeightCm} cm) y mantenimiento especializado.`,
    `Impacto de actualizar la tarifa al ${Math.round(marginClamped * 100)}% de margen: la venta del pedido pasa de S/ ${totalRevenueCurrentTariffPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} a S/ ${totalRevenueSuggestedPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} (+S/ ${revenueDeltaPen.toLocaleString('es-PE', { minimumFractionDigits: 2 })} de utilidad protegida).`,
  ];

  return {
    weekdayNetHours: r2(weekdayNetHours),
    saturdayNetHours: r2(saturdayNetHours),
    weeklyHours,
    floorTiming,
    roofUnitsPerHour: r4(roofUnitsPerHour),
    roofMinutesPerUnit: r2(roofMinutesPerUnit),
    overheadCajaPorHh: r2(overheadCajaPorHh),
    alquilerPlantaPorHh: r2(alquilerPlantaPorHh),
    workerRates: {
      geiserDirect: r2(realWorkers.geiserDirect),
      gustavoDirect: r2(realWorkers.gustavoDirect),
      jorgeDirect: r2(realWorkers.jorgeDirect),
      rubenDirect: r2(realWorkers.rubenDirect),
      ayudanteDirect: r2(ayudanteDirect),
      weaverCaja: r2(weaverRates.caja),
      weaverEcon: r2(weaverRates.econ),
      jorgeCaja: r2(jorgeRates.caja),
      jorgeEcon: r2(jorgeRates.econ),
      rubenCaja: r2(rubenRates.caja),
      rubenEcon: r2(rubenRates.econ),
      ayudanteCaja: r2(ayudanteRates.caja),
      ayudanteEcon: r2(ayudanteRates.econ),
      crewMixCaja: r2(crewMixRates.caja),
      crewMixEcon: r2(crewMixRates.econ),
    },
    bigWelderRates,
    smallWelderRates,
    bendingSummary,
    storageAreaAutoM2,
    storageAreaEffectiveM2: r2(storageAreaEffectiveM2),
    storageTotalPallets,
    storageCostPerDayEconPen: r2(storageCostPerDayEconPen),
    dispatchLegs,
    processRows,
    pisos,
    techos,
    totals: {
      totalUnits,
      totalWeavingHours: r2(totalWeavingHours),
      totalWeavingShiftDays: r2(totalWeavingHours / weekdayNetHours),
      totalLaborHh,
      totalCajaPen,
      totalEconPen,
      totalRevenueSuggestedPen,
      totalRevenueCurrentTariffPen,
      revenueDeltaPen,
      revenueDeltaPct,
      igvSuggestedPen,
      totalWithIgvSuggestedPen,
      detraccion10Pen,
      netoCuentaCorrientePen,
      profitCajaAtSuggestedPen,
      profitEconAtSuggestedPen,
      marginCajaAtSuggestedPct,
      marginEconAtSuggestedPct,
      profitCajaAtCurrentPen,
      profitEconAtCurrentPen,
      marginEconAtCurrentPct,
    },
    scopeBullets,
    exclusionBullets,
    negotiationArguments,
  };
}

export function buildMeshServiceCsv(
  config: MeshServiceOrderConfig,
  result: MeshServiceEconomicsResult
): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines: string[] = [];
  lines.push(
    ['SECCION', 'CONCEPTO', 'DETALLE', 'HORAS_HH', 'CAJA_PISOS_S', 'CAJA_TECHOS_S', 'ECON_PISOS_S', 'ECON_TECHOS_S', 'TOTAL_ECON_S']
      .map(esc)
      .join(',')
  );

  for (const row of result.processRows) {
    lines.push(
      [
        `PROCESO ${row.stepNumber}`,
        row.label,
        `${row.enabled ? 'ACTIVO' : 'OFF'} · ${row.detailNote}`,
        row.hhTotal.toFixed(2),
        row.cajaPisosPen.toFixed(2),
        row.cajaTechosPen.toFixed(2),
        row.econPisosPen.toFixed(2),
        row.econTechosPen.toFixed(2),
        row.econTotalPen.toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  }

  lines.push('');
  lines.push(
    [
      'RESUMEN MODELO',
      'CANTIDAD',
      'COSTO_CAJA_UNIT',
      'COSTO_ECON_UNIT',
      'TARIFA_ACTUAL',
      `PRECIO_SUGERIDO_${Math.round(config.targetMarginPct * 100)}PCT`,
      'BRECHA_UNIT',
      'SUBIDA_PCT',
      'TOTAL_VENTA_SUG_S',
    ]
      .map(esc)
      .join(',')
  );

  for (const m of [result.pisos, result.techos]) {
    lines.push(
      [
        `${m.label} (${m.dimensionsLabel})`,
        m.qty,
        m.unitCajaPen.toFixed(2),
        m.unitEconPen.toFixed(2),
        m.currentTariffPen.toFixed(2),
        m.suggestedPriceAtMarginPen.toFixed(2),
        m.gapVsCurrentPen.toFixed(2),
        `${m.increasePctNeeded.toFixed(1)}%`,
        (m.suggestedPriceAtMarginPen * m.qty).toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  }

  return lines.join('\n');
}
