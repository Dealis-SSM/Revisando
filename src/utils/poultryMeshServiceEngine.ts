import { REAL_GRIST_WORKERS } from '../data/gristRealData';
import {
  DEFAULT_PARAMETROS_ESTRUMETAL,
  EstrumetalMaquina,
  EstrumetalParametros,
} from './gristDataLoader';
import { calculateUnifiedPlantRates } from './economicCostingEngine';
import { ExcelCostSheetConfig } from './excelProductionCosting';

export type PoultryMeshPresetId = 'pedido_actual_484' | 'servicio_completo_rollo';

export interface PoultryMeshProcessToggles {
  descargaMaterial: boolean;
  enderezadoCorte: boolean; // Jorge Torres: 100 kg / 3.5h + 5m traslado
  tejidoSoldadura: boolean; // Geiser / Gustavo en tejedora hechiza 2011
  recorteCizallaYFlap: boolean; // Ismael + Gilberto: 7m traslado + cizalla + disco flap
  doblezMallas: boolean; // Rubén en Plegadora JFY: 4-6 bajadas/piso, 2-3 bajadas/techo
  enzunchadoPrecintos: boolean; // 4 a 6 precintos cada 10 mallas
  estadiaAlmacenaje: boolean; // Ocupación de piso/almacén VES S/ 22/m²/mes
  trasladoYCargaCamion: boolean; // Traslado 25m + carga 1 min/paq 10 (3 pers <=250, 4 pers >250)
}

export interface PoultryMeshOrderConfig {
  presetId: PoultryMeshPresetId;
  clientName: string;
  orderTitle: string;

  // Quantities & Dimensions
  pisosQty: number; // 484 total
  pisosYaEntregados: number; // 250 ya retirados
  pisosAnchoM: number; // 1.20 m
  pisosLargoM: number; // 2.40 m

  techosQty: number; // 484 total
  techosAnchoM: number; // 0.84 m
  techosLargoM: number; // 2.40 m

  // Measured Productivity — Pisos (Jue 10:30 -> Lun 15:30 sin HE)
  pisosMuestraQty: number; // 250 pisos medidos
  pisosMuestraJuevesH: number; // 10:30-13:00 (2.5h) + 14:00-17:00 (3.0h) = 5.5h
  pisosMuestraViernesH: number; // 7:30-17:00 - 1h alm = 8.5h
  pisosMuestraSabadoH: number; // 7:30-13:00 (5.5h semana 48h Perú)
  pisosMuestraLunesH: number; // 7:30-13:00 (5.5h) + 14:00-15:30 (1.5h) = 7.0h

  // Productivity — Techos
  techosPorDia: number; // 130 techos/día en máquina más pequeña
  horasJornadaNormal: number; // 8.5 h/día

  // Staff & Supervision (real Estrumetal CHA rates)
  useObjetivoPayroll: boolean;
  operarioTejedora: 'geiser' | 'gustavo';
  jorgeSupervisionPct: number; // % del tiempo de tejido supervisado por Jorge (ej. 0.20 = 20%)
  jorgeSetupHorasPorModelo: number; // 1.5h calibración de topes/cobre por modelo

  // Logistics (Exact plant measurements)
  descargasPisosCount: number; // 2 viajes de material para pisos
  descargasTechosCount: number; // 2 viajes de material para techos
  descargaMinPorViaje: number; // 10 min
  descargaPersonas: number; // 3 personas
  despachoMaxPorViajePisos: number; // 250 (<=250 -> 3 pers; >250 -> 4 pers)
  despachoMaxPorViajeTechos: number; // 250 (<=250 -> 3 pers; >250 -> 4 pers)
  trasladoCargaMinPorPallet: number; // 6 min recorrer 25m por pallet de 250 u

  // Full-Service Optional Parameters (Enderezado, Cizalla+Flap, Doblez JFY, Precintos)
  pesoAlambreKgPorPiso: number; // ~2.45 kg alambre 2.1mm por piso 1.2x2.4m
  pesoAlambreKgPorTecho: number; // ~1.55 kg alambre 2.1mm por techo 0.84x2.4m
  enderezadoraHorasPorRollo100Kg: number; // 3.5 h / 100 kg (Jorge)
  acabadoMinPorMalla2Personas: number; // ~2.2 min/malla entre Ismael y Gilberto (cizalla + flap)
  discosFlapCadaXMallas: number; // 1 disco flap cada 60 mallas
  precioDiscoFlapPen: number; // S/ 14.00
  doblecesPorPiso: number; // 4 a 6 bajadas por piso (default 5)
  doblecesPorTecho: number; // 2 a 3 bajadas por techo (default 2.5)
  doblecesPorHora: number; // 90 dobleces/hora (Rubén en Plegadora JFY, Grist ref.)
  plegadoraKwEfectivo: number; // ~6.5 kW promedio doblando malla ligera 2.1mm
  plegadoraMantHoraPen: number; // S/ 3.20/h mant. plegadora en malla ligera
  precintosPorPaquete10: number; // 5 precintos (rango 4 a 6)
  precioPrecintoPen: number; // S/ 0.12 c/u

  // Homemade 2011 Machines, Energy & Copper Bars (20 cm x 2.5 cm x 2.5 cm)
  tarifaEnergiaKwh: number; // S/ 0.65 / kWh
  tejedoraPisosKw: number; // 14.0 kW efectivos (hechiza 2011 baja eficiencia)
  tejedoraTechosKw: number; // 10.0 kW efectivos (hechiza 2011 más pequeña)
  tejedoraPisosValorReposicionPen: number; // S/ 76,000 (Grist Semiauto mallas)
  tejedoraTechosValorReposicionPen: number; // S/ 55,000 (máquina más pequeña)
  vidaReposicionAnios: number; // 10 años
  pctEncendidoMensual: number; // 0.45 (93.6 h/mes reales)
  mantHoraPisosPen: number; // S/ 3.50/h (contactores, válvulas, cables, reparaciones hechiza)
  mantHoraTechosPen: number; // S/ 2.80/h
  barrasCobreSetPisosPen: number; // Set barras 20x2.5x2.5cm (1.12 kg/barra) ~ S/ 2,100
  barrasCobreSetTechosPen: number; // Set barras máquina techos ~ S/ 1,500
  barrasCobreVidaHoras: number; // ~3,500 h de vida (varios años)

  // Storage / Plant Occupancy VES (S/ 22 / m² / mes)
  areaOcupadaPisosM2: number; // 12 m² (2 pallets + rack varillas + pasillo)
  areaOcupadaTechosM2: number; // 8 m² (2 pallets + pasillo)
  diasEstadiaEnPlanta: number; // 15 días promedio en planta
  diasGraciaEstadia: number; // 5 días libres en cotización
  tarifaDemurragePalletDiaPen: number; // S/ 15/pallet/día excedente

  // Commercial Strategy & Legacy Price Comparison
  margenObjetivoEconomicoPct: number; // 0.38 (38% recomendado)
  incluirDetraccionInfo: boolean; // 12% Anexo 3 código 025 Fabricación por encargo
  precioActualClientePisoPen: number; // Para comparar cuánto deja de ganar si no sube precio
  precioActualClienteTechoPen: number;

  processes: PoultryMeshProcessToggles;
}

export interface PoultryMeshStageLine {
  id: string;
  stage: string;
  responsible: string;
  active: boolean;
  hours: number;
  cajaPen: number;
  econPen: number;
  note: string;
}

export interface PoultryMeshModelResult {
  key: 'pisos' | 'techos';
  label: string;
  dimensionsLabel: string;
  qty: number;
  deliveredQty: number;
  pendingQty: number;
  ratePerHour: number;
  ratePerDay: number;
  weavingHours: number;
  weavingDays: number;
  directLaborHoursTotal: number;
  supervisionHours: number;
  machineHours: number;
  stages: PoultryMeshStageLine[];
  totalCajaPen: number;
  totalEconPen: number;
  unitCajaPen: number;
  unitEconPen: number;
  // Recommended price at target economic margin
  recommendedUnitNoIgv: number;
  recommendedTotalNoIgv: number;
  recommendedUnitWithIgv: number;
  recommendedTotalWithIgv: number;
  // Legacy comparison
  legacyUnitNoIgv: number;
  legacyTotalNoIgv: number;
  legacyMarginEconPct: number;
  legacyGapVsRecommendedPen: number;
}

export interface PoultryMeshPricingTier {
  id: 'piso' | 'recomendado' | 'premium';
  name: string;
  subtitle: string;
  targetEconMarginPct: number;
  pisoUnitNoIgv: number;
  techoUnitNoIgv: number;
  subtotalNoIgv: number;
  igvPen: number;
  totalWithIgv: number;
  profitCajaPen: number;
  profitCajaPct: number;
  profitEconPen: number;
  profitEconPct: number;
  detraccion12Pen: number;
  netoCuentaCorrientePen: number;
}

export interface PoultryMeshEvaluationResult {
  config: PoultryMeshOrderConfig;
  rates: {
    geiserCha: number;
    gustavoCha: number;
    jorgeCha: number;
    rubenCha: number;
    ayudanteCha: number;
    operarioActivoNombre: string;
    operarioActivoCha: number;
    indirectosLimpiosHh: number;
    alquilerPlantaMetalHh: number;
    alquilerM2Mes: number;
    posesionHoraPisos: number;
    posesionHoraTechos: number;
    cobreHoraPisos: number;
    cobreHoraTechos: number;
    energiaHoraPisos: number;
    energiaHoraTechos: number;
    pesoBarraCobreKg: number;
  };
  chronometer: {
    measuredHours: number;
    measuredDaysEquiv: number;
    pisosPerHour: number;
    pisosPerDay: number;
    minutesPerPiso: number;
    techosPerHour: number;
    minutesPerTecho: number;
  };
  pisos: PoultryMeshModelResult;
  techos: PoultryMeshModelResult;
  totals: {
    totalUnits: number;
    totalWeavingHours: number;
    totalWeavingDays: number;
    totalDirectHh: number;
    totalSupervisionHh: number;
    totalCajaPen: number;
    totalEconPen: number;
    recommendedSubtotalNoIgv: number;
    recommendedIgvPen: number;
    recommendedTotalWithIgv: number;
    recommendedProfitCajaPen: number;
    recommendedProfitCajaPct: number;
    recommendedProfitEconPen: number;
    recommendedProfitEconPct: number;
    detraccion12Pen: number;
    // Partial billing breakdown (already delivered 250 pisos vs remaining 234 pisos + 484 techos)
    entregadoSubtotalNoIgv: number;
    entregadoTotalWithIgv: number;
    pendienteSubtotalNoIgv: number;
    pendienteTotalWithIgv: number;
    // Legacy comparison
    legacySubtotalNoIgv: number;
    legacyProfitEconPen: number;
    legacyProfitEconPct: number;
    annualizedOpportunityLossNote: string;
  };
  tiers: PoultryMeshPricingTier[];
  commercialClauses: string[];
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

export function createPoultryMeshPreset(
  presetId: PoultryMeshPresetId = 'pedido_actual_484'
): PoultryMeshOrderConfig {
  const isFullService = presetId === 'servicio_completo_rollo';
  return {
    presetId,
    clientName: 'Cliente Tercero Avícola (Maquila de Mallas)',
    orderTitle: isFullService
      ? 'Servicio Completo de Mallas Avícolas (Desde Rollo 100 kg + Acabado)'
      : 'Servicio de Tejido de Mallas Avícolas — 484 Pisos + 484 Techos (Varillas Listas)',

    pisosQty: 484,
    pisosYaEntregados: isFullService ? 0 : 250,
    pisosAnchoM: 1.2,
    pisosLargoM: 2.4,

    techosQty: 484,
    techosAnchoM: 0.84,
    techosLargoM: 2.4,

    // Exact measured timing for 250 pisos: Jue 10:30 am -> Lun 3:30 pm sin HE
    pisosMuestraQty: 250,
    pisosMuestraJuevesH: 5.5,
    pisosMuestraViernesH: 8.5,
    pisosMuestraSabadoH: 5.5,
    pisosMuestraLunesH: 7.0,

    techosPorDia: 130,
    horasJornadaNormal: 8.5,

    useObjetivoPayroll: false,
    operarioTejedora: 'geiser',
    jorgeSupervisionPct: 0.2,
    jorgeSetupHorasPorModelo: 1.5,

    descargasPisosCount: 2,
    descargasTechosCount: 2,
    descargaMinPorViaje: 10,
    descargaPersonas: 3,
    despachoMaxPorViajePisos: 250,
    despachoMaxPorViajeTechos: 250,
    trasladoCargaMinPorPallet: 6,

    pesoAlambreKgPorPiso: 2.45,
    pesoAlambreKgPorTecho: 1.55,
    enderezadoraHorasPorRollo100Kg: 3.5,
    acabadoMinPorMalla2Personas: 2.2,
    discosFlapCadaXMallas: 60,
    precioDiscoFlapPen: 14.0,
    doblecesPorPiso: 5,
    doblecesPorTecho: 2.5,
    doblecesPorHora: 90,
    plegadoraKwEfectivo: 6.5,
    plegadoraMantHoraPen: 3.2,
    precintosPorPaquete10: 5,
    precioPrecintoPen: 0.12,

    tarifaEnergiaKwh: 0.65,
    tejedoraPisosKw: 14.0,
    tejedoraTechosKw: 10.0,
    tejedoraPisosValorReposicionPen: 76000,
    tejedoraTechosValorReposicionPen: 55000,
    vidaReposicionAnios: 10,
    pctEncendidoMensual: 0.45,
    mantHoraPisosPen: 3.5,
    mantHoraTechosPen: 2.8,
    barrasCobreSetPisosPen: 2100,
    barrasCobreSetTechosPen: 1500,
    barrasCobreVidaHoras: 3500,

    areaOcupadaPisosM2: 12,
    areaOcupadaTechosM2: 8,
    diasEstadiaEnPlanta: 15,
    diasGraciaEstadia: 5,
    tarifaDemurragePalletDiaPen: 15,

    margenObjetivoEconomicoPct: 0.38,
    incluirDetraccionInfo: true,
    precioActualClientePisoPen: 6.5,
    precioActualClienteTechoPen: 4.0,

    processes: {
      descargaMaterial: true,
      enderezadoCorte: isFullService,
      tejidoSoldadura: true,
      recorteCizallaYFlap: isFullService,
      doblezMallas: isFullService,
      enzunchadoPrecintos: isFullService,
      estadiaAlmacenaje: true,
      trasladoYCargaCamion: true,
    },
  };
}

/**
 * Exact loading labor rule from plant observation:
 * - 1 min per 10-mesh bundle
 * - 3 workers if trip total <= 250 units
 * - 4 workers if trip total > 250 units (larger truck)
 */
export function calculateLoadingHoursForBatch(
  totalQty: number,
  maxPerTrip: number
): { trips: number; totalManHours: number; crewPerTrip: number; bundlesTotal: number } {
  if (totalQty <= 0) {
    return { trips: 0, totalManHours: 0, crewPerTrip: 3, bundlesTotal: 0 };
  }
  const safeMax = Math.max(10, Math.round(maxPerTrip));
  const trips = Math.max(1, Math.ceil(totalQty / safeMax));
  let remaining = totalQty;
  let totalMinutesMan = 0;
  let maxCrew = 3;
  let bundlesTotal = 0;

  for (let i = 0; i < trips; i++) {
    const tripQty = i === trips - 1 ? remaining : Math.min(remaining, safeMax);
    remaining -= tripQty;
    const bundles = Math.ceil(tripQty / 10);
    bundlesTotal += bundles;
    const crew = tripQty > 250 ? 4 : 3;
    if (crew > maxCrew) maxCrew = crew;
    totalMinutesMan += bundles * 1 * crew; // 1 min per bundle of 10 * crew
  }

  return {
    trips,
    totalManHours: totalMinutesMan / 60,
    crewPerTrip: maxCrew,
    bundlesTotal,
  };
}

export function evaluatePoultryMeshService(
  config: PoultryMeshOrderConfig,
  parametrosPlanta: EstrumetalParametros = DEFAULT_PARAMETROS_ESTRUMETAL,
  maquinas: EstrumetalMaquina[] = []
): PoultryMeshEvaluationResult {
  const unified = calculateUnifiedPlantRates(parametrosPlanta, maquinas);

  // Clean indirects EXCLUDING plant payroll & machine depreciation (same audited basis as Shop Smart)
  const cleanIndirectPoolNoPayroll =
    unified.fijosLimpiosMes +
    (parametrosPlanta.CIF_mes || 0) +
    (parametrosPlanta.Oficina_mes || 0);
  const indirectosLimpiosHh = round2(
    cleanIndirectPoolNoPayroll / Math.max(1, unified.hhFacturablesMes)
  ); // ~ S/ 6.60 / HH
  const alquilerPlantaMetalHh = round2(unified.sobrecostoAlquilerHh); // ~ S/ 13.38 / HH
  const alquilerM2Mes = unified.facility.tarifaM2Pen; // S/ 22.00 / m² / mes

  // Exact real Estrumetal worker hourly costs (CHA)
  const geiserCha = getWorkerCha('Geiser', config.useObjetivoPayroll, 11.32);
  const gustavoCha = getWorkerCha('Gustavo', config.useObjetivoPayroll, 11.98);
  const jorgeCha = getWorkerCha('Torres Aparco Jorge', config.useObjetivoPayroll, 14.71);
  const rubenCha = getWorkerCha('Rubén', config.useObjetivoPayroll, 12.01);
  const ayudanteCha = getWorkerCha('Ismael', config.useObjetivoPayroll, 7.15);

  const operarioActivoNombre =
    config.operarioTejedora === 'geiser' ? 'Tejada Grandez Geiser' : 'Vilela Paico Gustavo';
  const operarioActivoCha = config.operarioTejedora === 'geiser' ? geiserCha : gustavoCha;
  // Mixed unloading/loading crew (typically 2 helpers + 1 operator/lead)
  const logisticaCrewCha = round2((ayudanteCha * 2 + operarioActivoCha) / 3);

  // Chronometer calculation from Jue 10:30 am -> Lun 3:30 pm
  const measuredHours = Math.max(
    0.5,
    config.pisosMuestraJuevesH +
      config.pisosMuestraViernesH +
      config.pisosMuestraSabadoH +
      config.pisosMuestraLunesH
  );
  const jornadaH = Math.max(1, config.horasJornadaNormal);
  const measuredDaysEquiv = measuredHours / jornadaH;
  const pisosPerHour = Math.max(0.1, config.pisosMuestraQty) / measuredHours;
  const pisosPerDay = pisosPerHour * jornadaH;
  const minutesPerPiso = 60 / pisosPerHour;

  const techosPerDay = Math.max(1, config.techosPorDia);
  const techosPerHour = techosPerDay / jornadaH;
  const minutesPerTecho = 60 / techosPerHour;

  // Homemade 2011 machine possession & copper bar wear
  const horasEfectivasMes = 208 * Math.max(0.05, Math.min(1, config.pctEncendidoMensual));
  const posesionHoraPisos =
    config.tejedoraPisosValorReposicionPen /
    (Math.max(1, config.vidaReposicionAnios) * 12) /
    horasEfectivasMes;
  const posesionHoraTechos =
    config.tejedoraTechosValorReposicionPen /
    (Math.max(1, config.vidaReposicionAnios) * 12) /
    horasEfectivasMes;

  const energiaHoraPisos = config.tejedoraPisosKw * config.tarifaEnergiaKwh;
  const energiaHoraTechos = config.tejedoraTechosKw * config.tarifaEnergiaKwh;

  // Copper bar 20cm x 2.5cm x 2.5cm = 125 cm³ * 8.96 g/cm³ = 1.12 kg
  const pesoBarraCobreKg = round2((20 * 2.5 * 2.5 * 8.96) / 1000);
  const cobreHoraPisos = config.barrasCobreSetPisosPen / Math.max(100, config.barrasCobreVidaHoras);
  const cobreHoraTechos =
    config.barrasCobreSetTechosPen / Math.max(100, config.barrasCobreVidaHoras);

  // Enderezadora machine rate (Grist id 4: S/ 38,000, 12 años, 55% encendido = 114.4h/mes, 5.5kW, S/ 1.80 mant)
  const enderezadoraPosesionH = 38000 / (12 * 12) / (208 * 0.55); // S/ 2.31/h
  const enderezadoraOpH = 5.5 * config.tarifaEnergiaKwh + 1.8; // S/ 5.38/h

  // Plegadora JFY rate (Grist id 6: S/ 570,000, 14 años, 45% encendido = 93.6h/mes -> S/ 36.25/h posesión)
  const plegadoraPosesionH = 570000 / (14 * 12) / (208 * 0.45); // S/ 36.25/h
  const plegadoraOpH =
    config.plegadoraKwEfectivo * config.tarifaEnergiaKwh + config.plegadoraMantHoraPen;

  const buildModel = (params: {
    key: 'pisos' | 'techos';
    label: string;
    dimensionsLabel: string;
    qty: number;
    deliveredQty: number;
    ratePerHour: number;
    ratePerDay: number;
    descargasCount: number;
    despachoMaxPorViaje: number;
    pesoAlambreKgUnit: number;
    doblecesPorUnidad: number;
    energiaHora: number;
    mantHora: number;
    cobreHora: number;
    posesionHora: number;
    areaOcupadaM2: number;
    legacyUnitNoIgv: number;
  }): PoultryMeshModelResult => {
    const qty = Math.max(0, Math.round(params.qty));
    const deliveredQty = Math.min(qty, Math.max(0, Math.round(params.deliveredQty)));
    const pendingQty = Math.max(0, qty - deliveredQty);

    const weavingHours = config.processes.tejidoSoldadura && qty > 0 ? qty / params.ratePerHour : 0;
    const weavingDays = weavingHours / jornadaH;

    // 1. Descarga de material
    const descargaHh =
      config.processes.descargaMaterial && qty > 0
        ? (params.descargasCount * config.descargaMinPorViaje * config.descargaPersonas) / 60
        : 0;
    const descargaPen = descargaHh * logisticaCrewCha;

    // 2. Enderezado y corte de alambre (opcional — Jorge Torres 100 kg / 3.5h + traslado 5m)
    const totalWireKg = qty * params.pesoAlambreKgUnit;
    const enderezadoMaqH =
      config.processes.enderezadoCorte && qty > 0
        ? (totalWireKg / 100) * config.enderezadoraHorasPorRollo100Kg
        : 0;
    const traslado5mH = config.processes.enderezadoCorte && qty > 0 ? (totalWireKg / 100) * (5 / 60) : 0;
    // Jorge attends enderezadora (~45% active supervision/reloading while machine runs + 100% 5m transport)
    const enderezadoJorgeHh = enderezadoMaqH * 0.45 + traslado5mH;
    const enderezadoCajaPen =
      enderezadoJorgeHh * jorgeCha + enderezadoMaqH * enderezadoraOpH;
    const enderezadoEconPen = enderezadoCajaPen + enderezadoMaqH * enderezadoraPosesionH;

    // 3. Tejido / Soldadura MOD (Geiser / Gustavo)
    const tejidoModPen = weavingHours * operarioActivoCha;

    // 4. Supervisión MOI y Setup (Jorge Torres)
    const supervisionHours =
      config.processes.tejidoSoldadura && qty > 0
        ? config.jorgeSetupHorasPorModelo + weavingHours * config.jorgeSupervisionPct
        : 0;
    const supervisionPen = supervisionHours * jorgeCha;

    // 5. Máquina Tejedora Hechiza 2011 (Energía + Cobre + Mant. vs Posesión/Reposición)
    const maqCajaPen = weavingHours * (params.energiaHora + params.mantHora + params.cobreHora);
    const maqEconPen = maqCajaPen + weavingHours * params.posesionHora;

    // 6. Acabado lateral: traslado 7m + Cizalla + Disco Flap (Ismael y Gilberto — opcional)
    const palletsCount = qty > 0 ? Math.max(1, Math.ceil(qty / 250)) : 0;
    const acabadoTraslado7mHh =
      config.processes.recorteCizallaYFlap && qty > 0 ? (palletsCount * 6) / 60 : 0;
    const acabadoTrabajoHh =
      config.processes.recorteCizallaYFlap && qty > 0
        ? (qty * config.acabadoMinPorMalla2Personas) / 60
        : 0;
    const acabadoHh = acabadoTraslado7mHh + acabadoTrabajoHh;
    const discosFlapQty =
      config.processes.recorteCizallaYFlap && qty > 0
        ? Math.ceil(qty / Math.max(1, config.discosFlapCadaXMallas))
        : 0;
    const acabadoPen = acabadoHh * ayudanteCha + discosFlapQty * config.precioDiscoFlapPen;

    // 7. Doblez de mallas en Plegadora JFY (Rubén — 4-6 bajadas/piso, 2-3 bajadas/techo @ 90 bajadas/h)
    const doblecesTotal =
      config.processes.doblezMallas && qty > 0 ? qty * params.doblecesPorUnidad : 0;
    const doblezHh =
      config.processes.doblezMallas && qty > 0
        ? doblecesTotal / Math.max(10, config.doblecesPorHora)
        : 0;
    const doblezCajaPen = doblezHh * (rubenCha + plegadoraOpH);
    const doblezEconPen = doblezCajaPen + doblezHh * plegadoraPosesionH;

    // 8. Enzunchado / Precintos plásticos (opcional — 4 a 6 por paquete de 10)
    const paquetes10 = qty > 0 ? Math.ceil(qty / 10) : 0;
    const precintosQty = config.processes.enzunchadoPrecintos
      ? paquetes10 * config.precintosPorPaquete10
      : 0;
    const precintosHh = config.processes.enzunchadoPrecintos ? (paquetes10 * 0.5) / 60 : 0;
    const precintosPen = precintosQty * config.precioPrecintoPen + precintosHh * ayudanteCha;

    // 9. Traslado 25m a zona de carga + Carga al camión (3 pers <=250, 4 pers >250)
    const loadingCalc = config.processes.trasladoYCargaCamion
      ? calculateLoadingHoursForBatch(qty, params.despachoMaxPorViaje)
      : { trips: 0, totalManHours: 0, crewPerTrip: 3, bundlesTotal: 0 };
    const traslado25mHh =
      config.processes.trasladoYCargaCamion && qty > 0
        ? (palletsCount * config.trasladoCargaMinPorPallet) / 60
        : 0;
    const cargaTotalHh = loadingCalc.totalManHours + traslado25mHh;
    const cargaPen = cargaTotalHh * logisticaCrewCha;

    // 10. Indirectos Limpios de Planta (Caja) + Alquiler Productivo VES (Económico)
    const directLaborHoursTotal =
      descargaHh +
      enderezadoJorgeHh +
      weavingHours +
      acabadoHh +
      doblezHh +
      precintosHh +
      cargaTotalHh;
    const indirectosCajaPen = directLaborHoursTotal * indirectosLimpiosHh;
    const alquilerPlantaEconPen = directLaborHoursTotal * alquilerPlantaMetalHh;

    // 11. Estadía / Almacenaje en Planta VES + Desgaste Pallets
    const palletWearCajaPen = qty > 0 ? palletsCount * 4.0 : 0; // desgaste prorrateado pallets madera
    const estadiaAlquilerEconPen =
      config.processes.estadiaAlmacenaje && qty > 0
        ? params.areaOcupadaM2 * (alquilerM2Mes / 30) * config.diasEstadiaEnPlanta
        : 0;

    const stages: PoultryMeshStageLine[] = [
      {
        id: 'descarga',
        stage: '1. Descarga de Material del Cliente',
        responsible: `${config.descargaPersonas} personas (${params.descargasCount} llegadas × ${config.descargaMinPorViaje} min)`,
        active: config.processes.descargaMaterial,
        hours: round2(descargaHh),
        cajaPen: round2(descargaPen),
        econPen: round2(descargaPen),
        note: `S/ ${logisticaCrewCha.toFixed(2)}/HH cuadrilla descarga`,
      },
      {
        id: 'enderezado',
        stage: '2. Enderezado, Corte y Traslado 5 m',
        responsible: 'Jorge Torres (Enderezadora 5.5 kW)',
        active: config.processes.enderezadoCorte,
        hours: round2(enderezadoMaqH),
        cajaPen: round2(enderezadoCajaPen),
        econPen: round2(enderezadoEconPen),
        note: config.processes.enderezadoCorte
          ? `${totalWireKg.toFixed(0)} kg alambre (${(totalWireKg / 100).toFixed(1)} rollos × ${config.enderezadoraHorasPorRollo100Kg} h)`
          : 'No aplica: cliente entrega varillas ya enderezadas y cortadas',
      },
      {
        id: 'tejido_mod',
        stage: '3. Tejido / Soldadura de Mallas (MOD)',
        responsible: `${operarioActivoNombre} (CHA S/ ${operarioActivoCha.toFixed(2)}/h)`,
        active: config.processes.tejidoSoldadura,
        hours: round2(weavingHours),
        cajaPen: round2(tejidoModPen),
        econPen: round2(tejidoModPen),
        note: `${params.ratePerDay.toFixed(1)} u/día (${params.ratePerHour.toFixed(2)} u/h · ${weavingDays.toFixed(2)} días)`,
      },
      {
        id: 'supervision_moi',
        stage: '4. Supervisión, Calibración y Setup (MOI)',
        responsible: `Jorge Torres (CHA S/ ${jorgeCha.toFixed(2)}/h)`,
        active: config.processes.tejidoSoldadura,
        hours: round2(supervisionHours),
        cajaPen: round2(supervisionPen),
        econPen: round2(supervisionPen),
        note: `${config.jorgeSetupHorasPorModelo}h setup modelo + ${Math.round(config.jorgeSupervisionPct * 100)}% supervisión activa`,
      },
      {
        id: 'maquina_2011',
        stage: '5. Tejedora Hechiza 2011 (Energía + Cobre + Reposición)',
        responsible: `Barras Cu 20×2.5×2.5cm (${pesoBarraCobreKg} kg/u) + ${params.key === 'pisos' ? config.tejedoraPisosKw : config.tejedoraTechosKw} kW`,
        active: config.processes.tejidoSoldadura,
        hours: round2(weavingHours),
        cajaPen: round2(maqCajaPen),
        econPen: round2(maqEconPen),
        note: `Caja: S/ ${(params.energiaHora + params.mantHora + params.cobreHora).toFixed(2)}/h (luz+mant+Cu) | +Posesión: S/ ${params.posesionHora.toFixed(2)}/h`,
      },
      {
        id: 'acabado_flap',
        stage: '6. Traslado 7 m, Recorte Cizalla y Pulido Flap',
        responsible: 'Ismael & Gilberto (Cizalla + Discos Flap)',
        active: config.processes.recorteCizallaYFlap,
        hours: round2(acabadoHh),
        cajaPen: round2(acabadoPen),
        econPen: round2(acabadoPen),
        note: config.processes.recorteCizallaYFlap
          ? `${acabadoHh.toFixed(1)} HH + ${discosFlapQty} discos flap @ S/ ${config.precioDiscoFlapPen.toFixed(2)}`
          : 'Excluido en este pedido: el cliente pule los laterales',
      },
      {
        id: 'doblez_jfy',
        stage: `7. Doblez de Mallas en Plegadora (${params.doblecesPorUnidad} baj./u)`,
        responsible: `Rubén Torres (CHA S/ ${rubenCha.toFixed(2)}/h) + Plegadora JFY`,
        active: config.processes.doblezMallas,
        hours: round2(doblezHh),
        cajaPen: round2(doblezCajaPen),
        econPen: round2(doblezEconPen),
        note: config.processes.doblezMallas
          ? `${doblecesTotal.toLocaleString('en-US')} bajadas @ ${config.doblecesPorHora}/h · Caja S/ ${(rubenCha + plegadoraOpH).toFixed(2)}/h + Pos. JFY S/ ${plegadoraPosesionH.toFixed(2)}/h`
          : 'Excluido en este pedido (mallas planas sin doblez)',
      },
      {
        id: 'precintos',
        stage: '8. Embalaje con Precintos Plásticos',
        responsible: `Ismael / Gilberto (${config.precintosPorPaquete10} precintos / 10 mallas)`,
        active: config.processes.enzunchadoPrecintos,
        hours: round2(precintosHh),
        cajaPen: round2(precintosPen),
        econPen: round2(precintosPen),
        note: config.processes.enzunchadoPrecintos
          ? `${precintosQty} precintos (${paquetes10} paquetes de 10)`
          : 'Excluido en este pedido (sin enzunchado)',
      },
      {
        id: 'carga_25m',
        stage: '9. Traslado 25 m a Zona de Carga y Subida a Camión',
        responsible: `${loadingCalc.crewPerTrip} personas (${loadingCalc.trips} viaje${loadingCalc.trips === 1 ? '' : 's'} · máx ${params.despachoMaxPorViaje} u)`,
        active: config.processes.trasladoYCargaCamion,
        hours: round2(cargaTotalHh),
        cajaPen: round2(cargaPen),
        econPen: round2(cargaPen),
        note: `${loadingCalc.bundlesTotal} paq.×1 min×${loadingCalc.crewPerTrip} pers + ${palletsCount} pallets×${config.trasladoCargaMinPorPallet} min (25m)`,
      },
      {
        id: 'indirectos_ves',
        stage: '10. Indirectos Limpios Planta + Alquiler Productivo VES',
        responsible: `Planta Metal VES (${unified.facility.areaPlantaMetalM2.toFixed(0)} m²)`,
        active: true,
        hours: round2(directLaborHoursTotal),
        cajaPen: round2(indirectosCajaPen),
        econPen: round2(indirectosCajaPen + alquilerPlantaEconPen),
        note: `Caja S/ ${indirectosLimpiosHh.toFixed(2)}/HH + Alquiler VES S/ ${alquilerPlantaMetalHh.toFixed(2)}/HH`,
      },
      {
        id: 'estadia_pallets',
        stage: '11. Estadía de Material en Planta VES + Pallets',
        responsible: `${params.areaOcupadaM2} m² × ${config.diasEstadiaEnPlanta} días (@ S/ ${alquilerM2Mes.toFixed(0)}/m²/mes)`,
        active: config.processes.estadiaAlmacenaje,
        hours: 0,
        cajaPen: round2(palletWearCajaPen),
        econPen: round2(palletWearCajaPen + estadiaAlquilerEconPen),
        note: config.processes.estadiaAlmacenaje
          ? `Alquiler espacio ocupado S/ ${estadiaAlquilerEconPen.toFixed(2)} + desgaste ${palletsCount} pallets`
          : 'Solo desgaste de pallets de madera',
      },
    ];

    const totalCajaPen = round2(stages.reduce((s, r) => s + r.cajaPen, 0));
    const totalEconPen = round2(stages.reduce((s, r) => s + r.econPen, 0));
    const unitCajaPen = qty > 0 ? round2(totalCajaPen / qty) : 0;
    const unitEconPen = qty > 0 ? round2(totalEconPen / qty) : 0;

    const targetMargin = Math.min(0.75, Math.max(0.05, config.margenObjetivoEconomicoPct));
    // Round recommended unit price cleanly to nearest S/ 0.05 for commercial quotation clarity
    const rawRecUnit = unitEconPen / (1 - targetMargin);
    const recommendedUnitNoIgv = qty > 0 ? round2(Math.ceil(rawRecUnit * 20) / 20) : 0;
    const recommendedTotalNoIgv = round2(recommendedUnitNoIgv * qty);
    const recommendedUnitWithIgv = round2(recommendedUnitNoIgv * 1.18);
    const recommendedTotalWithIgv = round2(recommendedTotalNoIgv * 1.18);

    const legacyTotalNoIgv = round2(params.legacyUnitNoIgv * qty);
    const legacyMarginEconPct =
      legacyTotalNoIgv > 0 ? round2(((legacyTotalNoIgv - totalEconPen) / legacyTotalNoIgv) * 100) : 0;
    const legacyGapVsRecommendedPen = round2(recommendedTotalNoIgv - legacyTotalNoIgv);

    return {
      key: params.key,
      label: params.label,
      dimensionsLabel: params.dimensionsLabel,
      qty,
      deliveredQty,
      pendingQty,
      ratePerHour: round2(params.ratePerHour),
      ratePerDay: round2(params.ratePerDay),
      weavingHours: round2(weavingHours),
      weavingDays: round2(weavingDays),
      directLaborHoursTotal: round2(directLaborHoursTotal),
      supervisionHours: round2(supervisionHours),
      machineHours: round2(weavingHours + enderezadoMaqH + doblezHh),
      stages,
      totalCajaPen,
      totalEconPen,
      unitCajaPen,
      unitEconPen,
      recommendedUnitNoIgv,
      recommendedTotalNoIgv,
      recommendedUnitWithIgv,
      recommendedTotalWithIgv,
      legacyUnitNoIgv: params.legacyUnitNoIgv,
      legacyTotalNoIgv,
      legacyMarginEconPct,
      legacyGapVsRecommendedPen,
    };
  };

  const pisos = buildModel({
    key: 'pisos',
    label: 'Malla de Piso (Jaula Ponedora / Levante)',
    dimensionsLabel: `${config.pisosAnchoM.toFixed(2)} m × ${config.pisosLargoM.toFixed(2)} m`,
    qty: config.pisosQty,
    deliveredQty: config.pisosYaEntregados,
    ratePerHour: pisosPerHour,
    ratePerDay: pisosPerDay,
    descargasCount: config.descargasPisosCount,
    despachoMaxPorViaje: config.despachoMaxPorViajePisos,
    pesoAlambreKgUnit: config.pesoAlambreKgPorPiso,
    doblecesPorUnidad: config.doblecesPorPiso,
    energiaHora: energiaHoraPisos,
    mantHora: config.mantHoraPisosPen,
    cobreHora: cobreHoraPisos,
    posesionHora: posesionHoraPisos,
    areaOcupadaM2: config.areaOcupadaPisosM2,
    legacyUnitNoIgv: config.precioActualClientePisoPen,
  });

  const techos = buildModel({
    key: 'techos',
    label: 'Malla de Techo (Jaula Ponedora / Levante)',
    dimensionsLabel: `${config.techosAnchoM.toFixed(2)} m × ${config.techosLargoM.toFixed(2)} m`,
    qty: config.techosQty,
    deliveredQty: 0,
    ratePerHour: techosPerHour,
    ratePerDay: techosPerDay,
    descargasCount: config.descargasTechosCount,
    despachoMaxPorViaje: config.despachoMaxPorViajeTechos,
    pesoAlambreKgUnit: config.pesoAlambreKgPorTecho,
    doblecesPorUnidad: config.doblecesPorTecho,
    energiaHora: energiaHoraTechos,
    mantHora: config.mantHoraTechosPen,
    cobreHora: cobreHoraTechos,
    posesionHora: posesionHoraTechos,
    areaOcupadaM2: config.areaOcupadaTechosM2,
    legacyUnitNoIgv: config.precioActualClienteTechoPen,
  });

  const totalUnits = pisos.qty + techos.qty;
  const totalWeavingHours = round2(pisos.weavingHours + techos.weavingHours);
  const totalWeavingDays = round2(pisos.weavingDays + techos.weavingDays);
  const totalDirectHh = round2(pisos.directLaborHoursTotal + techos.directLaborHoursTotal);
  const totalSupervisionHh = round2(pisos.supervisionHours + techos.supervisionHours);
  const totalCajaPen = round2(pisos.totalCajaPen + techos.totalCajaPen);
  const totalEconPen = round2(pisos.totalEconPen + techos.totalEconPen);

  const recommendedSubtotalNoIgv = round2(
    pisos.recommendedTotalNoIgv + techos.recommendedTotalNoIgv
  );
  const recommendedIgvPen = round2(recommendedSubtotalNoIgv * 0.18);
  const recommendedTotalWithIgv = round2(recommendedSubtotalNoIgv + recommendedIgvPen);
  const recommendedProfitCajaPen = round2(recommendedSubtotalNoIgv - totalCajaPen);
  const recommendedProfitCajaPct =
    recommendedSubtotalNoIgv > 0
      ? round2((recommendedProfitCajaPen / recommendedSubtotalNoIgv) * 100)
      : 0;
  const recommendedProfitEconPen = round2(recommendedSubtotalNoIgv - totalEconPen);
  const recommendedProfitEconPct =
    recommendedSubtotalNoIgv > 0
      ? round2((recommendedProfitEconPen / recommendedSubtotalNoIgv) * 100)
      : 0;

  const detraccion12Pen =
    recommendedTotalWithIgv > 700 ? Math.round(recommendedTotalWithIgv * 0.12) : 0;

  // Partial billing: 250 pisos already delivered vs pending 234 pisos + 484 techos
  const entregadoSubtotalNoIgv = round2(pisos.deliveredQty * pisos.recommendedUnitNoIgv);
  const entregadoTotalWithIgv = round2(entregadoSubtotalNoIgv * 1.18);
  const pendienteSubtotalNoIgv = round2(recommendedSubtotalNoIgv - entregadoSubtotalNoIgv);
  const pendienteTotalWithIgv = round2(pendienteSubtotalNoIgv * 1.18);

  const legacySubtotalNoIgv = round2(pisos.legacyTotalNoIgv + techos.legacyTotalNoIgv);
  const legacyProfitEconPen = round2(legacySubtotalNoIgv - totalEconPen);
  const legacyProfitEconPct =
    legacySubtotalNoIgv > 0 ? round2((legacyProfitEconPen / legacySubtotalNoIgv) * 100) : 0;

  // Build 3 strategic pricing tiers
  const makeTier = (
    id: 'piso' | 'recomendado' | 'premium',
    name: string,
    subtitle: string,
    marginPct: number
  ): PoultryMeshPricingTier => {
    const pUnit =
      pisos.qty > 0 ? round2(Math.ceil((pisos.unitEconPen / (1 - marginPct)) * 20) / 20) : 0;
    const tUnit =
      techos.qty > 0 ? round2(Math.ceil((techos.unitEconPen / (1 - marginPct)) * 20) / 20) : 0;
    const sub = round2(pUnit * pisos.qty + tUnit * techos.qty);
    const igv = round2(sub * 0.18);
    const tot = round2(sub + igv);
    const pCaja = round2(sub - totalCajaPen);
    const pEcon = round2(sub - totalEconPen);
    const det = tot > 700 ? Math.round(tot * 0.12) : 0;
    return {
      id,
      name,
      subtitle,
      targetEconMarginPct: round2(marginPct * 100),
      pisoUnitNoIgv: pUnit,
      techoUnitNoIgv: tUnit,
      subtotalNoIgv: sub,
      igvPen: igv,
      totalWithIgv: tot,
      profitCajaPen: pCaja,
      profitCajaPct: sub > 0 ? round2((pCaja / sub) * 100) : 0,
      profitEconPen: pEcon,
      profitEconPct: sub > 0 ? round2((pEcon / sub) * 100) : 0,
      detraccion12Pen: det,
      netoCuentaCorrientePen: round2(tot - det),
    };
  };

  const tiers: PoultryMeshPricingTier[] = [
    makeTier(
      'piso',
      'Tarifa Piso / Cliente Frecuente (30% Econ.)',
      'Cubre reposición de tejedora 2011, alquiler VES y estadía con margen sano mínimo.',
      0.3
    ),
    makeTier(
      'recomendado',
      `Tarifa Recomendada Calidad Estrumetal (${Math.round(config.margenObjetivoEconomicoPct * 100)}% Econ.)`,
      'Captura valor por calidad superior de soldadura y financia modernización de tejedora.',
      config.margenObjetivoEconomicoPct
    ),
    makeTier(
      'premium',
      'Tarifa Maquila a Competidores / Prioritaria (45% Econ.)',
      'Recomendada cuando el tercero compite en jaulas y aprovecha tu cuello de botella.',
      0.45
    ),
  ];

  const commercialClauses: string[] = [
    `Alcance del servicio: ${
      config.processes.enderezadoCorte
        ? 'Incluye descarga, enderezado y corte desde rollo, tejido en soldadora múltiple, '
        : 'Servicio de tejido/soldadura sobre varillas enderezadas y cortadas provistas por el cliente (sin enderezado). '
    }${
      config.processes.recorteCizallaYFlap
        ? 'recorte lateral con cizalla, pulido con disco flap'
        : 'sin recorte lateral ni pulido con disco flap (acabado por cuenta del cliente)'
    }${
      config.processes.doblezMallas
        ? `, doblez en plegadora (${config.doblecesPorPiso} bajadas/piso · ${config.doblecesPorTecho} bajadas/techo)`
        : ' y sin doblez en plegadora'
    }${
      config.processes.enzunchadoPrecintos
        ? ' y enzunchado con precintos plásticos.'
        : ' (sin precintos).'
    }`,
    `Control de estadía y almacenaje en planta VES: la tarifa incluye hasta ${config.diasGraciaEstadia} días calendario de custodia sin costo desde el aviso de término por lote. Pasado ese plazo se facturará S/ ${config.tarifaDemurragePalletDiaPen.toFixed(2)} + IGV por pallet/día (lotes de 250 u) por ocupación de espacio en planta.`,
    `Logística de descarga y carga: incluye descarga de varillas en puerta de planta, traslado interno de 25 m a zona de carga y subida al camión del cliente en paquetes de 10 mallas (cuadrilla de 3 personas para despachos hasta 250 mallas; 4 personas para camiones mayores a 250 mallas).`,
    `Facturación y Detracción SUNAT (Perú): al ser servicio de fabricación por encargo con material del cliente (Anexo 3 — Código 025) por monto mayor a S/ 700, aplica detracción del 12% sobre el total con IGV (S/ ${detraccion12Pen.toLocaleString('en-US')} a cuenta BN + S/ ${round2(recommendedTotalWithIgv - detraccion12Pen).toLocaleString('en-US', { minimumFractionDigits: 2 })} a cuenta corriente).`,
    `Condición por entregas parciales: el primer lote de ${pisos.deliveredQty} pisos ya retirado se liquida contra entrega/conformidad (${fmtPen2(entregadoTotalWithIgv)} c/IGV) y el saldo de ${pisos.pendingQty} pisos + ${techos.qty} techos (${fmtPen2(pendienteTotalWithIgv)} c/IGV) se cancela previo al retiro de cada lote.`,
  ];

  const gapTotal = round2(recommendedSubtotalNoIgv - legacySubtotalNoIgv);
  const annualizedOpportunityLossNote =
    gapTotal > 0
      ? `Cobrar S/ ${config.precioActualClientePisoPen.toFixed(2)}/piso y S/ ${config.precioActualClienteTechoPen.toFixed(2)}/techo deja S/ ${gapTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} sobre la mesa en este solo pedido (margen económico de apenas ${legacyProfitEconPct.toFixed(1)}%).`
      : `Tu precio de referencia actual cubre o supera la tarifa recomendada en este escenario.`;

  return {
    config,
    rates: {
      geiserCha,
      gustavoCha,
      jorgeCha,
      rubenCha,
      ayudanteCha,
      operarioActivoNombre,
      operarioActivoCha,
      indirectosLimpiosHh,
      alquilerPlantaMetalHh,
      alquilerM2Mes,
      posesionHoraPisos: round2(posesionHoraPisos),
      posesionHoraTechos: round2(posesionHoraTechos),
      cobreHoraPisos: round2(cobreHoraPisos),
      cobreHoraTechos: round2(cobreHoraTechos),
      energiaHoraPisos: round2(energiaHoraPisos),
      energiaHoraTechos: round2(energiaHoraTechos),
      pesoBarraCobreKg,
    },
    chronometer: {
      measuredHours: round2(measuredHours),
      measuredDaysEquiv: round2(measuredDaysEquiv),
      pisosPerHour: round2(pisosPerHour),
      pisosPerDay: round2(pisosPerDay),
      minutesPerPiso: round2(minutesPerPiso),
      techosPerHour: round2(techosPerHour),
      minutesPerTecho: round2(minutesPerTecho),
    },
    pisos,
    techos,
    totals: {
      totalUnits,
      totalWeavingHours,
      totalWeavingDays,
      totalDirectHh,
      totalSupervisionHh,
      totalCajaPen,
      totalEconPen,
      recommendedSubtotalNoIgv,
      recommendedIgvPen,
      recommendedTotalWithIgv,
      recommendedProfitCajaPen,
      recommendedProfitCajaPct,
      recommendedProfitEconPen,
      recommendedProfitEconPct,
      detraccion12Pen,
      entregadoSubtotalNoIgv,
      entregadoTotalWithIgv,
      pendienteSubtotalNoIgv,
      pendienteTotalWithIgv,
      legacySubtotalNoIgv,
      legacyProfitEconPen,
      legacyProfitEconPct,
      annualizedOpportunityLossNote,
    },
    tiers,
    commercialClauses,
  };
}

/**
 * Exports the evaluated poultry mesh order into Estrumetal's 3-Zone Excel sheet format.
 */
export function buildPoultryMeshExcelPreset(
  evalRes: PoultryMeshEvaluationResult
): ExcelCostSheetConfig {
  const { config, rates, pisos, techos } = evalRes;
  const jornadaH = config.horasJornadaNormal;

  const pisosTejidoDays = round2(pisos.weavingHours / jornadaH);
  const techosTejidoDays = round2(techos.weavingHours / jornadaH);
  const pisosSupDays = round2(pisos.supervisionHours / jornadaH);
  const techosSupDays = round2(techos.supervisionHours / jornadaH);

  const pisosLogDays = round2(
    ((pisos.stages.find((s) => s.id === 'descarga')?.hours || 0) +
      (pisos.stages.find((s) => s.id === 'carga_25m')?.hours || 0)) /
      jornadaH
  );
  const techosLogDays = round2(
    ((techos.stages.find((s) => s.id === 'descarga')?.hours || 0) +
      (techos.stages.find((s) => s.id === 'carga_25m')?.hours || 0)) /
      jornadaH
  );

  const pisosExtraNonMach = round2(
    (pisos.stages.find((s) => s.id === 'enderezado')?.econPen || 0) +
      (pisos.stages.find((s) => s.id === 'acabado_flap')?.econPen || 0) +
      (pisos.stages.find((s) => s.id === 'doblez_jfy')?.econPen || 0) +
      (pisos.stages.find((s) => s.id === 'precintos')?.econPen || 0) +
      (pisos.stages.find((s) => s.id === 'estadia_pallets')?.econPen || 0)
  );
  const techosExtraNonMach = round2(
    (techos.stages.find((s) => s.id === 'enderezado')?.econPen || 0) +
      (techos.stages.find((s) => s.id === 'acabado_flap')?.econPen || 0) +
      (techos.stages.find((s) => s.id === 'doblez_jfy')?.econPen || 0) +
      (techos.stages.find((s) => s.id === 'precintos')?.econPen || 0) +
      (techos.stages.find((s) => s.id === 'estadia_pallets')?.econPen || 0)
  );

  const totalIndyAlqRate = round2(rates.indirectosLimpiosHh + rates.alquilerPlantaMetalHh);

  return {
    clientOrOrderTitle: `Servicio Mallas Avícolas (${config.clientName}) — ${config.pisosQty} Pisos + ${config.techosQty} Techos`,
    dateStr: new Date().toLocaleDateString('es-PE'),
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent: config.margenObjetivoEconomicoPct,
    minFreeColumnsInCostBlock: 13,
    operators: [
      {
        id: 'op-tejedora',
        name: rates.operarioActivoNombre,
        role: 'Operario Tejedora de Mallas',
        hourlyRate: rates.operarioActivoCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-jorge',
        name: 'Torres Aparco Jorge',
        role: 'Encargado Mallas / Supervisión MOI',
        hourlyRate: rates.jorgeCha,
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
      {
        id: 'op-logistica',
        name: 'Cuadrilla Descarga/Carga (3 pers)',
        role: 'Logística Planta VES',
        hourlyRate: round2((rates.ayudanteCha * 2 + rates.operarioActivoCha) / 3),
        includeDailyOvertime: false,
        dailyOvertimeHours: 0,
      },
    ],
    processes: [
      { id: 'proc-tejido', name: 'Tejido Mallas', assignedOperatorIds: ['op-tejedora'] },
      { id: 'proc-sup', name: 'Supervisión/Setup', assignedOperatorIds: ['op-jorge'] },
      { id: 'proc-log', name: 'Descarga/Carga', assignedOperatorIds: ['op-logistica'] },
    ],
    machines: [
      {
        id: 'maq-pisos-2011',
        name: 'Tejedora Pisos 2011',
        category: 'maquina',
        totalCostPen: round2(
          pisos.weavingHours *
            (rates.energiaHoraPisos +
              config.mantHoraPisosPen +
              rates.cobreHoraPisos +
              rates.posesionHoraPisos)
        ),
        hourlyRatePen: round2(
          rates.energiaHoraPisos +
            config.mantHoraPisosPen +
            rates.cobreHoraPisos +
            rates.posesionHoraPisos
        ),
        sourceLabel: 'Hechiza 2011 (Luz+Cu+Mant+Reposición)',
      },
      {
        id: 'maq-techos-2011',
        name: 'Tejedora Techos 2011',
        category: 'maquina',
        totalCostPen: round2(
          techos.weavingHours *
            (rates.energiaHoraTechos +
              config.mantHoraTechosPen +
              rates.cobreHoraTechos +
              rates.posesionHoraTechos)
        ),
        hourlyRatePen: round2(
          rates.energiaHoraTechos +
            config.mantHoraTechosPen +
            rates.cobreHoraTechos +
            rates.posesionHoraTechos
        ),
        sourceLabel: 'Hechiza 2011 menor (Luz+Cu+Mant+Reposición)',
      },
      {
        id: 'taller-ves-mallas',
        name: 'Indirectos + Local VES',
        category: 'taller',
        totalCostPen: round2(
          (pisos.directLaborHoursTotal + techos.directLaborHoursTotal) * totalIndyAlqRate
        ),
        hourlyRatePen: totalIndyAlqRate,
        sourceLabel: `Ind. S/ ${rates.indirectosLimpiosHh}/h + VES S/ ${rates.alquilerPlantaMetalHh}/h`,
      },
    ],
    consumables: [
      {
        id: 'cons-estadia',
        name: 'Estadía VES + Pallets / Extras',
        unitCostPen: 1,
      },
    ],
    products: [
      {
        id: 'prod-pisos-484',
        name: `Servicio Malla Piso (${pisos.dimensionsLabel})`,
        qty: pisos.qty,
        sharedWorkshopHours: pisos.directLaborHoursTotal,
        processDays: {
          'proc-tejido': { 'op-tejedora': pisosTejidoDays },
          'proc-sup': { 'op-jorge': pisosSupDays },
          'proc-log': { 'op-logistica': pisosLogDays },
        },
        machineHours: {
          'maq-pisos-2011': pisos.weavingHours,
          'maq-techos-2011': 0,
        },
        consumableUnits: {
          'cons-estadia': pisosExtraNonMach,
        },
        materials: [],
        manualMaterialCostPen: 0,
        extraPerPieceS: 0,
      },
      {
        id: 'prod-techos-484',
        name: `Servicio Malla Techo (${techos.dimensionsLabel})`,
        qty: techos.qty,
        sharedWorkshopHours: techos.directLaborHoursTotal,
        processDays: {
          'proc-tejido': { 'op-tejedora': techosTejidoDays },
          'proc-sup': { 'op-jorge': techosSupDays },
          'proc-log': { 'op-logistica': techosLogDays },
        },
        machineHours: {
          'maq-pisos-2011': 0,
          'maq-techos-2011': techos.weavingHours,
        },
        consumableUnits: {
          'cons-estadia': techosExtraNonMach,
        },
        materials: [],
        manualMaterialCostPen: 0,
        extraPerPieceS: 0,
      },
    ],
  };
}
