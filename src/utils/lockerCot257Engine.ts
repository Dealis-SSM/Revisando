import { REAL_GRIST_WORKERS } from '../data/gristRealData';
import {
  CelindiParamPintura,
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
  EstrumetalMaquina,
  EstrumetalParametros,
} from './gristDataLoader';
import {
  calculateUnifiedCelindiOvenEconomics,
  calculateUnifiedPlantRates,
} from './economicCostingEngine';
import { ExcelCostSheetConfig } from './excelProductionCosting';
import { QuotationLineItem } from './quotationSkillEngine';

export type LockerCot257ScenarioId = 'piloto_30' | 'serie_200' | 'programa_230';

export interface LockerJfyPartSpec {
  id: string;
  name: string;
  runHoursBase30: number; // Rubén's measured run time for 30 units (excluding 10-min setup)
  bendsPerPiece: number | null;
  setupMinutes: number; // Fixed 10 min per operation regardless of lot size
  note: string;
}

export interface LockerBomItemSpec {
  id: string;
  name: string;
  unitLabel: string;
  qtyBase30: number;
  unitPriceSinIgvPen: number;
  category: 'acero' | 'herraje' | 'pintura';
  note: string;
}

export interface LockerCot257Config {
  quoteCode: string;
  clientName: string;
  clientRuc: string;
  projectTitle: string;

  // Scenario & quantities
  activeScenario: LockerCot257ScenarioId;
  pilotQty: number; // 30 und
  confirmedFollowUpQty: number; // 200 und in 2 months

  // Work shift & labor toggles
  horasJornadaNormal: number; // 8.5 h/día
  useObjetivoPayroll: boolean;
  incluirAyudanteLaser: boolean; // Default ON with toggle to turn OFF
  joseLaserChaMode: 'grist_jose' | 'especialista_laser';
  joseLaserCustomCha: number; // Editable override if desired

  // Process base times for 30 units (editable)
  guillotinaDiasBase30: number; // 1 día, 1 persona
  laserDiasBase30: number; // 2 días
  laserBalonesO2Base30: number; // 10 balones de oxígeno
  precioBalonO2SinIgvPen: number; // S/ 60.00 s/IGV (Grist S/ 495.60 c/IGV / 7)
  prensaTarjeteroHorasBase30: number; // 1 h
  prensaBisagrasHorasBase30: number; // 2 h
  soldaduraDiasBase30: number; // 2 días
  soldaduraPersonas: number; // 3 personas
  pulidoPersonas: number; // 2 personas
  pulidoHorasBase30: number; // 2 horas
  pulidoDiscosFlapBase30: number; // 4 discos flap
  precioDiscoFlapSinIgvPen: number; // S/ 5.20 s/IGV

  // Painting / Celindi oven
  lockersPorHorneadaCompleta: number; // 60 lockers per full bake (corrected)
  horneadaCompartida: boolean; // true -> 0.5 bake for 30 lockers; false -> 1.0 dedicated bake
  pinturaHorasCicloHorneada: number; // 2.5 h labor cycle per full bake (Edi + 1 helper)
  pinturaPersonas: number; // 2 personas (Edi + ayudante)

  // Materials (all SIN IGV) & Almacén 1 custody
  bomItems: LockerBomItemSpec[];
  incluirRecargoAlmacen1: boolean; // +8% VES Almacén 1 material custody in economic view

  // JFY 10-part bending breakdown (Rubén)
  jfyParts: LockerJfyPartSpec[];

  // Capex / Reactivation Investments (all SIN IGV)
  electrodosQty: number; // 3 electrodos punta
  electrodoPrecioSinIgvPen: number; // S/ 450.00 c/u = S/ 1,350
  electrodosAmortizarEnLockers: number; // 230 lockers (30 + 200)

  tinasQuimicosUsdSinIgv: number; // US$ 1,664.00 (3 tinas PT-0201 y PT-0301)
  tipoCambioUsd: number; // 3.67 PEN/USD (editable)
  horneadasAnualesCelindi: number; // 23/mes * 12 = 276 horneadas/año

  // Commercial margin target
  margenObjetivoEconomicoPct: number; // 0.30 (30% default)
}

export interface LockerJfyPartResult {
  id: string;
  name: string;
  bendsPerPiece: number | null;
  note: string;
  setupHours: number;
  runHours: number;
  totalHours: number;
  laborPen: number;
  machineCajaPen: number;
  machineEconPen: number;
  totalCajaPen: number;
  totalEconPen: number;
}

export interface LockerBomLineResult {
  id: string;
  name: string;
  unitLabel: string;
  category: 'acero' | 'herraje' | 'pintura';
  qtyLot: number;
  qtyPerLocker: number;
  unitPriceSinIgvPen: number;
  subtotalCajaPen: number;
  almacenSurchargePen: number;
  subtotalEconPen: number;
  note: string;
}

export interface LockerProcessStageResult {
  id: string;
  stepNumber: number;
  stage: string;
  machineLabel: string;
  crewLabel: string;
  machineHours: number;
  laborHh: number;
  consumablesPen: number;
  laborPen: number;
  machineCajaPen: number;
  machinePosesionPen: number;
  totalCajaPen: number;
  totalEconPen: number;
  note: string;
}

export interface LockerPricingTier {
  id: string;
  label: string;
  subtitle: string;
  targetEconMarginPct: number;
  unitPriceSinIgvPen: number;
  lotSubtotalSinIgvPen: number;
  igvPen: number;
  lotTotalConIgvPen: number;
  profitCajaPen: number;
  profitCajaPct: number;
  profitEconPen: number;
  profitEconPct: number;
  isSelectedTarget: boolean;
}

export interface LockerLotScenarioResult {
  scenarioId: LockerCot257ScenarioId;
  label: string;
  qty: number;
  lotRunsCount: number; // 1 for 30 or 200; 2 for 230 (pilot + follow-up)
  bakesUsed: number;

  // Materials
  bomLines: LockerBomLineResult[];
  materialsCajaPen: number;
  almacen1SurchargePen: number;
  materialsEconPen: number;

  // JFY 10-part bending detail
  jfyParts: LockerJfyPartResult[];
  jfySetupHours: number;
  jfyRunHours: number;
  jfyTotalHours: number;
  jfyDaysEquiv: number;

  // Process route (7 stages)
  stages: LockerProcessStageResult[];
  totalDirectHh: number;
  totalMachineHours: number;
  totalLaborPen: number;
  totalConsumablesPen: number;
  totalMachineCajaPen: number;
  totalMachinePosesionPen: number;

  // Plant indirects & VES rent
  indirectosCajaPen: number;
  alquilerPlantaMetalEconPen: number;
  alquilerPinturaEconPen: number;

  // Amortizations allocated to this scenario
  electrodosAmortPen: number;
  electrodosPerLockerPen: number;
  tinasQuimicosAmortPen: number;
  tinasQuimicosPerBakePen: number;

  // Totals (Caja vs Económico VES)
  totalCajaPen: number;
  totalEconPen: number;
  unitCajaPen: number;
  unitEconPen: number;

  // Recommended commercial pricing at target margin
  recommendedUnitSinIgvPen: number;
  recommendedSubtotalSinIgvPen: number;
  recommendedIgvPen: number;
  recommendedTotalConIgvPen: number;
  recommendedProfitCajaPen: number;
  recommendedProfitCajaPct: number;
  recommendedProfitEconPen: number;
  recommendedProfitEconPct: number;

  // Pricing ladder
  tiers: LockerPricingTier[];
}

export interface LockerCot257EvaluationResult {
  config: LockerCot257Config;
  rates: {
    alexanderCha: number;
    joseLaserCha: number;
    rubenCha: number;
    eslanderCha: number;
    ediCha: number;
    ayudanteCha: number;
    prensaOperarioCha: number;
    soldaduraCrewAvgCha: number;
    pinturaCrewAvgCha: number;
    indirectosLimpiosHh: number;
    alquilerPlantaMetalHh: number;
    recargoAlmacen1Pct: number;
    celindiMarginalBake: number;
    celindiPosesionBake: number;
    celindiAlquilerBake: number;
    celindiHorneadasMes: number;
    machines: {
      durma: { op: number; pos: number; total: number };
      laser: { op: number; pos: number; total: number };
      excentrica: { op: number; pos: number; total: number };
      jfy: { op: number; pos: number; total: number };
      punto: { op: number; pos: number; total: number };
    };
  };
  investments: {
    electrodosTotalSinIgvPen: number;
    electrodosAmortUnitPen: number;
    tinasTotalUsdSinIgv: number;
    tinasTotalPenSinIgv: number;
    tinasAmortPerBakePen: number;
    capexUpfrontTotalPen: number;
    pilotDirectPurchasesPen: number; // Pilot materials + O2 + flap discs
    day1CashRequiredPen: number; // Capex upfront + pilot materials & consumables
    pilotRevenueRecoversPctOfDay1: number;
  };
  piloto30: LockerLotScenarioResult;
  serie200: LockerLotScenarioResult;
  programa230: LockerLotScenarioResult;
  active: LockerLotScenarioResult;
  laserHelperDelta: {
    hhSavedWhenOff: number;
    cajaSavedWhenOff: number;
    econSavedWhenOff: number;
    unitEconDeltaPen: number;
  };
  commercialNotes: string[];
}

export function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

export function fmtPen2(v: number): string {
  return `S/ ${v.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtPen0(v: number): string {
  return `S/ ${Math.round(v).toLocaleString('en-US')}`;
}

function getWorkerCha(nameFragment: string, useObjetivo: boolean, fallback: number): number {
  const w = REAL_GRIST_WORKERS.find((x) =>
    x.nombre.toLowerCase().includes(nameFragment.toLowerCase())
  );
  if (!w) return fallback;
  return useObjetivo ? w.costoHoraObjetivoPen : w.costoHoraActualPen;
}

function resolveMachineRate(
  maquinas: EstrumetalMaquina[],
  matcher: (m: EstrumetalMaquina) => boolean,
  fallbackOp: number,
  fallbackPos: number
): { op: number; pos: number; total: number } {
  const found = maquinas.find(matcher);
  if (!found) {
    return { op: round2(fallbackOp), pos: round2(fallbackPos), total: round2(fallbackOp + fallbackPos) };
  }
  const op = found.Costo_operacion_hora > 0 ? found.Costo_operacion_hora : fallbackOp;
  const pos = found.Costo_posesion_hora > 0 ? found.Costo_posesion_hora : fallbackPos;
  return { op: round2(op), pos: round2(pos), total: round2(op + pos) };
}

export const DEFAULT_LOCKER_JFY_PARTS: LockerJfyPartSpec[] = [
  {
    id: 'jfy-puerta',
    name: 'Puerta',
    runHoursBase30: 1.5,
    bendsPerPiece: null,
    setupMinutes: 10,
    note: 'Estimación Rubén · 30 und',
  },
  {
    id: 'jfy-omega',
    name: 'Omega',
    runHoursBase30: 0.5,
    bendsPerPiece: 2,
    setupMinutes: 10,
    note: '2 dobleces / pieza',
  },
  {
    id: 'jfy-cerrojo',
    name: 'Cerrojo',
    runHoursBase30: 1.0,
    bendsPerPiece: null,
    setupMinutes: 10,
    note: 'Estimación Rubén · 30 und',
  },
  {
    id: 'jfy-lat-der',
    name: 'Lateral Derecho',
    runHoursBase30: 2.5,
    bendsPerPiece: 6,
    setupMinutes: 10,
    note: '6 dobleces / pieza',
  },
  {
    id: 'jfy-lat-izq',
    name: 'Lateral Izquierdo',
    runHoursBase30: 2.0,
    bendsPerPiece: 5,
    setupMinutes: 10,
    note: '5 dobleces / pieza',
  },
  {
    id: 'jfy-superior',
    name: 'Superior',
    runHoursBase30: 3.5,
    bendsPerPiece: 9,
    setupMinutes: 10,
    note: '9 dobleces / pieza (pieza más crítica)',
  },
  {
    id: 'jfy-division',
    name: 'División',
    runHoursBase30: 2.0,
    bendsPerPiece: 5,
    setupMinutes: 10,
    note: '5 dobleces / pieza',
  },
  {
    id: 'jfy-espaldar',
    name: 'Espaldar',
    runHoursBase30: 40 / 60, // 40 minutos exactos
    bendsPerPiece: 2,
    setupMinutes: 10,
    note: '40 min corrida · 2 dobleces / pieza',
  },
  {
    id: 'jfy-base',
    name: 'Base',
    runHoursBase30: 2.0,
    bendsPerPiece: 5,
    setupMinutes: 10,
    note: '5 dobleces / pieza',
  },
  {
    id: 'jfy-contracerrojo',
    name: 'ContraCerrojo',
    runHoursBase30: 0.5,
    bendsPerPiece: 3,
    setupMinutes: 10,
    note: '3 dobleces · se dobla de dos en dos',
  },
];

export const DEFAULT_LOCKER_BOM_ITEMS: LockerBomItemSpec[] = [
  {
    id: 'bom-laf-1mm',
    name: 'Plancha LAF 1.0 mm',
    unitLabel: 'plancha',
    qtyBase30: 33,
    unitPriceSinIgvPen: 72.3,
    category: 'acero',
    note: '1.10 planchas por locker (cuerpo, puerta, divisiones)',
  },
  {
    id: 'bom-laf-06mm',
    name: 'Plancha LAF 0.6 mm (1/4 und)',
    unitLabel: '1/4 pl.',
    qtyBase30: 1,
    unitPriceSinIgvPen: 17.81,
    category: 'acero',
    note: '1/4 de plancha para lote de 30 und (S/ 17.81 s/IGV)',
  },
  {
    id: 'bom-bisagras',
    name: 'Bisagras 1" 1/2',
    unitLabel: 'und',
    qtyBase30: 30,
    unitPriceSinIgvPen: 3.9,
    category: 'herraje',
    note: '1 unidad por locker',
  },
  {
    id: 'bom-pintura-ral7035',
    name: 'Pintura Polvo RAL 7035 Gofrado',
    unitLabel: 'caja',
    qtyBase30: 2,
    unitPriceSinIgvPen: 370.0,
    category: 'pintura',
    note: '2 cajas para 30 lockers (S/ 370.00 s/IGV c/caja)',
  },
];

export function createDefaultLockerCot257Config(
  parametrosPlanta: EstrumetalParametros = DEFAULT_PARAMETROS_ESTRUMETAL,
  paramPintura: CelindiParamPintura = DEFAULT_PARAM_PINTURA
): LockerCot257Config {
  const horneadasMes = Math.max(1, paramPintura.Horneadas_actuales_mes || 23);
  return {
    quoteCode: 'COT-257-2026',
    clientName: 'Shop Smart',
    clientRuc: '',
    projectTitle: 'Lockers Metálicos para Colegio (RAL 7035 Gofrado)',

    activeScenario: 'piloto_30',
    pilotQty: 30,
    confirmedFollowUpQty: 200,

    horasJornadaNormal: 8.5,
    useObjetivoPayroll: false,
    incluirAyudanteLaser: true,
    joseLaserChaMode: 'grist_jose',
    joseLaserCustomCha: 7.48,

    guillotinaDiasBase30: 1,
    laserDiasBase30: 2,
    laserBalonesO2Base30: 10,
    precioBalonO2SinIgvPen: 60.0,
    prensaTarjeteroHorasBase30: 1,
    prensaBisagrasHorasBase30: 2,
    soldaduraDiasBase30: 2,
    soldaduraPersonas: 3,
    pulidoPersonas: 2,
    pulidoHorasBase30: 2,
    pulidoDiscosFlapBase30: 4,
    precioDiscoFlapSinIgvPen: 5.2,

    lockersPorHorneadaCompleta: 60,
    horneadaCompartida: true,
    pinturaHorasCicloHorneada: 2.5,
    pinturaPersonas: 2,

    bomItems: DEFAULT_LOCKER_BOM_ITEMS.map((item) => ({ ...item })),
    incluirRecargoAlmacen1: true,

    jfyParts: DEFAULT_LOCKER_JFY_PARTS.map((p) => ({ ...p })),

    electrodosQty: 3,
    electrodoPrecioSinIgvPen: 450.0,
    electrodosAmortizarEnLockers: 230,

    tinasQuimicosUsdSinIgv: 1664.0,
    tipoCambioUsd: parametrosPlanta.Tipo_cambio_inmueble || 3.67,
    horneadasAnualesCelindi: horneadasMes * 12,

    margenObjetivoEconomicoPct: 0.3,
  };
}

export function evaluateLockerCot257(
  config: LockerCot257Config,
  parametrosPlanta: EstrumetalParametros = DEFAULT_PARAMETROS_ESTRUMETAL,
  paramPintura: CelindiParamPintura = DEFAULT_PARAM_PINTURA,
  maquinas: EstrumetalMaquina[] = []
): LockerCot257EvaluationResult {
  const unified = calculateUnifiedPlantRates(parametrosPlanta, maquinas);
  const celindi = calculateUnifiedCelindiOvenEconomics(paramPintura, parametrosPlanta, maquinas);

  // Clean indirects EXCLUDING plant payroll & machine depreciation
  const cleanIndirectPoolNoPayroll =
    unified.fijosLimpiosMes +
    (parametrosPlanta.CIF_mes || 0) +
    (parametrosPlanta.Oficina_mes || 0);
  const indirectosLimpiosHh = round2(
    cleanIndirectPoolNoPayroll / Math.max(1, unified.hhFacturablesMes)
  ); // ~ S/ 6.60 / HH
  const alquilerPlantaMetalHh = round2(unified.sobrecostoAlquilerHh); // ~ S/ 13.38 / HH
  const recargoAlmacen1Pct = config.incluirRecargoAlmacen1
    ? unified.facility.recargoAlmacen1Pct
    : 0;

  // Real plant worker CHA rates
  const alexanderCha = getWorkerCha('Alexander', config.useObjetivoPayroll, 12.8);
  const joseGristCha = getWorkerCha('Benjam', config.useObjetivoPayroll, 7.48);
  const joseLaserCha =
    config.joseLaserChaMode === 'especialista_laser'
      ? alexanderCha
      : config.joseLaserCustomCha > 0
        ? config.joseLaserCustomCha
        : joseGristCha;
  const rubenCha = getWorkerCha('Rubén', config.useObjetivoPayroll, 12.01);
  const eslanderCha = getWorkerCha('Eslander', config.useObjetivoPayroll, 15.45);
  const ediCha = getWorkerCha('Edi', config.useObjetivoPayroll, 17.65);
  const ayudanteCha = getWorkerCha('Ismael', config.useObjetivoPayroll, 7.15);
  const prensaOperarioCha = getWorkerCha('Geiser', config.useObjetivoPayroll, 11.32);

  // Soldadura Punto crew: 1 Maestro Armador (Eslander) + remaining helpers
  const soldPersonas = Math.max(1, Math.round(config.soldaduraPersonas));
  const soldaduraCrewAvgCha = round2(
    (eslanderCha + Math.max(0, soldPersonas - 1) * ayudanteCha) / soldPersonas
  );
  // Pintura Celindi crew: 1 Maestro Pintor (Edi) + remaining helpers
  const pintPersonas = Math.max(1, Math.round(config.pinturaPersonas));
  const pinturaCrewAvgCha = round2(
    (ediCha + Math.max(0, pintPersonas - 1) * ayudanteCha) / pintPersonas
  );

  // Real plant machines (Grist Op / Pos)
  const durmaRate = resolveMachineRate(
    maquinas,
    (m) => m.id === 8 || m.Maquina.toLowerCase().includes('durma'),
    10.25,
    19.03
  );
  const laserRate = resolveMachineRate(
    maquinas,
    (m) => m.id === 1 || m.Maquina.toLowerCase().includes('laser'),
    32.7,
    30.45
  );
  const excentricaRate = resolveMachineRate(
    maquinas,
    (m) => m.id === 12 || m.Maquina.toLowerCase().includes('excéntrica') || m.Maquina.toLowerCase().includes('excentrica'),
    7.08,
    4.77
  );
  const jfyRate = resolveMachineRate(
    maquinas,
    (m) => m.id === 6 || m.Maquina.toLowerCase().includes('jfy'),
    13.95,
    36.25
  );
  const puntoRate = resolveMachineRate(
    maquinas,
    (m) => m.id === 2 || m.Maquina.toLowerCase().includes('punto'),
    11.0,
    5.62
  );

  // Investment amortization unit bases
  const electrodosTotalSinIgvPen = round2(
    Math.max(0, config.electrodosQty) * Math.max(0, config.electrodoPrecioSinIgvPen)
  );
  const electrodosAmortUnitPen =
    electrodosTotalSinIgvPen / Math.max(1, config.electrodosAmortizarEnLockers);

  const tinasTotalUsdSinIgv = round2(Math.max(0, config.tinasQuimicosUsdSinIgv));
  const tinasTotalPenSinIgv = round2(tinasTotalUsdSinIgv * Math.max(1, config.tipoCambioUsd));
  const tinasAmortPerBakePen =
    tinasTotalPenSinIgv / Math.max(1, config.horneadasAnualesCelindi);

  const jornadaH = Math.max(1, config.horasJornadaNormal);
  const lockersPerFullBake = Math.max(1, config.lockersPorHorneadaCompleta);

  const evaluateLot = (
    scenarioId: LockerCot257ScenarioId,
    label: string,
    qty: number,
    lotRunsCount: number,
    includeLaserHelper: boolean
  ): LockerLotScenarioResult => {
    const safeQty = Math.max(1, Math.round(qty));
    const scaleFactor = safeQty / 30; // All user base measurements are for 30 units

    // 1. Direct Materials (all SIN IGV)
    const bomLines: LockerBomLineResult[] = config.bomItems.map((item) => {
      const qtyLot = round2(item.qtyBase30 * scaleFactor);
      const qtyPerLocker = item.qtyBase30 / 30;
      const subtotalCajaPen = round2(qtyLot * item.unitPriceSinIgvPen);
      const almacenSurchargePen = round2(subtotalCajaPen * recargoAlmacen1Pct);
      const subtotalEconPen = round2(subtotalCajaPen + almacenSurchargePen);
      return {
        id: item.id,
        name: item.name,
        unitLabel: item.unitLabel,
        category: item.category,
        qtyLot,
        qtyPerLocker,
        unitPriceSinIgvPen: item.unitPriceSinIgvPen,
        subtotalCajaPen,
        almacenSurchargePen,
        subtotalEconPen,
        note: item.note,
      };
    });

    const materialsCajaPen = round2(bomLines.reduce((s, r) => s + r.subtotalCajaPen, 0));
    const almacen1SurchargePen = round2(bomLines.reduce((s, r) => s + r.almacenSurchargePen, 0));
    const materialsEconPen = round2(materialsCajaPen + almacen1SurchargePen);

    // 2. Process 1 — Guillotina (Cortadora Durma)
    const guilHours = round2(config.guillotinaDiasBase30 * jornadaH * scaleFactor);
    const guilLaborPen = round2(guilHours * alexanderCha);
    const guilMaqCaja = round2(guilHours * durmaRate.op);
    const guilMaqPos = round2(guilHours * durmaRate.pos);

    // 3. Process 2 — Láser (Juggernaut + 10 O2 + José + optional helper)
    const laserMachHours = round2(config.laserDiasBase30 * jornadaH * scaleFactor);
    const laserCrewCount = includeLaserHelper ? 2 : 1;
    const laserHh = round2(laserMachHours * laserCrewCount);
    const laserLaborPen = round2(
      laserMachHours * joseLaserCha + (includeLaserHelper ? laserMachHours * ayudanteCha : 0)
    );
    const o2TanksQty = round2(config.laserBalonesO2Base30 * scaleFactor);
    const o2CostPen = round2(o2TanksQty * config.precioBalonO2SinIgvPen);
    const laserMaqCaja = round2(laserMachHours * laserRate.op);
    const laserMaqPos = round2(laserMachHours * laserRate.pos);

    // 4. Process 3 — Prensa Excéntrica con matriz (Tarjetero 1h + Bisagras 2h)
    const prensaBaseH = config.prensaTarjeteroHorasBase30 + config.prensaBisagrasHorasBase30;
    const prensaHours = round2(prensaBaseH * scaleFactor);
    const prensaLaborPen = round2(prensaHours * prensaOperarioCha);
    const prensaMaqCaja = round2(prensaHours * excentricaRate.op);
    const prensaMaqPos = round2(prensaHours * excentricaRate.pos);

    // 5. Process 4 — Doblez CNC JFY (Solo Rubén — 10 parts, 10 min FIXED setup per run)
    const jfyParts: LockerJfyPartResult[] = config.jfyParts.map((part) => {
      const setupHours = (part.setupMinutes / 60) * lotRunsCount;
      const runHours = part.runHoursBase30 * scaleFactor;
      const totalHours = setupHours + runHours;
      const laborPen = totalHours * rubenCha;
      const machineCajaPen = totalHours * jfyRate.op;
      const machineEconPen = totalHours * (jfyRate.op + jfyRate.pos);
      return {
        id: part.id,
        name: part.name,
        bendsPerPiece: part.bendsPerPiece,
        note: part.note,
        setupHours: round2(setupHours),
        runHours: round2(runHours),
        totalHours: round2(totalHours),
        laborPen: round2(laborPen),
        machineCajaPen: round2(machineCajaPen),
        machineEconPen: round2(machineEconPen),
        totalCajaPen: round2(laborPen + machineCajaPen),
        totalEconPen: round2(laborPen + machineEconPen),
      };
    });

    const rawJfySetupHours = config.jfyParts.reduce(
      (s, p) => s + (p.setupMinutes / 60) * lotRunsCount,
      0
    );
    const rawJfyRunHours = config.jfyParts.reduce(
      (s, p) => s + p.runHoursBase30 * scaleFactor,
      0
    );
    const jfySetupHours = round2(rawJfySetupHours);
    const jfyRunHours = round2(rawJfyRunHours);
    const jfyTotalHours = round2(rawJfySetupHours + rawJfyRunHours);
    const jfyDaysEquiv = round2((rawJfySetupHours + rawJfyRunHours) / jornadaH);
    const jfyLaborPen = round2(jfyTotalHours * rubenCha);
    const jfyMaqCaja = round2(jfyTotalHours * jfyRate.op);
    const jfyMaqPos = round2(jfyTotalHours * jfyRate.pos);

    // 6. Process 5 — Soldadura Punto Armado y Ensamble (2 días × 3 personas)
    const soldMachHours = round2(config.soldaduraDiasBase30 * jornadaH * scaleFactor);
    const soldHh = round2(soldMachHours * soldPersonas);
    const soldLaborPen = round2(soldHh * soldaduraCrewAvgCha);
    const soldMaqCaja = round2(soldMachHours * puntoRate.op);
    const soldMaqPos = round2(soldMachHours * puntoRate.pos);

    // 7. Process 6 — Pulido (2 personas × 2h + 4 discos flap @ S/ 5.20)
    const pulidoHh = round2(config.pulidoPersonas * config.pulidoHorasBase30 * scaleFactor);
    const pulidoLaborPen = round2(pulidoHh * ayudanteCha);
    const flapQty = round2(config.pulidoDiscosFlapBase30 * scaleFactor);
    const flapCostPen = round2(flapQty * config.precioDiscoFlapSinIgvPen);

    // 8. Process 7 — Pintura Horno Celindi (60 lockers / full bake -> 0.5 bake for 30)
    const bakesUsed = config.horneadaCompartida
      ? round2(safeQty / lockersPerFullBake)
      : Math.ceil(safeQty / lockersPerFullBake);
    const pintMachHours = round2(bakesUsed * (paramPintura.Ciclo_horas || 2));
    const pintHh = round2(bakesUsed * config.pinturaHorasCicloHorneada * pintPersonas);
    const pintLaborPen = round2(pintHh * pinturaCrewAvgCha);
    const pintOvenMarginalCaja = round2(bakesUsed * celindi.marginalPorHorneada);
    const pintOvenPosesion = round2(bakesUsed * celindi.posesionHornoPorHorneada);
    const alquilerPinturaEconPen = round2(bakesUsed * celindi.alquilerPorHorneada);

    const stages: LockerProcessStageResult[] = [
      {
        id: 'proc-guillotina',
        stepNumber: 1,
        stage: 'Guillotina (Cortadora Durma)',
        machineLabel: `Durma (Op S/ ${durmaRate.op.toFixed(2)} + Pos S/ ${durmaRate.pos.toFixed(2)}/h)`,
        crewLabel: `1 pers. · Alexander (S/ ${alexanderCha.toFixed(2)}/h)`,
        machineHours: guilHours,
        laborHh: guilHours,
        consumablesPen: 0,
        laborPen: guilLaborPen,
        machineCajaPen: guilMaqCaja,
        machinePosesionPen: guilMaqPos,
        totalCajaPen: round2(guilLaborPen + guilMaqCaja),
        totalEconPen: round2(guilLaborPen + guilMaqCaja + guilMaqPos),
        note: `${round2(guilHours / jornadaH)} días · corte inicial de formatos LAF`,
      },
      {
        id: 'proc-laser',
        stepNumber: 2,
        stage: 'Corte Láser (Juggernaut + O₂)',
        machineLabel: `Láser (Op S/ ${laserRate.op.toFixed(2)} + Pos S/ ${laserRate.pos.toFixed(2)}/h)`,
        crewLabel: includeLaserHelper
          ? `José (S/ ${joseLaserCha.toFixed(2)}/h) + 1 Ayudante (S/ ${ayudanteCha.toFixed(2)}/h)`
          : `Solo José (S/ ${joseLaserCha.toFixed(2)}/h · sin ayudante)`,
        machineHours: laserMachHours,
        laborHh: laserHh,
        consumablesPen: o2CostPen,
        laborPen: laserLaborPen,
        machineCajaPen: laserMaqCaja,
        machinePosesionPen: laserMaqPos,
        totalCajaPen: round2(laserLaborPen + laserMaqCaja + o2CostPen),
        totalEconPen: round2(laserLaborPen + laserMaqCaja + laserMaqPos + o2CostPen),
        note: `${round2(laserMachHours / jornadaH)} días máq. · ${o2TanksQty} balones O₂ @ S/ ${config.precioBalonO2SinIgvPen.toFixed(2)} s/IGV`,
      },
      {
        id: 'proc-prensa',
        stepNumber: 3,
        stage: 'Prensa Excéntrica con Matriz',
        machineLabel: `Excéntrica #1 (Op S/ ${excentricaRate.op.toFixed(2)} + Pos S/ ${excentricaRate.pos.toFixed(2)}/h)`,
        crewLabel: `1 operario prensa (S/ ${prensaOperarioCha.toFixed(2)}/h)`,
        machineHours: prensaHours,
        laborHh: prensaHours,
        consumablesPen: 0,
        laborPen: prensaLaborPen,
        machineCajaPen: prensaMaqCaja,
        machinePosesionPen: prensaMaqPos,
        totalCajaPen: round2(prensaLaborPen + prensaMaqCaja),
        totalEconPen: round2(prensaLaborPen + prensaMaqCaja + prensaMaqPos),
        note: `Tarjetero (${round2(config.prensaTarjeteroHorasBase30 * scaleFactor)} h) + Bisagras plancha (${round2(config.prensaBisagrasHorasBase30 * scaleFactor)} h)`,
      },
      {
        id: 'proc-jfy',
        stepNumber: 4,
        stage: 'Doblez CNC (Plegadora JFY · 10 Piezas)',
        machineLabel: `Plegadora JFY (Op S/ ${jfyRate.op.toFixed(2)} + Pos S/ ${jfyRate.pos.toFixed(2)}/h)`,
        crewLabel: `Solo Rubén Torres (S/ ${rubenCha.toFixed(2)}/h)`,
        machineHours: jfyTotalHours,
        laborHh: jfyTotalHours,
        consumablesPen: 0,
        laborPen: jfyLaborPen,
        machineCajaPen: jfyMaqCaja,
        machinePosesionPen: jfyMaqPos,
        totalCajaPen: round2(jfyLaborPen + jfyMaqCaja),
        totalEconPen: round2(jfyLaborPen + jfyMaqCaja + jfyMaqPos),
        note: `${jfyRunHours.toFixed(2)} h corrida + ${jfySetupHours.toFixed(2)} h setup fijo (10 pzas × 10 min × ${lotRunsCount} corr.)`,
      },
      {
        id: 'proc-soldadura',
        stepNumber: 5,
        stage: 'Soldadura Punto — Armado y Ensamble',
        machineLabel: `Sold. Punto (Op S/ ${puntoRate.op.toFixed(2)} + Pos S/ ${puntoRate.pos.toFixed(2)}/h)`,
        crewLabel: `${soldPersonas} pers. (1 Maestro + ${Math.max(0, soldPersonas - 1)} Ayud. · prom. S/ ${soldaduraCrewAvgCha.toFixed(2)}/h)`,
        machineHours: soldMachHours,
        laborHh: soldHh,
        consumablesPen: 0,
        laborPen: soldLaborPen,
        machineCajaPen: soldMaqCaja,
        machinePosesionPen: soldMaqPos,
        totalCajaPen: round2(soldLaborPen + soldMaqCaja),
        totalEconPen: round2(soldLaborPen + soldMaqCaja + soldMaqPos),
        note: `${round2(soldMachHours / jornadaH)} días × ${soldPersonas} pers. = ${soldHh.toFixed(1)} HH`,
      },
      {
        id: 'proc-pulido',
        stepNumber: 6,
        stage: 'Pulido y Acabado Metálico',
        machineLabel: 'Amoladoras manuales + Discos Flap',
        crewLabel: `${config.pulidoPersonas} ayudantes (S/ ${ayudanteCha.toFixed(2)}/h)`,
        machineHours: 0,
        laborHh: pulidoHh,
        consumablesPen: flapCostPen,
        laborPen: pulidoLaborPen,
        machineCajaPen: 0,
        machinePosesionPen: 0,
        totalCajaPen: round2(pulidoLaborPen + flapCostPen),
        totalEconPen: round2(pulidoLaborPen + flapCostPen),
        note: `${pulidoHh.toFixed(1)} HH + ${flapQty} discos flap @ S/ ${config.precioDiscoFlapSinIgvPen.toFixed(2)} s/IGV`,
      },
      {
        id: 'proc-pintura',
        stepNumber: 7,
        stage: `Pintura Electrostática Horno Celindi (${bakesUsed} horn.)`,
        machineLabel: `Horno Celindi (Cap. ${lockersPerFullBake} lockers/horneada)`,
        crewLabel: `${pintPersonas} pers. (Edi + Ayud. · prom. S/ ${pinturaCrewAvgCha.toFixed(2)}/h)`,
        machineHours: pintMachHours,
        laborHh: pintHh,
        consumablesPen: 0,
        laborPen: pintLaborPen,
        machineCajaPen: pintOvenMarginalCaja,
        machinePosesionPen: pintOvenPosesion,
        totalCajaPen: round2(pintLaborPen + pintOvenMarginalCaja),
        totalEconPen: round2(pintLaborPen + pintOvenMarginalCaja + pintOvenPosesion + alquilerPinturaEconPen),
        note: config.horneadaCompartida
          ? `${bakesUsed} horneada compartida (${safeQty}/${lockersPerFullBake}) · Marg. S/ ${celindi.marginalPorHorneada.toFixed(2)} + Pos. S/ ${celindi.posesionHornoPorHorneada.toFixed(2)} + Alq. S/ ${celindi.alquilerPorHorneada.toFixed(2)}/horn.`
          : `${bakesUsed} horneada(s) dedicada(s) · sin carga acompañante`,
      },
    ];

    const totalDirectHh = round2(stages.reduce((s, r) => s + r.laborHh, 0));
    const totalMachineHours = round2(stages.reduce((s, r) => s + r.machineHours, 0));
    const totalLaborPen = round2(stages.reduce((s, r) => s + r.laborPen, 0));
    const totalConsumablesPen = round2(stages.reduce((s, r) => s + r.consumablesPen, 0));
    const totalMachineCajaPen = round2(stages.reduce((s, r) => s + r.machineCajaPen, 0));
    const totalMachinePosesionPen = round2(stages.reduce((s, r) => s + r.machinePosesionPen, 0));

    // Metal plant HH (excluding paint zone HH since Celindi has its own 150 m² rent per bake)
    const metalDirectHh = round2(totalDirectHh - pintHh);
    const indirectosCajaPen = round2(totalDirectHh * indirectosLimpiosHh);
    const alquilerPlantaMetalEconPen = round2(metalDirectHh * alquilerPlantaMetalHh);

    // Capex / Reactivation Amortizations allocated to this scenario
    const electrodosAmortPen = round2(safeQty * electrodosAmortUnitPen);
    const tinasQuimicosAmortPen = round2(bakesUsed * tinasAmortPerBakePen);

    const totalCajaPen = round2(
      materialsCajaPen +
        totalLaborPen +
        totalConsumablesPen +
        totalMachineCajaPen +
        indirectosCajaPen +
        electrodosAmortPen +
        tinasQuimicosAmortPen
    );

    const totalEconPen = round2(
      totalCajaPen +
        almacen1SurchargePen +
        totalMachinePosesionPen +
        alquilerPlantaMetalEconPen +
        alquilerPinturaEconPen
    );

    const unitCajaPen = round2(totalCajaPen / safeQty);
    const unitEconPen = round2(totalEconPen / safeQty);

    const buildTier = (
      id: string,
      tierLabel: string,
      subtitle: string,
      marginFraction: number,
      isSelectedTarget: boolean
    ): LockerPricingTier => {
      const clamped = Math.min(0.7, Math.max(0.05, marginFraction));
      // Round unit price cleanly to nearest S/ 0.50 for clean B2B quotation
      const rawUnit = unitEconPen / (1 - clamped);
      const unitPriceSinIgvPen = round2(Math.ceil(rawUnit * 2) / 2);
      const lotSubtotalSinIgvPen = round2(unitPriceSinIgvPen * safeQty);
      const igvPen = round2(lotSubtotalSinIgvPen * 0.18);
      const lotTotalConIgvPen = round2(lotSubtotalSinIgvPen + igvPen);
      const profitCajaPen = round2(lotSubtotalSinIgvPen - totalCajaPen);
      const profitEconPen = round2(lotSubtotalSinIgvPen - totalEconPen);
      return {
        id,
        label: tierLabel,
        subtitle,
        targetEconMarginPct: round2(clamped * 100),
        unitPriceSinIgvPen,
        lotSubtotalSinIgvPen,
        igvPen,
        lotTotalConIgvPen,
        profitCajaPen,
        profitCajaPct: lotSubtotalSinIgvPen > 0 ? round2((profitCajaPen / lotSubtotalSinIgvPen) * 100) : 0,
        profitEconPen,
        profitEconPct: lotSubtotalSinIgvPen > 0 ? round2((profitEconPen / lotSubtotalSinIgvPen) * 100) : 0,
        isSelectedTarget,
      };
    };

    const targetPct = Math.round(config.margenObjetivoEconomicoPct * 100);
    const tiers: LockerPricingTier[] = [
      buildTier('m20', 'Piso Comercial (20% Econ.)', 'Cubre VES completo, máquinas y amortización sin sacrificar caja.', 0.2, targetPct === 20),
      buildTier('m25', 'Competitivo Retail (25% Econ.)', 'Atractivo para asegurar contrato marco de 200 und con Shop Smart.', 0.25, targetPct === 25),
      buildTier('m30', 'Recomendado Estándar (30% Econ.)', 'Margen industrial saludable absorbiendo riesgo de prueba piloto.', 0.3, targetPct === 30),
      buildTier('m35', 'Objetivo Planta (35% Econ.)', 'Acelera retorno de tinas PT-0201/0301 y electrodos punta.', 0.35, targetPct === 35),
      buildTier('m40', 'Premium / Urgencia (40% Econ.)', 'Tarifa prioritaria cuando compromete cola de JFY y Láser.', 0.4, targetPct === 40),
    ];

    const selectedTier = buildTier(
      'custom',
      `Objetivo Activo (${targetPct}% Econ.)`,
      'Margen objetivo seleccionado en panel',
      config.margenObjetivoEconomicoPct,
      true
    );

    return {
      scenarioId,
      label,
      qty: safeQty,
      lotRunsCount,
      bakesUsed,
      bomLines,
      materialsCajaPen,
      almacen1SurchargePen,
      materialsEconPen,
      jfyParts,
      jfySetupHours,
      jfyRunHours,
      jfyTotalHours,
      jfyDaysEquiv,
      stages,
      totalDirectHh,
      totalMachineHours,
      totalLaborPen,
      totalConsumablesPen,
      totalMachineCajaPen,
      totalMachinePosesionPen,
      indirectosCajaPen,
      alquilerPlantaMetalEconPen,
      alquilerPinturaEconPen,
      electrodosAmortPen,
      electrodosPerLockerPen: round2(electrodosAmortUnitPen),
      tinasQuimicosAmortPen,
      tinasQuimicosPerBakePen: round2(tinasAmortPerBakePen),
      totalCajaPen,
      totalEconPen,
      unitCajaPen,
      unitEconPen,
      recommendedUnitSinIgvPen: selectedTier.unitPriceSinIgvPen,
      recommendedSubtotalSinIgvPen: selectedTier.lotSubtotalSinIgvPen,
      recommendedIgvPen: selectedTier.igvPen,
      recommendedTotalConIgvPen: selectedTier.lotTotalConIgvPen,
      recommendedProfitCajaPen: selectedTier.profitCajaPen,
      recommendedProfitCajaPct: selectedTier.profitCajaPct,
      recommendedProfitEconPen: selectedTier.profitEconPen,
      recommendedProfitEconPct: selectedTier.profitEconPct,
      tiers,
    };
  };

  const pilotQty = Math.max(1, Math.round(config.pilotQty));
  const followQty = Math.max(1, Math.round(config.confirmedFollowUpQty));
  const totalProgramQty = pilotQty + followQty;

  const piloto30 = evaluateLot(
    'piloto_30',
    `Piloto ${pilotQty} und (${config.quoteCode})`,
    pilotQty,
    1,
    config.incluirAyudanteLaser
  );
  const serie200 = evaluateLot(
    'serie_200',
    `Serie Confirmada ${followQty} und (+2 meses)`,
    followQty,
    1,
    config.incluirAyudanteLaser
  );
  const programa230 = evaluateLot(
    'programa_230',
    `Programa Total ${totalProgramQty} und (${pilotQty} + ${followQty})`,
    totalProgramQty,
    2,
    config.incluirAyudanteLaser
  );

  const active =
    config.activeScenario === 'serie_200'
      ? serie200
      : config.activeScenario === 'programa_230'
        ? programa230
        : piloto30;

  // Compute exact sensitivity of Laser Helper toggle on the active scenario
  const activeWithHelper = evaluateLot(
    active.scenarioId,
    active.label,
    active.qty,
    active.lotRunsCount,
    true
  );
  const activeWithoutHelper = evaluateLot(
    active.scenarioId,
    active.label,
    active.qty,
    active.lotRunsCount,
    false
  );
  const laserHelperDelta = {
    hhSavedWhenOff: round2(activeWithHelper.totalDirectHh - activeWithoutHelper.totalDirectHh),
    cajaSavedWhenOff: round2(activeWithHelper.totalCajaPen - activeWithoutHelper.totalCajaPen),
    econSavedWhenOff: round2(activeWithHelper.totalEconPen - activeWithoutHelper.totalEconPen),
    unitEconDeltaPen: round2(activeWithHelper.unitEconPen - activeWithoutHelper.unitEconPen),
  };

  // Upfront Day-1 Cash Outlay Visibility (so management sees real cash needed before billing)
  const capexUpfrontTotalPen = round2(electrodosTotalSinIgvPen + tinasTotalPenSinIgv);
  const pilotDirectPurchasesPen = round2(
    piloto30.materialsCajaPen + piloto30.totalConsumablesPen
  );
  const day1CashRequiredPen = round2(capexUpfrontTotalPen + pilotDirectPurchasesPen);
  const pilotRevenueRecoversPctOfDay1 =
    day1CashRequiredPen > 0
      ? round2((piloto30.recommendedSubtotalSinIgvPen / day1CashRequiredPen) * 100)
      : 100;

  const commercialNotes: string[] = [
    `Base tributaria: Todos los costos de materiales (Plancha LAF 1 mm, 0.6 mm, bisagras, pintura RAL 7035 Gofrado), balones de O₂, discos flap, electrodos y químicos están expresados SIN IGV. El IGV (18%) se agrega únicamente al precio final de venta.`,
    `Amortización de Electrodos Punta: Compra inicial de ${config.electrodosQty} electrodos (${fmtPen2(electrodosTotalSinIgvPen)} s/IGV) amortizada sobre el programa confirmado de ${config.electrodosAmortizarEnLockers} lockers (${pilotQty} piloto + ${followQty} confirmados en 2 meses) = ${fmtPen2(electrodosAmortUnitPen)}/locker.`,
    `Reactivación Tinas de Químicos Celindi (PT-0201 y PT-0301): Inversión de US$ ${tinasTotalUsdSinIgv.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${fmtPen2(tinasTotalPenSinIgv)} @ TC ${config.tipoCambioUsd.toFixed(2)}) amortizada en el uso anual Celindi (${config.horneadasAnualesCelindi} horneadas/año = ${fmtPen2(tinasAmortPerBakePen)}/horneada). Alerta de caja Día 1: requiere desembolso total de ${fmtPen2(day1CashRequiredPen)} s/IGV (Capex ${fmtPen2(capexUpfrontTotalPen)} + compras piloto ${fmtPen2(pilotDirectPurchasesPen)}).`,
    `Capacidad Horno Celindi: Entran ${lockersPerFullBake} lockers por horneada completa. El piloto de ${pilotQty} und consume ${piloto30.bakesUsed} horneada (${config.horneadaCompartida ? 'media horneada compartida' : 'horneada dedicada'}) y la serie de ${followQty} und consume ${serie200.bakesUsed} horneadas.`,
    `Ruta Doblez CNC (Plegadora JFY — Solo Rubén): 10 piezas distintas con 10 min de setup fijo por pieza (${piloto30.jfySetupHours.toFixed(2)} h fijas/corrida) + ${piloto30.jfyRunHours.toFixed(2)} h de corrida para ${pilotQty} und = ${piloto30.jfyTotalHours.toFixed(2)} h (${piloto30.jfyDaysEquiv.toFixed(2)} días). En la serie de ${followQty} und el setup se diluye ${(followQty / pilotQty).toFixed(1)}×.`,
  ];

  return {
    config,
    rates: {
      alexanderCha,
      joseLaserCha,
      rubenCha,
      eslanderCha,
      ediCha,
      ayudanteCha,
      prensaOperarioCha,
      soldaduraCrewAvgCha,
      pinturaCrewAvgCha,
      indirectosLimpiosHh,
      alquilerPlantaMetalHh,
      recargoAlmacen1Pct,
      celindiMarginalBake: celindi.marginalPorHorneada,
      celindiPosesionBake: celindi.posesionHornoPorHorneada,
      celindiAlquilerBake: celindi.alquilerPorHorneada,
      celindiHorneadasMes: celindi.horneadasMesEvaluadas,
      machines: {
        durma: durmaRate,
        laser: laserRate,
        excentrica: excentricaRate,
        jfy: jfyRate,
        punto: puntoRate,
      },
    },
    investments: {
      electrodosTotalSinIgvPen,
      electrodosAmortUnitPen: round2(electrodosAmortUnitPen),
      tinasTotalUsdSinIgv,
      tinasTotalPenSinIgv,
      tinasAmortPerBakePen: round2(tinasAmortPerBakePen),
      capexUpfrontTotalPen,
      pilotDirectPurchasesPen,
      day1CashRequiredPen,
      pilotRevenueRecoversPctOfDay1,
    },
    piloto30,
    serie200,
    programa230,
    active,
    laserHelperDelta,
    commercialNotes,
  };
}

/**
 * Bridge 1: Exports the active COT-257 scenario into Estrumetal's 3-Zone Excel sheet format.
 */
export function buildLockerCot257ExcelPreset(
  res: LockerCot257EvaluationResult
): ExcelCostSheetConfig {
  const { config, rates, active } = res;
  const jornadaH = config.horasJornadaNormal;

  const stageById = (id: string) => active.stages.find((s) => s.id === id)!;
  const guil = stageById('proc-guillotina');
  const laser = stageById('proc-laser');
  const prensa = stageById('proc-prensa');
  const jfy = stageById('proc-jfy');
  const sold = stageById('proc-soldadura');
  const pulido = stageById('proc-pulido');
  const pint = stageById('proc-pintura');

  const laserCrewAvgRate =
    laser.laborHh > 0 ? round2(laser.laborPen / laser.laborHh) : rates.joseLaserCha;
  const totalIndyAlqRate = round2(rates.indirectosLimpiosHh + rates.alquilerPlantaMetalHh);

  const extraLotPen = round2(
    active.electrodosAmortPen +
      active.tinasQuimicosAmortPen +
      active.almacen1SurchargePen +
      active.alquilerPinturaEconPen
  );

  return {
    clientOrOrderTitle: `${config.quoteCode} · ${config.clientName} — ${active.label}`,
    dateStr: new Date().toLocaleDateString('es-PE'),
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent: round2(config.margenObjetivoEconomicoPct * 100),
    minFreeColumnsInCostBlock: 13,
    operators: [
      {
        id: 'op-guil',
        name: 'Alexander Mejía',
        role: 'Guillotina Durma',
        hourlyRate: rates.alexanderCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-laser',
        name: config.incluirAyudanteLaser ? 'José + 1 Ayudante' : 'José (Solo)',
        role: 'Láser Juggernaut',
        hourlyRate: laserCrewAvgRate,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-prensa',
        name: 'Operario Prensa Excéntrica',
        role: 'Tarjetero + Bisagras',
        hourlyRate: rates.prensaOperarioCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-ruben',
        name: 'Rubén Torres',
        role: 'Plegadora CNC JFY (10 pzas)',
        hourlyRate: rates.rubenCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-sold',
        name: `Armado Punto (${config.soldaduraPersonas} pers.)`,
        role: 'Eslander + Ayudantes',
        hourlyRate: rates.soldaduraCrewAvgCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-pulido',
        name: `Pulido (${config.pulidoPersonas} ayud.)`,
        role: 'Acabado Flap',
        hourlyRate: rates.ayudanteCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-pintura',
        name: `Celindi (${config.pinturaPersonas} pers.)`,
        role: 'Edi + Ayudante Pintura',
        hourlyRate: rates.pinturaCrewAvgCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
    ],
    processes: [
      { id: 'p-guil', name: 'Guillotina', assignedOperatorIds: ['op-guil'] },
      { id: 'p-laser', name: 'Láser', assignedOperatorIds: ['op-laser'] },
      { id: 'p-prensa', name: 'Prensa Exc.', assignedOperatorIds: ['op-prensa'] },
      { id: 'p-jfy', name: 'Doblez JFY', assignedOperatorIds: ['op-ruben'] },
      { id: 'p-sold', name: 'Sold. Punto', assignedOperatorIds: ['op-sold'] },
      { id: 'p-pulido', name: 'Pulido', assignedOperatorIds: ['op-pulido'] },
      { id: 'p-pintura', name: 'Pintura Celindi', assignedOperatorIds: ['op-pintura'] },
    ],
    machines: [
      {
        id: 'm-durma',
        name: 'Cortadora Durma',
        category: 'maquina',
        totalCostPen: round2(guil.machineHours * rates.machines.durma.total),
        hourlyRatePen: rates.machines.durma.total,
        sourceLabel: `Op S/ ${rates.machines.durma.op} + Pos S/ ${rates.machines.durma.pos}`,
      },
      {
        id: 'm-laser',
        name: 'Láser Juggernaut',
        category: 'maquina',
        totalCostPen: round2(laser.machineHours * rates.machines.laser.total),
        hourlyRatePen: rates.machines.laser.total,
        sourceLabel: `Op S/ ${rates.machines.laser.op} + Pos S/ ${rates.machines.laser.pos}`,
      },
      {
        id: 'm-exc',
        name: 'Prensa Excéntrica #1',
        category: 'maquina',
        totalCostPen: round2(prensa.machineHours * rates.machines.excentrica.total),
        hourlyRatePen: rates.machines.excentrica.total,
        sourceLabel: `Op S/ ${rates.machines.excentrica.op} + Pos S/ ${rates.machines.excentrica.pos}`,
      },
      {
        id: 'm-jfy',
        name: 'Plegadora CNC JFY',
        category: 'maquina',
        totalCostPen: round2(jfy.machineHours * rates.machines.jfy.total),
        hourlyRatePen: rates.machines.jfy.total,
        sourceLabel: `Op S/ ${rates.machines.jfy.op} + Pos S/ ${rates.machines.jfy.pos}`,
      },
      {
        id: 'm-punto',
        name: 'Soldadura Punto',
        category: 'maquina',
        totalCostPen: round2(sold.machineHours * rates.machines.punto.total),
        hourlyRatePen: rates.machines.punto.total,
        sourceLabel: `Op S/ ${rates.machines.punto.op} + Pos S/ ${rates.machines.punto.pos}`,
      },
      {
        id: 'm-horno',
        name: 'Horno Celindi',
        category: 'maquina',
        totalCostPen: round2(pint.machineCajaPen + pint.machinePosesionPen),
        hourlyRatePen:
          pint.machineHours > 0
            ? round2((pint.machineCajaPen + pint.machinePosesionPen) / pint.machineHours)
            : 0,
        sourceLabel: `${active.bakesUsed} horneada(s) · 60 lockers/horn.`,
      },
      {
        id: 'taller-ves',
        name: 'Indirectos + Alquiler VES',
        category: 'taller',
        totalCostPen: round2(active.indirectosCajaPen + active.alquilerPlantaMetalEconPen),
        hourlyRatePen: totalIndyAlqRate,
        sourceLabel: `Ind. S/ ${rates.indirectosLimpiosHh}/h + VES S/ ${rates.alquilerPlantaMetalHh}/h`,
      },
    ],
    consumables: [
      {
        id: 'cons-o2',
        name: 'Oxígeno Láser (Balones s/IGV)',
        unitCostPen: config.precioBalonO2SinIgvPen,
      },
      {
        id: 'cons-flap',
        name: 'Discos Flap Pulido (s/IGV)',
        unitCostPen: config.precioDiscoFlapSinIgvPen,
      },
      {
        id: 'cons-amort-ves',
        name: 'Amort. Electrodos/Tinas + Alm.1/Pintura',
        unitCostPen: 1,
      },
    ],
    products: [
      {
        id: `prod-locker-${active.scenarioId}`,
        name: `Locker Colegio RAL 7035 (${active.qty} und)`,
        qty: active.qty,
        sharedWorkshopHours: round2(active.totalDirectHh - pint.laborHh),
        processDays: {
          'p-guil': { 'op-guil': round2(guil.laborHh / jornadaH) },
          'p-laser': { 'op-laser': round2(laser.laborHh / jornadaH) },
          'p-prensa': { 'op-prensa': round2(prensa.laborHh / jornadaH) },
          'p-jfy': { 'op-ruben': round2(jfy.laborHh / jornadaH) },
          'p-sold': { 'op-sold': round2(sold.laborHh / jornadaH) },
          'p-pulido': { 'op-pulido': round2(pulido.laborHh / jornadaH) },
          'p-pintura': { 'op-pintura': round2(pint.laborHh / jornadaH) },
        },
        machineHours: {
          'm-durma': guil.machineHours,
          'm-laser': laser.machineHours,
          'm-exc': prensa.machineHours,
          'm-jfy': jfy.machineHours,
          'm-punto': sold.machineHours,
          'm-horno': pint.machineHours,
        },
        consumableUnits: {
          'cons-o2': round2(config.laserBalonesO2Base30 * (active.qty / 30)),
          'cons-flap': round2(config.pulidoDiscosFlapBase30 * (active.qty / 30)),
          'cons-amort-ves': extraLotPen,
        },
        materials: active.bomLines.map((b) => ({
          id: `mat-${b.id}`,
          materialId: b.id,
          name: b.name,
          unit: b.unitLabel,
          quantity: b.qtyLot,
          unitPricePen: b.unitPriceSinIgvPen,
        })),
        manualMaterialCostPen: 0,
        extraPerPieceS: 0,
      },
    ],
  };
}

/**
 * Bridge 2: Builds the commercial payload ready for Estrumetal's Direct Quoter PDF.
 */
export function buildLockerCot257QuoterPayload(res: LockerCot257EvaluationResult): {
  clientName: string;
  clientRuc: string;
  concepto: string;
  items: QuotationLineItem[];
} {
  const { config, active } = res;
  const item: QuotationLineItem = {
    id: `cot-257-${active.scenarioId}`,
    cantidad: active.qty,
    precio: active.recommendedUnitSinIgvPen,
    nombre: `Locker Metálico para Colegio — RAL 7035 Gofrado (${active.label})`,
    detalle: [
      `Estructura en plancha LAF 1.0 mm y refuerzos en LAF 0.6 mm con corte láser CNC y doblez de precisión en plegadora JFY (10 componentes).`,
      `Incluye bisagras 1" 1/2, tarjetero troquelado, armado en soldadura por punto, pulido con disco flap y acabado en pintura electrostática al horno RAL 7035 Gofrado.`,
      `Referencia: ${config.quoteCode} · Costo Económico VES: ${fmtPen2(active.unitEconPen)}/u · Margen objetivo: ${active.recommendedProfitEconPct.toFixed(1)}% · ${active.bakesUsed} horneada(s) Celindi.`,
    ],
    familia: 'Mobiliario Escolar / Lockers',
  };
  return {
    clientName: config.clientName,
    clientRuc: config.clientRuc,
    concepto: `${config.quoteCode} — ${config.projectTitle} (${active.label})`,
    items: [item],
  };
}
