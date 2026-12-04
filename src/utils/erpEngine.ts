export type CurrencyCode = 'PEN' | 'USD';

export type QuotationLifecycleStatus =
  | 'Borrador'
  | 'Enviada'
  | 'Aceptada'
  | 'Rechazada';

export interface TechnicalAttachment {
  id: string;
  fileName: string;
  fileType: 'DXF / CAD' | 'Plano PDF' | 'STEP 3D' | 'Especificación';
  version: string;
  dimensionsSummary: string;
  uploadedAt: string;
  cadPreset: 'comedero' | 'portico' | 'gabinete' | 'conico';
}

export interface MachineResource {
  id: string;
  code: string;
  name: string;
  area: 'Corte' | 'Punzonado' | 'Doblez' | 'Prensado' | 'Soldadura' | 'Pintura' | 'Armado';
  replacementValueUsd: number;
  usefulLifeYears: number;
  powerKw: number;
  energyCostPenPerKwh: number;
  compressedAirPenPerHour: number;
  maintenancePenPerHour: number;
  weeklyCapacityHours: number;
  currentAssignedHours: number;
  status: 'Operativa' | 'En Producción' | 'Mantenimiento' | 'En Espera';
  activeOpCode?: string;
}

export interface MetalProcessLine {
  id: string;
  processName: 'Corte' | 'Punzonado' | 'Doblez' | 'Chancado' | 'Soldadura' | 'Armado' | 'Pintura';
  machineId: string;
  operatorsCount: number;
  timeValue: number;
  timeUnit: 'horas' | 'días' | 'min';
}

export interface MetalSubPiece {
  id: string;
  name: string;
  qtyPerAssembly: number;
  hhTotal: number;
  machineHoursTotal: number;
  materialCostUsd: number;
}

export interface MetalMaterialLine {
  id: string;
  materialId: string;
  name: string;
  unit: string;
  consumptionPerPiece: number;
  yieldPerUnit: number;
  unitPriceUsd: number;
  included: boolean;
}

export interface MetalQuotePiece {
  id: string;
  category: 'Jaula' | 'Automático' | 'Estructura' | 'Mobiliario';
  name: string;
  includedInQuote: boolean;
  includeMaterial: boolean;
  baseMode: 'por módulo' | 'por juego autom.' | 'fijo del lote';
  qtyPerBase: number;
  measuredForQty: number;
  customMarginPct: number;
  notes: string;
  // Technical specifications requested by user
  dimensionsMm?: {
    length: number;
    width: number;
    thickness: number;
  };
  steelGrade?: 'Galvanizado G40' | 'Galvanizado G60' | 'Acero LAF' | 'Acero LAC' | 'Acero Inox 304';
  surfaceFinish?: 'Galvanizado de origen' | 'Pintura Electrostática RAL 7021' | 'Pintura Electrostática RAL 9005' | 'Decapado G4 + Pintura' | 'Zincado Electrolítico';
  cadPreset?: 'comedero' | 'portico' | 'gabinete' | 'conico';
  attachments?: TechnicalAttachment[];
  processes: MetalProcessLine[];
  subPieces: MetalSubPiece[];
  materials: MetalMaterialLine[];
}

export interface MetalQuotation {
  id: string;
  code: string;
  specialty: 'Avícola' | 'Retail' | 'Estructuras';
  referenceName: string;
  clientName: string;
  ruc: string;
  attention: string;
  projectName: string;
  productName: string;
  date: string;
  modality: 'Por etapas · sin armado in situ' | 'Llave en mano · con armado' | 'Producción por lote';
  status: 'BORRADOR' | 'EMITIDA' | 'APROBADA' | 'EN PRODUCCIÓN';
  lifecycleStatus?: QuotationLifecycleStatus;
  currency: CurrencyCode;
  modulesCount: number;
  autoSetsCount: number;
  exchangeRate: number;
  tariffHHPen: number;
  defaultMarginPct: number;
  hoursPerDay: number;
  chargeMachineFROR: boolean;
  attachments?: TechnicalAttachment[];
  pieces: MetalQuotePiece[];
}

// Fast Spreadsheet ("Sheet Rápido") Document Model for flexible quoting
export interface QuickSheetRow {
  id: string;
  itemCode: string;
  description: string;
  materialSpec: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  finishSpec: string;
  qty: number;
  processHours: number;
  materialUnitCostPen: number;
  marginPct: number;
}

export interface QuickSheetDocument {
  id: string;
  code: string;
  title: string;
  clientName: string;
  date: string;
  lifecycleStatus: QuotationLifecycleStatus;
  currency: CurrencyCode;
  exchangeRate: number;
  tariffHHPen: number;
  machineRatePen: number;
  notes: string;
  rows: QuickSheetRow[];
}

export interface WorkspaceTab {
  id: string;
  title: string;
  code: string;
  docType: 'ingenieria' | 'sheet' | 'pintura';
  targetId: string;
  badgeColor: string;
}

export type OxidationGrade = 'G0' | 'G1' | 'G2' | 'G3' | 'G4_PULIR' | 'G4_PICADURA';

export interface OxidationMethodSpec {
  grade: OxidationGrade;
  codeLabel: string;
  name: string;
  description: string;
  m2PerHH: number;
  sandpaperSheetsPerM2: number;
  discsPerM2: number;
  chemicalLitersPerM2: number;
  ragKgPerM2: number;
  grinderWearPenPerHH: number;
  source: 'Supuesto' | 'Medido en planta';
}

export interface PaintPowderCatalogItem {
  id: string;
  displayName: string;
  commercialCode: string;
  ralCode: string;
  finish: 'Semimate' | 'Liso brillante' | 'Mate' | 'Gofrado' | 'Granulado' | 'Metálico';
  hexPreview: string;
  pricePenPerKg: number;
  updatedAt: string;
  active: boolean;
  stockKg: number;
}

export interface PaintPieceLine {
  id: string;
  name: string;
  qty: number;
  areaM2PerUnit: number;
  powderKgOverride?: number;
  oxidationGrade: OxidationGrade;
  customDecapadoHH?: number;
  notes?: string;
}

export interface PaintParameters {
  glpCostPerRefillPen: number;
  bakesPerRefill: number;
  startupExtraPct: number;
  minutesPerBake: number;
  ovenDepreciationAndPowerPenPerHour: number;
  tankChemPenPerBake: number;
  tankHHPerBake: number;
  powderKgPerM2: number;
  applyHHPerKg: number;
  hangUnloadMinPerPiece: number;
  packMinPerPiece: number;
  chemicalDensityKgPerL: number;
  marketMinPenPerBake: number;
  marketMaxPenPerBake: number;
}

export interface PaintQuotation {
  id: string;
  code: string;
  workName: string;
  clientName: string;
  ruc: string;
  date: string;
  status: 'Cotizando' | 'Emitida' | 'En Producción' | 'Cerrada';
  lifecycleStatus?: QuotationLifecycleStatus;
  powderId: string;
  marginOnSalePct: number;
  occupancyPct: number;
  tariffHHPen: number;
  forcedBakesCount: number;
  useTripleTank: boolean;
  otherCostsPen: number;
  otherCostsDescription: string;
  generalNotes: string;
  pieces: PaintPieceLine[];
}

export interface ProductionOrder {
  id: string;
  code: string;
  name: string;
  hasClient: boolean;
  clientName: string;
  orderCodes: string[];
  specialty: 'Avícola' | 'Retail' | 'Pintura' | 'Stock / Estructuras';
  status: 'Cotizando' | 'En producción' | 'Control Calidad' | 'Cerrada';
   operationalState?: 'En curso' | 'Pendiente' | 'Completada';
  startDate: string;
  dueDate: string;
  itemsCount: number;
  currency: CurrencyCode;
  quotedSalePen: number;
  quotedMaterialCostPen: number;
  actualMaterialCostPen: number;
  quotedHH: number;
  actualHH: number;
  wearAndMachineCostPen: number;
  tariffHHPen: number;
  occupancyPct: number;
  marginTargetPct: number;
  stageProgress: {
    corte: number;
    punzonado: number;
    doblez: number;
    soldadura: number;
    pintura: number;
    despacho: number;
  };
  assignedMachineIds: string[];
}

export interface PlantOperator {
  id: string;
  dni: string;
  fullName: string;
  role: 'Soldador Homologado MIG/TIG' | 'Operador CNC Punzonadora/Plegadora' | 'Pintor Electrostático' | 'Operario Corte y Prensa' | 'Operario Decapado y Acabado' | 'Supervisor de Planta';
  area: 'Corte y Punzonado' | 'Plegado y Prensas' | 'Soldadura y Armado' | 'Pintura y Decapado' | 'Supervisión';
  baseMonthlySalaryPen: number;
  hasFamilyAllowance: boolean;
  sctrRiskPct: number;
  monthlyBaseHours: number;
  loggedRegularHoursWeek: number;
  loggedOvertime25HoursWeek: number;
  loggedOvertime35HoursWeek: number;
  activeProductionId: string;
  attendanceStatus: 'En Planta' | 'Turno Completado' | 'Licencia / Descanso';
}

export interface ProductionTimeMaterialLog {
  id: string;
  code: string;
  date: string;
  productionId: string;
  operatorId: string;
  machineId: string;
  processStage: 'Corte' | 'Punzonado' | 'Doblez' | 'Soldadura' | 'Pintura y Decapado' | 'Armado';
  startTime: string; // HH:mm e.g. "07:30"
  endTime: string;   // HH:mm e.g. "16:30"
  breakMinutes: number; // e.g. 45
  piecesCompleted: number;
  scrapPieces: number;
  materialId: string;
  materialQtyUsed: number;
  validationStatus: 'Pendiente' | 'Validado' | 'Observado';
  validatedBy?: string;
  notes: string;
}

export interface RawMaterialItem {
  id: string;
  sku: string;
  name: string;
  category: 'Planchas Acero' | 'Tubos y Perfiles' | 'Químicos y Decapado' | 'Abrasivos y Consumibles' | 'Gases y Soldadura';
  unit: string;
  pricePen: number | null;
  priceUsd: number | null;
  stockCurrent: number;
  stockMin: number;
  supplier: string;
  yieldNote?: string;
}

// ============================================================================
// PURE CALCULATION FUNCTIONS
// ============================================================================

/**
 * Calculates theoretical steel sheet/plate weight in kg using density 7.85 g/cm3
 */
export function calculateSteelPieceWeightKg(
  lengthMm: number,
  widthMm: number,
  thicknessMm: number
): { weightKg: number; areaM2: number } {
  const areaM2 = Math.max(0, (lengthMm / 1000) * (widthMm / 1000));
  const weightKg = areaM2 * Math.max(0, thicknessMm) * 7.85;
  return {
    weightKg: Number(weightKg.toFixed(3)),
    areaM2: Number(areaM2.toFixed(3)),
  };
}

/**
 * Calculates QuickSheet ("Hoja de Cotización Rápida") row and total metrics
 */
export function calculateQuickSheetSummary(sheet: QuickSheetDocument) {
  const rowMetrics = sheet.rows.map((r) => {
    const { weightKg, areaM2 } = calculateSteelPieceWeightKg(
      r.lengthMm,
      r.widthMm,
      r.thicknessMm
    );
    const totalWeightKg = weightKg * r.qty;
    const materialTotalPen = r.qty * r.materialUnitCostPen;
    const laborAndMachinePen =
      r.processHours * (sheet.tariffHHPen + sheet.machineRatePen);
    const directCostPen = materialTotalPen + laborAndMachinePen;
    const marginRatio = Math.min(0.85, Math.max(0, r.marginPct / 100));
    const saleTotalPen =
      marginRatio < 1 ? directCostPen / (1 - marginRatio) : directCostPen;
    const unitSalePen = r.qty > 0 ? saleTotalPen / r.qty : 0;

    return {
      row: r,
      unitWeightKg: weightKg,
      unitAreaM2: areaM2,
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      materialTotalPen: Number(materialTotalPen.toFixed(2)),
      laborAndMachinePen: Number(laborAndMachinePen.toFixed(2)),
      directCostPen: Number(directCostPen.toFixed(2)),
      saleTotalPen: Number(saleTotalPen.toFixed(2)),
      unitSalePen: Number(unitSalePen.toFixed(2)),
    };
  });

  const totalCostPen = rowMetrics.reduce((acc, m) => acc + m.directCostPen, 0);
  const totalSalePen = rowMetrics.reduce((acc, m) => acc + m.saleTotalPen, 0);
  const totalHours = sheet.rows.reduce((acc, r) => acc + r.processHours, 0);
  const totalWeightKg = rowMetrics.reduce((acc, m) => acc + m.totalWeightKg, 0);
  const utilityPen = totalSalePen - totalCostPen;
  const effectiveMarginPct =
    totalSalePen > 0 ? (utilityPen / totalSalePen) * 100 : 0;

  return {
    rowMetrics,
    totalCostPen: Number(totalCostPen.toFixed(2)),
    totalSalePen: Number(totalSalePen.toFixed(2)),
    totalWithIgvPen: Number((totalSalePen * 1.18).toFixed(2)),
    utilityPen: Number(utilityPen.toFixed(2)),
    effectiveMarginPct: Number(effectiveMarginPct.toFixed(1)),
    totalHours: Number(totalHours.toFixed(1)),
    totalWeightKg: Number(totalWeightKg.toFixed(1)),
  };
}

/**
 * Calculates elapsed net hours, labor cost, machine cost, and material cost for a floor Time & Material Log
 */
export function calculateTimeMaterialLogMetrics(
  log: ProductionTimeMaterialLog,
  machines: MachineResource[],
  rawMaterials: RawMaterialItem[],
  tariffHHPen: number = 28.06,
  exchangeRate: number = 3.75
): {
  netHours: number;
  regularHours: number;
  overtimeHours: number;
  laborCostPen: number;
  machineCostPen: number;
  materialCostPen: number;
  totalLogCostPen: number;
} {
  const parseMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map((n) => Number(n) || 0);
    return h * 60 + m;
  };
  const startMin = parseMinutes(log.startTime);
  const endMin = parseMinutes(log.endTime);
  const rawDiffMin = endMin >= startMin ? endMin - startMin : 24 * 60 - startMin + endMin;
  const netMin = Math.max(0, rawDiffMin - Math.max(0, log.breakMinutes));
  const netHours = Number((netMin / 60).toFixed(2));

  const regularHours = Number(Math.min(8.5, netHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, netHours - 8.5).toFixed(2));

  const laborCostPen =
    regularHours * tariffHHPen + overtimeHours * tariffHHPen * 1.25;

  const machine = machines.find((m) => m.id === log.machineId);
  const machineRatePen = machine
    ? calculateMachineHourlyRate(machine, exchangeRate).totalPenPerHour
    : 28.0;
  const machineCostPen = netHours * machineRatePen;

  const mat = rawMaterials.find((r) => r.id === log.materialId);
  const matUnitPen = mat
    ? mat.pricePen !== null
      ? mat.pricePen
      : (mat.priceUsd || 0) * exchangeRate
    : 42.0;
  const materialCostPen = log.materialQtyUsed * matUnitPen;

  const totalLogCostPen = laborCostPen + machineCostPen + materialCostPen;

  return {
    netHours,
    regularHours,
    overtimeHours,
    laborCostPen: Number(laborCostPen.toFixed(2)),
    machineCostPen: Number(machineCostPen.toFixed(2)),
    materialCostPen: Number(materialCostPen.toFixed(2)),
    totalLogCostPen: Number(totalLogCostPen.toFixed(2)),
  };
}

/**
 * Calculates total hourly machine rate (FROR + Electricity + Compressed Air + Maintenance) in PEN and USD
 */
export function calculateMachineHourlyRate(
  machine: MachineResource,
  exchangeRate: number = 3.75
): {
  depreciationPenPerHour: number;
  energyPenPerHour: number;
  totalPenPerHour: number;
  totalUsdPerHour: number;
  utilizationPct: number;
} {
  const hoursPerYear = Math.max(1, machine.weeklyCapacityHours * 50);
  const depreciationUsdPerHour =
    machine.usefulLifeYears > 0
      ? machine.replacementValueUsd / (machine.usefulLifeYears * hoursPerYear)
      : 0;
  const depreciationPenPerHour = depreciationUsdPerHour * exchangeRate;
  const energyPenPerHour = machine.powerKw * machine.energyCostPenPerKwh;
  const totalPenPerHour =
    depreciationPenPerHour +
    energyPenPerHour +
    machine.compressedAirPenPerHour +
    machine.maintenancePenPerHour;
  const totalUsdPerHour = exchangeRate > 0 ? totalPenPerHour / exchangeRate : 0;
  const utilizationPct =
    machine.weeklyCapacityHours > 0
      ? Math.min(100, Math.round((machine.currentAssignedHours / machine.weeklyCapacityHours) * 100))
      : 0;

  return {
    depreciationPenPerHour: Number(depreciationPenPerHour.toFixed(2)),
    energyPenPerHour: Number(energyPenPerHour.toFixed(2)),
    totalPenPerHour: Number(totalPenPerHour.toFixed(2)),
    totalUsdPerHour: Number(totalUsdPerHour.toFixed(2)),
    utilizationPct,
  };
}

/**
 * Bidirectional material consumption <-> yield helper
 */
export function syncMaterialConsumptionAndYield(
  changedField: 'consumption' | 'yield',
  newValue: number
): { consumptionPerPiece: number; yieldPerUnit: number } {
  if (newValue <= 0 || !Number.isFinite(newValue)) {
    return { consumptionPerPiece: 0, yieldPerUnit: 0 };
  }
  if (changedField === 'consumption') {
    return {
      consumptionPerPiece: Number(newValue.toFixed(4)),
      yieldPerUnit: Number((1 / newValue).toFixed(2)),
    };
  } else {
    return {
      consumptionPerPiece: Number((1 / newValue).toFixed(4)),
      yieldPerUnit: Number(newValue.toFixed(2)),
    };
  }
}

/**
 * Calculates full metrics for a single MetalQuotePiece (including processes, sub-pieces, and BOM materials)
 */
export function calculateMetalPieceMetrics(
  piece: MetalQuotePiece,
  quote: Pick<
    MetalQuotation,
    | 'modulesCount'
    | 'autoSetsCount'
    | 'exchangeRate'
    | 'tariffHHPen'
    | 'defaultMarginPct'
    | 'hoursPerDay'
    | 'chargeMachineFROR'
  >,
  machines: MachineResource[]
): {
  totalQuantity: number;
  scaleFactor: number;
  directProcessHH: number;
  directMachineHours: number;
  subPiecesHH: number;
  subPiecesCostUsd: number;
  totalHH: number;
  totalMachineHours: number;
  materialCostUsd: number;
  laborCostUsd: number;
  machineCostUsd: number;
  totalCostUsd: number;
  salePriceUsd: number;
  unitSalePriceUsd: number;
  effectiveMarginPct: number;
} {
  const baseMultiplier =
    piece.baseMode === 'por módulo'
      ? quote.modulesCount
      : piece.baseMode === 'por juego autom.'
      ? quote.autoSetsCount
      : 1;
  const totalQuantity = Math.max(0, piece.qtyPerBase * baseMultiplier);
  const measuredFor = Math.max(1, piece.measuredForQty);
  const scaleFactor = totalQuantity / measuredFor;
  const exchangeRate = quote.exchangeRate > 0 ? quote.exchangeRate : 3.75;
  const tariffHHUsd = quote.tariffHHPen > 0 ? quote.tariffHHPen / exchangeRate : 5.71;

  let directProcessHH = 0;
  let directMachineHours = 0;
  let directMachineCostUsd = 0;

  for (const proc of piece.processes) {
    const hoursMeasured =
      proc.timeUnit === 'días'
        ? proc.timeValue * quote.hoursPerDay
        : proc.timeUnit === 'min'
        ? proc.timeValue / 60
        : proc.timeValue;

    const scaledMachineHours = hoursMeasured * scaleFactor;
    const scaledHH = scaledMachineHours * Math.max(1, proc.operatorsCount);

    directMachineHours += scaledMachineHours;
    directProcessHH += scaledHH;

    if (quote.chargeMachineFROR) {
      const machine = machines.find((m) => m.id === proc.machineId);
      const machineRateUsd = machine
        ? calculateMachineHourlyRate(machine, exchangeRate).totalUsdPerHour
        : 12.5;
      directMachineCostUsd += scaledMachineHours * machineRateUsd;
    }
  }

  let subPiecesHH = 0;
  let subPiecesMachineHours = 0;
  let subPiecesCostUsd = 0;

  for (const sub of piece.subPieces) {
    const subScaledHH = sub.hhTotal * scaleFactor;
    const subScaledMach = sub.machineHoursTotal * scaleFactor;
    const subMatUsd = piece.includeMaterial ? sub.materialCostUsd * scaleFactor : 0;
    const subLaborUsd = subScaledHH * tariffHHUsd;
    const subMachUsd = quote.chargeMachineFROR ? subScaledMach * 14.0 : 0;
    const subCost = subMatUsd + subLaborUsd + subMachUsd;

    subPiecesHH += subScaledHH;
    subPiecesMachineHours += subScaledMach;
    subPiecesCostUsd += subCost;
  }

  let directMaterialCostUsd = 0;
  if (piece.includeMaterial) {
    for (const mat of piece.materials) {
      if (!mat.included) continue;
      const unitsToBuy = mat.consumptionPerPiece * totalQuantity;
      directMaterialCostUsd += unitsToBuy * mat.unitPriceUsd;
    }
  }

  const totalHH = directProcessHH + subPiecesHH;
  const totalMachineHours = directMachineHours + subPiecesMachineHours;
  const laborCostUsd = totalHH * tariffHHUsd;
  const machineCostUsd = directMachineCostUsd + (quote.chargeMachineFROR ? subPiecesMachineHours * 14.0 : 0);
  const materialCostUsd = directMaterialCostUsd + (piece.includeMaterial ? subPiecesCostUsd - subPiecesHH * tariffHHUsd - (quote.chargeMachineFROR ? subPiecesMachineHours * 14.0 : 0) : 0);

  const totalCostUsd = materialCostUsd + laborCostUsd + machineCostUsd;
  const effectiveMarginPct =
    piece.customMarginPct >= 0 ? piece.customMarginPct : quote.defaultMarginPct;

  const marginRatio = Math.min(0.85, Math.max(0, effectiveMarginPct / 100));
  const salePriceUsd = marginRatio < 1 ? totalCostUsd / (1 - marginRatio) : totalCostUsd;
  const unitSalePriceUsd = totalQuantity > 0 ? salePriceUsd / totalQuantity : 0;

  return {
    totalQuantity,
    scaleFactor: Number(scaleFactor.toFixed(2)),
    directProcessHH: Number(directProcessHH.toFixed(2)),
    directMachineHours: Number(directMachineHours.toFixed(2)),
    subPiecesHH: Number(subPiecesHH.toFixed(2)),
    subPiecesCostUsd: Number(subPiecesCostUsd.toFixed(2)),
    totalHH: Number(totalHH.toFixed(1)),
    totalMachineHours: Number(totalMachineHours.toFixed(1)),
    materialCostUsd: Number(materialCostUsd.toFixed(2)),
    laborCostUsd: Number(laborCostUsd.toFixed(2)),
    machineCostUsd: Number(machineCostUsd.toFixed(2)),
    totalCostUsd: Number(totalCostUsd.toFixed(2)),
    salePriceUsd: Number(salePriceUsd.toFixed(2)),
    unitSalePriceUsd: Number(unitSalePriceUsd.toFixed(4)),
    effectiveMarginPct,
  };
}

/**
 * Calculates the overall summary of a MetalQuotation
 */
export function calculateMetalQuoteSummary(
  quote: MetalQuotation,
  machines: MachineResource[]
): {
  withoutAutoUsd: number;
  withoutAutoPerModuleUsd: number;
  withoutAutoWithIgvUsd: number;
  autoOnlyUsd: number;
  autoPerSetUsd: number;
  withAutoUsd: number;
  withAutoPerModuleUsd: number;
  withAutoWithIgvUsd: number;
  totalCostUsd: number;
  totalMaterialUsd: number;
  totalLaborUsd: number;
  totalMachineUsd: number;
  realMarginPct: number;
  totalHH: number;
  totalMachineHours: number;
  plantWeeksEstimated: number;
} {
  let withoutAutoUsd = 0;
  let autoOnlyUsd = 0;
  let totalCostUsd = 0;
  let totalMaterialUsd = 0;
  let totalLaborUsd = 0;
  let totalMachineUsd = 0;
  let totalHH = 0;
  let totalMachineHours = 0;

  for (const piece of quote.pieces) {
    if (!piece.includedInQuote) continue;
    const m = calculateMetalPieceMetrics(piece, quote, machines);
    if (piece.category === 'Automático' || piece.baseMode === 'por juego autom.') {
      autoOnlyUsd += m.salePriceUsd;
    } else {
      withoutAutoUsd += m.salePriceUsd;
    }
    totalCostUsd += m.totalCostUsd;
    totalMaterialUsd += m.materialCostUsd;
    totalLaborUsd += m.laborCostUsd;
    totalMachineUsd += m.machineCostUsd;
    totalHH += m.totalHH;
    totalMachineHours += m.totalMachineHours;
  }

  const withAutoUsd = withoutAutoUsd + autoOnlyUsd;
  const modules = Math.max(1, quote.modulesCount);
  const autoSets = Math.max(1, quote.autoSetsCount);

  const realMarginPct =
    withAutoUsd > 0 ? ((withAutoUsd - totalCostUsd) / withAutoUsd) * 100 : 0;

  const plantWeeksEstimated = Math.max(0.5, Number((totalHH / 496).toFixed(1)));

  return {
    withoutAutoUsd: Number(withoutAutoUsd.toFixed(2)),
    withoutAutoPerModuleUsd: Number((withoutAutoUsd / modules).toFixed(2)),
    withoutAutoWithIgvUsd: Number((withoutAutoUsd * 1.18).toFixed(2)),
    autoOnlyUsd: Number(autoOnlyUsd.toFixed(2)),
    autoPerSetUsd: Number((autoOnlyUsd / autoSets).toFixed(2)),
    withAutoUsd: Number(withAutoUsd.toFixed(2)),
    withAutoPerModuleUsd: Number((withAutoUsd / modules).toFixed(2)),
    withAutoWithIgvUsd: Number((withAutoUsd * 1.18).toFixed(2)),
    totalCostUsd: Number(totalCostUsd.toFixed(2)),
    totalMaterialUsd: Number(totalMaterialUsd.toFixed(2)),
    totalLaborUsd: Number(totalLaborUsd.toFixed(2)),
    totalMachineUsd: Number(totalMachineUsd.toFixed(2)),
    realMarginPct: Number(realMarginPct.toFixed(1)),
    totalHH: Math.round(totalHH),
    totalMachineHours: Number(totalMachineHours.toFixed(1)),
    plantWeeksEstimated,
  };
}

/**
 * Calculates full Powder Coating & Pickling cost breakdown and sale prices
 */
export function calculatePaintQuoteSummary(
  quote: PaintQuotation,
  params: PaintParameters,
  methods: OxidationMethodSpec[],
  powders: PaintPowderCatalogItem[],
  consumables: RawMaterialItem[],
  exchangeRate: number = 3.75
) {
  const powder = powders.find((p) => p.id === quote.powderId) || powders[0];
  const powderPricePenPerKg = powder ? powder.pricePenPerKg : 18;

  const glpPerBakePen =
    params.bakesPerRefill > 0
      ? (params.glpCostPerRefillPen / params.bakesPerRefill) *
        (1 + params.startupExtraPct / 100)
      : 23.83;
  const ovenPerBakePen =
    (params.minutesPerBake / 60) * params.ovenDepreciationAndPowerPenPerHour;

  const getConsumablePen = (skuPrefix: string, fallbackPen: number) => {
    const item = consumables.find((c) => c.sku.startsWith(skuPrefix));
    if (!item) return fallbackPen;
    if (item.pricePen !== null && item.pricePen > 0) return item.pricePen;
    if (item.priceUsd !== null && item.priceUsd > 0) return item.priceUsd * exchangeRate;
    return 0;
  };

  const sandpaperPricePen = getConsumablePen('ABR-LIJA-P80', 0);
  const discPricePen = getConsumablePen('ABR-DISCO-PULIR', 0);
  const ragPricePen = getConsumablePen('CON-TRAPO-IND', 0);
  const chemPt0201PenPerKg = getConsumablePen('QUI-PT0201', 15.15);
  const chemPt0201PenPerLiter = chemPt0201PenPerKg * params.chemicalDensityKgPerL;

  const hasAllConsumablePrices =
    sandpaperPricePen > 0 && discPricePen > 0 && ragPricePen > 0;

  let totalPiecesCount = 0;
  let totalAreaM2 = 0;
  let totalPowderKg = 0;
  let totalHangPackApplyHH = 0;
  let totalDecapadoHH = 0;
  let totalDecapadoConsumablesPen = 0;
  let totalDecapadoGrinderPen = 0;

  const marginRatio = Math.min(0.85, Math.max(0.05, quote.marginOnSalePct / 100));

  const pieceBreakdowns = quote.pieces.map((p) => {
    const method =
      methods.find((m) => m.grade === p.oxidationGrade) || methods[0];
    const totalM2 = p.qty * p.areaM2PerUnit;
    const powderKg =
      p.powderKgOverride !== undefined && p.powderKgOverride > 0
        ? p.powderKgOverride
        : totalM2 * params.powderKgPerM2;

    const hangPackHours =
      (p.qty * (params.hangUnloadMinPerPiece + params.packMinPerPiece)) / 60;
    const applyHours = powderKg * params.applyHHPerKg;
    const paintHH = hangPackHours + applyHours;

    const decapadoHH =
      p.customDecapadoHH !== undefined && p.customDecapadoHH >= 0
        ? p.customDecapadoHH
        : method.m2PerHH > 0
        ? totalM2 / method.m2PerHH
        : 0;

    const decapadoConsumablesPen = hasAllConsumablePrices
      ? totalM2 *
        (method.sandpaperSheetsPerM2 * sandpaperPricePen +
          method.discsPerM2 * discPricePen +
          method.chemicalLitersPerM2 * chemPt0201PenPerLiter +
          method.ragKgPerM2 * ragPricePen)
      : 0;

    const decapadoGrinderPen = decapadoHH * method.grinderWearPenPerHH;

    totalPiecesCount += p.qty;
    totalAreaM2 += totalM2;
    totalPowderKg += powderKg;
    totalHangPackApplyHH += paintHH;
    totalDecapadoHH += decapadoHH;
    totalDecapadoConsumablesPen += decapadoConsumablesPen;
    totalDecapadoGrinderPen += decapadoGrinderPen;

    return {
      piece: p,
      method,
      totalM2: Number(totalM2.toFixed(2)),
      powderKg: Number(powderKg.toFixed(2)),
      paintHH: Number(paintHH.toFixed(2)),
      decapadoHH: Number(decapadoHH.toFixed(2)),
      decapadoConsumablesPen: Number(decapadoConsumablesPen.toFixed(2)),
      decapadoGrinderPen: Number(decapadoGrinderPen.toFixed(2)),
    };
  });

  const bakesCount = Math.max(1, quote.forcedBakesCount || 1);
  const powderCostPen = totalPowderKg * powderPricePenPerKg;
  const hangPaintPackCostPen = totalHangPackApplyHH * quote.tariffHHPen;
  const tankHours = quote.useTripleTank ? bakesCount * params.tankHHPerBake : 0;
  const tankHoursCostPen = tankHours * quote.tariffHHPen;
  const tankChemCostPen = quote.useTripleTank ? bakesCount * params.tankChemPenPerBake : 0;
  const glpTotalPen = bakesCount * glpPerBakePen;
  const ovenTotalPen = bakesCount * ovenPerBakePen;
  const decapadoLaborCostPen = totalDecapadoHH * quote.tariffHHPen;

  const paintOnlyAbsorbedCostPen =
    powderCostPen +
    hangPaintPackCostPen +
    tankHoursCostPen +
    tankChemCostPen +
    glpTotalPen +
    ovenTotalPen +
    quote.otherCostsPen;

  const decapadoAbsorbedCostPen =
    decapadoLaborCostPen + totalDecapadoConsumablesPen + totalDecapadoGrinderPen;

  const absorbedCostTotalPen = paintOnlyAbsorbedCostPen + decapadoAbsorbedCostPen;

  const variableCashFloorPen =
    powderCostPen +
    tankChemCostPen +
    glpTotalPen +
    totalDecapadoConsumablesPen +
    totalDecapadoGrinderPen +
    quote.otherCostsPen;

  const totalHH = totalHangPackApplyHH + tankHours + totalDecapadoHH;

  const salePaintPen = paintOnlyAbsorbedCostPen / (1 - marginRatio);
  const saleDecapadoPen = decapadoAbsorbedCostPen / (1 - marginRatio);
  const saleValueNoIgvPen = salePaintPen + saleDecapadoPen;
  const saleValueWithIgvPen = saleValueNoIgvPen * 1.18;
  const utilityPen = saleValueNoIgvPen - absorbedCostTotalPen;
  const markupPct =
    absorbedCostTotalPen > 0 ? (utilityPen / absorbedCostTotalPen) * 100 : 0;

  const pieceResults = pieceBreakdowns.map((pb) => {
    const pieceShare =
      totalPiecesCount > 0 ? pb.piece.qty / totalPiecesCount : 1;
    const piecePaintCost =
      pb.powderKg * powderPricePenPerKg +
      pb.paintHH * quote.tariffHHPen +
      pieceShare * (tankHoursCostPen + tankChemCostPen + glpTotalPen + ovenTotalPen + quote.otherCostsPen);
    const pieceDecapadoCost =
      pb.decapadoHH * quote.tariffHHPen +
      pb.decapadoConsumablesPen +
      pb.decapadoGrinderPen;

    const piecePaintSalePen = piecePaintCost / (1 - marginRatio);
    const pieceDecapadoSalePen = pieceDecapadoCost / (1 - marginRatio);
    const pieceTotalSalePen = piecePaintSalePen + pieceDecapadoSalePen;

    return {
      ...pb,
      piecePaintSalePen: Number(piecePaintSalePen.toFixed(2)),
      pieceDecapadoSalePen: Number(pieceDecapadoSalePen.toFixed(2)),
      pieceTotalSalePen: Number(pieceTotalSalePen.toFixed(2)),
      unitSalePen: Number((pieceTotalSalePen / Math.max(1, pb.piece.qty)).toFixed(2)),
    };
  });

  const appliesDetraccion037 = saleValueWithIgvPen > 700;
  const detraccionAmountPen = appliesDetraccion037 ? saleValueWithIgvPen * 0.12 : 0;

  return {
    powder,
    bakesCount,
    totalPiecesCount,
    totalAreaM2: Number(totalAreaM2.toFixed(2)),
    totalPowderKg: Number(totalPowderKg.toFixed(2)),
    totalHH: Number(totalHH.toFixed(2)),
    glpPerBakePen: Number(glpPerBakePen.toFixed(2)),
    ovenPerBakePen: Number(ovenPerBakePen.toFixed(2)),
    powderCostPen: Number(powderCostPen.toFixed(2)),
    hangPaintPackCostPen: Number(hangPaintPackCostPen.toFixed(2)),
    tankHoursCostPen: Number(tankHoursCostPen.toFixed(2)),
    tankChemCostPen: Number(tankChemCostPen.toFixed(2)),
    glpTotalPen: Number(glpTotalPen.toFixed(2)),
    ovenTotalPen: Number(ovenTotalPen.toFixed(2)),
    decapadoLaborCostPen: Number(decapadoLaborCostPen.toFixed(2)),
    decapadoConsumablesPen: Number(totalDecapadoConsumablesPen.toFixed(2)),
    decapadoGrinderPen: Number(totalDecapadoGrinderPen.toFixed(2)),
    decapadoAbsorbedCostPen: Number(decapadoAbsorbedCostPen.toFixed(2)),
    absorbedCostTotalPen: Number(absorbedCostTotalPen.toFixed(2)),
    variableCashFloorPen: Number(variableCashFloorPen.toFixed(2)),
    salePaintPen: Number(salePaintPen.toFixed(2)),
    saleDecapadoPen: Number(saleDecapadoPen.toFixed(2)),
    saleValueNoIgvPen: Number(saleValueNoIgvPen.toFixed(2)),
    saleValueWithIgvPen: Number(saleValueWithIgvPen.toFixed(2)),
    utilityPen: Number(utilityPen.toFixed(2)),
    markupPct: Number(markupPct.toFixed(1)),
    salePerBakePen: Number((saleValueNoIgvPen / bakesCount).toFixed(2)),
    appliesDetraccion037,
    detraccionAmountPen: Number(detraccionAmountPen.toFixed(2)),
    pieceResults,
  };
}

/**
 * Generates the commercial quotation specification text
 */
export function generatePaintQuoteCommercialText(
  quote: PaintQuotation,
  summary: ReturnType<typeof calculatePaintQuoteSummary>
): string {
  const lines: string[] = [];
  let lineIndex = 1;

  for (const pr of summary.pieceResults) {
    const qty = Math.max(1, pr.piece.qty);
    const unitPaint = pr.piecePaintSalePen / qty;
    lines.push(
      `${lineIndex}. PINTURA ELECTROSTÁTICA EN POLVO AL HORNO: ${pr.piece.name.toUpperCase()}\n` +
        `   Color ${summary.powder?.displayName || 'RAL Estándar'}. Limpieza manual, aplicación de polvo, curado al horno y embalaje.\n` +
        `   Cant. ${qty} × S/ ${unitPaint.toFixed(5)} = S/ ${pr.piecePaintSalePen.toFixed(2)}`
    );
    lineIndex++;

    if (pr.pieceDecapadoSalePen > 0.01) {
      const unitDecap = pr.pieceDecapadoSalePen / qty;
      lines.push(
        `${lineIndex}. PREPARACIÓN DE SUPERFICIE POR OXIDACIÓN: ${pr.piece.name.toUpperCase()}\n` +
          `   ${pr.method.description}. Grado ${pr.method.codeLabel} según cartilla de recepción.\n` +
          `   Cant. ${qty} × S/ ${unitDecap.toFixed(5)} = S/ ${pr.pieceDecapadoSalePen.toFixed(2)}`
      );
      lineIndex++;
    }
  }

  return lines.join('\n\n');
}

/**
 * Calculates Operator Monthly Payroll Cost & Plant Real Tariff per Productive HH
 */
export function calculatePayrollSummary(
  operators: PlantOperator[],
  occupancyPct: number = 85
) {
  const occupancyRatio = Math.min(1, Math.max(0.3, occupancyPct / 100));
  let totalMonthlyPayrollCostPen = 0;
  let totalProductiveHoursMonth = 0;

  const operatorRows = operators.map((op) => {
    const familyAllowancePen = op.hasFamilyAllowance ? 102.5 : 0;
    const grossRemunerationPen = op.baseMonthlySalaryPen + familyAllowancePen;

    const essaludPen = grossRemunerationPen * 0.09;
    const sctrPen = grossRemunerationPen * (op.sctrRiskPct / 100);
    const gratificacionPen = grossRemunerationPen * (2 / 12) * 1.09;
    const ctsPen = (grossRemunerationPen + gratificacionPen / 2) * (1 / 12);
    const vacacionesPen = grossRemunerationPen * (1 / 12);

    const totalMonthlyEmployerCostPen =
      grossRemunerationPen +
      essaludPen +
      sctrPen +
      gratificacionPen +
      ctsPen +
      vacacionesPen;

    const productiveHoursMonth = op.monthlyBaseHours * occupancyRatio;
    const effectiveHourlyCostPen =
      productiveHoursMonth > 0
        ? totalMonthlyEmployerCostPen / productiveHoursMonth
        : 0;

    const weeklyTotalHours =
      op.loggedRegularHoursWeek +
      op.loggedOvertime25HoursWeek +
      op.loggedOvertime35HoursWeek;

    totalMonthlyPayrollCostPen += totalMonthlyEmployerCostPen;
    totalProductiveHoursMonth += productiveHoursMonth;

    return {
      operator: op,
      familyAllowancePen: Number(familyAllowancePen.toFixed(2)),
      grossRemunerationPen: Number(grossRemunerationPen.toFixed(2)),
      essaludPen: Number(essaludPen.toFixed(2)),
      sctrPen: Number(sctrPen.toFixed(2)),
      ctsPen: Number(ctsPen.toFixed(2)),
      gratificacionPen: Number(gratificacionPen.toFixed(2)),
      vacacionesPen: Number(vacacionesPen.toFixed(2)),
      totalMonthlyEmployerCostPen: Number(totalMonthlyEmployerCostPen.toFixed(2)),
      productiveHoursMonth: Number(productiveHoursMonth.toFixed(1)),
      effectiveHourlyCostPen: Number(effectiveHourlyCostPen.toFixed(2)),
      weeklyTotalHours: Number(weeklyTotalHours.toFixed(1)),
    };
  });

  const calculatedPlantTariffHHPen =
    totalProductiveHoursMonth > 0
      ? Number((totalMonthlyPayrollCostPen / totalProductiveHoursMonth).toFixed(2))
      : 28.06;

  return {
    operatorRows,
    totalMonthlyPayrollCostPen: Number(totalMonthlyPayrollCostPen.toFixed(2)),
    totalProductiveHoursMonth: Number(totalProductiveHoursMonth.toFixed(1)),
    calculatedPlantTariffHHPen,
  };
}

/**
 * Calculates Production Order profitability and HH deviation
 */
export function calculateProductionProfitability(prod: ProductionOrder) {
  const hhDeviationPct =
    prod.quotedHH > 0
      ? ((prod.actualHH - prod.quotedHH) / prod.quotedHH) * 100
      : 0;

  const quotedLaborCostPen = prod.quotedHH * prod.tariffHHPen;
  const actualLaborCostPen = prod.actualHH * prod.tariffHHPen;

  const quotedTotalCostPen =
    prod.quotedMaterialCostPen + quotedLaborCostPen + prod.wearAndMachineCostPen;
  const actualTotalCostPen =
    prod.actualMaterialCostPen + actualLaborCostPen + prod.wearAndMachineCostPen;

  const realUtilityPen = prod.quotedSalePen - actualTotalCostPen;
  const realMarginPct =
    prod.quotedSalePen > 0 ? (realUtilityPen / prod.quotedSalePen) * 100 : 0;

  const stages = Object.values(prod.stageProgress);
  const avgProgressPct =
    stages.length > 0
      ? Math.round(stages.reduce((a, b) => a + b, 0) / stages.length)
      : 0;

  return {
    hhDeviationPct: Number(hhDeviationPct.toFixed(1)),
    quotedLaborCostPen: Number(quotedLaborCostPen.toFixed(2)),
    actualLaborCostPen: Number(actualLaborCostPen.toFixed(2)),
    quotedTotalCostPen: Number(quotedTotalCostPen.toFixed(2)),
    actualTotalCostPen: Number(actualTotalCostPen.toFixed(2)),
    realUtilityPen: Number(realUtilityPen.toFixed(2)),
    realMarginPct: Number(realMarginPct.toFixed(1)),
    avgProgressPct,
  };
}
