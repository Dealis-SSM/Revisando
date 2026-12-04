export interface ExcelOperatorEntry {
  id: string;
  name: string;
  role: string;
  hourlyRate: number; // Col B: Costo por hora (S/)
  includeDailyOvertime: boolean; // true = Guía (8.5*B + 1.25*B), false = 8.5*B
  dailyOvertimeHours?: 0 | 1 | 3; // 0 = 8.5h, 1 = D+HE (9.5h), 3 = D+THE (8.5h + 2*125% + 1*135% = 11.5h)
}

export interface ExcelMachineCostEntry {
  id: string;
  name: string;
  category: 'maquina' | 'taller';
  totalCostPen: number; // Costo total del taller o tarifa total asignada al lote
  hourlyRatePen: number; // Referencia S/ / hora de máquina
  sourceLabel: string;
}

export interface ExcelMaterialCatalogItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPricePen: number;
  supplier: string;
}

export interface ExcelProductMaterialLine {
  id: string;
  materialId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPricePen: number;
}

export interface ExcelProcessColumn {
  id: string;
  name: string; // e.g., 'Corte', 'Armado', 'Soldado', 'Acabado'
  assignedOperatorIds: string[]; // One or more Zone 1 operators
}

export interface ExcelConsumableColumn {
  id: string;
  name: string; // e.g., 'Consumibles'
  unitCostPen: number; // e.g., 200.6
}

export interface ExcelProductRowInput {
  id: string;
  name: string;
  qty: number; // Col B
  // Process days per processId -> operatorId -> days
  processDays: Record<string, Record<string, number>>;
  // Machine hours for each selected machineId (used for proportional split)
  machineHours: Record<string, number>;
  // Shared hours for workshop-wide costs (Luz, Desgastes, Indirectos) when not overridden per machine
  sharedWorkshopHours: number;
  // Consumable units per consumableId
  consumableUnits: Record<string, number>;
  // Selected materials from catalog
  materials: ExcelProductMaterialLine[];
  // Optional direct manual material cost override (if > 0 and materials array empty, or added)
  manualMaterialCostPen: number;
  // Additional cost per piece in column S (e.g. 50 or 80)
  extraPerPieceS: number;
}

export interface ExcelCostSheetConfig {
  clientOrOrderTitle: string; // Zona 0: "Estructura de costo - [Cliente] [fecha]"
  dateStr: string;
  operators: ExcelOperatorEntry[];
  machines: ExcelMachineCostEntry[];
  processes: ExcelProcessColumn[];
  consumables: ExcelConsumableColumn[];
  products: ExcelProductRowInput[];
  rFixedAdjustmentPerPiece: number; // e.g. 6 (4*1.5) in Guide
  marginMode: 'markup_excel' | 'margin_on_sell'; // markup_excel = T * (1 + pct/100), margin_on_sell = T / (1 - pct/100)
  marginPercent: number; // e.g. 35 => 135% in markup_excel, or 35% margin on sell
  minFreeColumnsInCostBlock: number; // Keep at least C..O (13 cols) or expand cleanly
}

export interface EvaluatedOperatorRow {
  operator: ExcelOperatorEntry;
  excelRow: number; // Starts at 5
  hourlyRateB: number;
  overtimeHourRateC: number;
  dailyCostD: number;
  formulaC: string;
  formulaD: string;
}

export interface CostBlockColumnDef {
  colIndex: number; // 2 = 'C', 3 = 'D', ...
  colLetter: string;
  kind: 'process' | 'machine' | 'consumable' | 'material' | 'free';
  id: string;
  label: string;
  subLabel?: string;
}

export interface EvaluatedCellValue {
  coord: string;
  colLetter: string;
  row: number;
  value: string | number;
  formula: string;
  isFormula: boolean;
  isInput: boolean;
  kind: 'title' | 'header' | 'operator' | 'product' | 'cost' | 'free' | 'final';
  note?: string;
}

export interface EvaluatedProductRow {
  product: ExcelProductRowInput;
  excelRow: number;
  costCells: Record<string, { value: number; formula: string; kind: CostBlockColumnDef['kind'] }>;
  sumCostCtoO: number;
  unitCostP: number;
  auxQ: number;
  adjustedCostR: number;
  extraS: number;
  totalUnitCostT: number;
  unitSalePriceU: number;
  lotCostTotal: number;
  lotSaleTotal: number;
  formulaP: string;
  formulaQ: string;
  formulaR: string;
  formulaT: string;
  formulaU: string;
}

export interface MachineFractionValidation {
  machineId: string;
  machineName: string;
  totalHours: number;
  fractionSum: number;
  isValid: boolean;
}

export interface EvaluatedExcelSheet {
  titleA1: string;
  zone1HeaderRow: number; // 4
  operatorRows: EvaluatedOperatorRow[];
  zone2HeaderRow: number; // lastOperatorRow + 3 (leaving 2 blank rows after last operator)
  costBlockColumns: CostBlockColumnDef[];
  lastCostColLetter: string; // Usually 'O', or further if > 13 cost columns
  separatorColLetter: string; // Blank separator column between cost block and P..U
  finalColumns: {
    P: { letter: string; label: string };
    Q: { letter: string; label: string };
    R: { letter: string; label: string };
    S: { letter: string; label: string };
    T: { letter: string; label: string };
    U: { letter: string; label: string };
  };
  productRows: EvaluatedProductRow[];
  machineValidations: MachineFractionValidation[];
  allFormulasValid: boolean;
  totalLotCostPen: number;
  totalLotSaleNoIgvPen: number;
  totalLotSaleWithIgvPen: number;
  totalPieces: number;
  effectiveMarginOnSellPct: number;
  effectiveMarkupPct: number;
  cellsByCoord: Record<string, EvaluatedCellValue>;
}

/**
 * Converts 0-based column index (0 -> A, 25 -> Z, 26 -> AA) to Excel column letters.
 */
export function indexToExcelCol(index: number): string {
  let n = index;
  let col = '';
  while (n >= 0) {
    col = String.fromCharCode((n % 26) + 65) + col;
    n = Math.floor(n / 26) - 1;
  }
  return col;
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function round4(val: number): number {
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

export function computeProductMaterialsCost(product: ExcelProductRowInput): number {
  const catalogSum = product.materials.reduce(
    (acc, m) => acc + Math.max(0, m.quantity) * Math.max(0, m.unitPricePen),
    0
  );
  return round2(catalogSum + Math.max(0, product.manualMaterialCostPen || 0));
}

export function evaluateExcelCostSheet(config: ExcelCostSheetConfig): EvaluatedExcelSheet {
  const cellsByCoord: Record<string, EvaluatedCellValue> = {};

  // ZONA 0: TÍTULO EN A1
  const titleA1 = `Estructura de costo - ${config.clientOrOrderTitle || 'Nueva Producción'} ${config.dateStr}`;
  cellsByCoord['A1'] = {
    coord: 'A1',
    colLetter: 'A',
    row: 1,
    value: titleA1,
    formula: titleA1,
    isFormula: false,
    isInput: true,
    kind: 'title',
  };

  // ZONA 1: OPERARIOS (Fila 3 título zona, Fila 4 encabezado, Fila 5+ operarios)
  const zone1TitleRow = 3;
  const zone1HeaderRow = 4;
  cellsByCoord['A3'] = {
    coord: 'A3',
    colLetter: 'A',
    row: zone1TitleRow,
    value: 'ZONA 1: OPERARIOS Y TARIFAS DIARIAS',
    formula: 'ZONA 1: OPERARIOS Y TARIFAS DIARIAS',
    isFormula: false,
    isInput: false,
    kind: 'header',
  };

  const zone1Headers: Record<string, string> = {
    A: 'Operario',
    B: 'Costo / Hora (S/)',
    C: 'Hora Extra (125%)',
    D: 'Costo Día (8.5h + HE)',
  };
  Object.entries(zone1Headers).forEach(([col, label]) => {
    const coord = `${col}${zone1HeaderRow}`;
    cellsByCoord[coord] = {
      coord,
      colLetter: col,
      row: zone1HeaderRow,
      value: label,
      formula: label,
      isFormula: false,
      isInput: false,
      kind: 'header',
    };
  });

  const operatorRows: EvaluatedOperatorRow[] = config.operators.map((op, idx) => {
    const excelRow = 5 + idx;
    const hourlyRateB = Math.max(0, op.hourlyRate);
    const overtimeHourRateC = round4(hourlyRateB * 1.25);
    const thirdOvertimeRate = round4(hourlyRateB * 1.35);
    const otMode =
      op.dailyOvertimeHours !== undefined
        ? op.dailyOvertimeHours
        : op.includeDailyOvertime
        ? 1
        : 0;
    const dailyCostD =
      otMode === 3
        ? round4(8.5 * hourlyRateB + 2 * overtimeHourRateC + thirdOvertimeRate)
        : otMode === 1
        ? round4(8.5 * hourlyRateB + overtimeHourRateC)
        : round4(8.5 * hourlyRateB);

    const formulaC = `=B${excelRow}*125%`;
    const formulaD =
      otMode === 3
        ? `=8.5*B${excelRow}+2*C${excelRow}+B${excelRow}*135%`
        : otMode === 1
        ? `=8.5*B${excelRow}+C${excelRow}`
        : `=8.5*B${excelRow}`;

    cellsByCoord[`A${excelRow}`] = {
      coord: `A${excelRow}`,
      colLetter: 'A',
      row: excelRow,
      value: op.name,
      formula: op.name,
      isFormula: false,
      isInput: true,
      kind: 'operator',
    };
    cellsByCoord[`B${excelRow}`] = {
      coord: `B${excelRow}`,
      colLetter: 'B',
      row: excelRow,
      value: round2(hourlyRateB),
      formula: String(round2(hourlyRateB)),
      isFormula: false,
      isInput: true,
      kind: 'operator',
    };
    cellsByCoord[`C${excelRow}`] = {
      coord: `C${excelRow}`,
      colLetter: 'C',
      row: excelRow,
      value: round2(overtimeHourRateC),
      formula: formulaC,
      isFormula: true,
      isInput: false,
      kind: 'operator',
    };
    cellsByCoord[`D${excelRow}`] = {
      coord: `D${excelRow}`,
      colLetter: 'D',
      row: excelRow,
      value: round2(dailyCostD),
      formula: formulaD,
      isFormula: true,
      isInput: false,
      kind: 'operator',
    };

    return {
      operator: op,
      excelRow,
      hourlyRateB,
      overtimeHourRateC,
      dailyCostD,
      formulaC,
      formulaD,
    };
  });

  const operatorRowById = new Map<string, EvaluatedOperatorRow>();
  operatorRows.forEach((r) => operatorRowById.set(r.operator.id, r));

  // Leave 2 empty rows after last operator row before Zona 2
  // Example: 4 operators => rows 5,6,7,8. Empty rows 9, 10. Zona 2 header = row 11!
  const lastOperatorRow = operatorRows.length > 0 ? 5 + operatorRows.length - 1 : 5;
  const zone2HeaderRow = lastOperatorRow + 3;

  // Build Cost Block Columns starting at index 2 ('C')
  const usedCostCols: Omit<CostBlockColumnDef, 'colIndex' | 'colLetter'>[] = [];

  // Type 1: Processes (Labor) in production flow order
  config.processes.forEach((proc) => {
    const opNames = proc.assignedOperatorIds
      .map((id) => operatorRowById.get(id)?.operator.name.split(' ')[0] || '')
      .filter(Boolean)
      .join(' + ');
    usedCostCols.push({
      kind: 'process',
      id: proc.id,
      label: proc.name,
      subLabel: opNames ? `MO · ${opNames}` : 'Sin operario',
    });
  });

  // Type 2: Machines and Shared Workshop Costs
  config.machines.forEach((mach) => {
    usedCostCols.push({
      kind: 'machine',
      id: mach.id,
      label: mach.name,
      subLabel: `S/ ${mach.totalCostPen.toLocaleString('es-PE', { maximumFractionDigits: 2 })} · Prorrateo h`,
    });
  });

  // Type 3: Consumables
  config.consumables.forEach((cons) => {
    usedCostCols.push({
      kind: 'consumable',
      id: cons.id,
      label: cons.name,
      subLabel: `Und × S/ ${cons.unitCostPen.toFixed(2)}`,
    });
  });

  // Type 4: Material
  usedCostCols.push({
    kind: 'material',
    id: 'material',
    label: 'Material',
    subLabel: 'Lista Materiales',
  });

  // Ensure at least C..O (13 columns) so M, N, O remain free for new concepts without breaking SUM(C:O)
  const minBlockCols = Math.max(13, config.minFreeColumnsInCostBlock || 13);
  const totalCostBlockCount = Math.max(minBlockCols, usedCostCols.length);

  const costBlockColumns: CostBlockColumnDef[] = [];
  for (let i = 0; i < totalCostBlockCount; i++) {
    const colIndex = 2 + i; // 'C' is index 2
    const colLetter = indexToExcelCol(colIndex);
    if (i < usedCostCols.length) {
      costBlockColumns.push({
        ...usedCostCols[i],
        colIndex,
        colLetter,
      });
    } else {
      costBlockColumns.push({
        colIndex,
        colLetter,
        kind: 'free',
        id: `free-${colLetter}`,
        label: `[Libre ${colLetter}]`,
        subLabel: 'Disponible',
      });
    }
  }

  const lastCostColIndex = 2 + totalCostBlockCount - 1;
  const lastCostColLetter = indexToExcelCol(lastCostColIndex);

  // One blank separator column (Wait: in the guide, C..O is cost block, and P is Costo unitario!
  // Note: If C..O has 13 cols (indices 2..14), index 15 is 'P' directly, or if >13 cols, shifts cleanly.)
  // Let's keep P at index 15 when totalCostBlockCount === 13 (matching exact Guide columns C..O and P..U!).
  // If user adds >13 cost columns, P..U shifts right after lastCostColIndex + 1.
  const finalStartIndex = lastCostColIndex + 1;
  const separatorColLetter = lastCostColLetter;

  const finalColumns = {
    P: { letter: indexToExcelCol(finalStartIndex), label: 'Costo Unit. (P)' },
    Q: { letter: indexToExcelCol(finalStartIndex + 1), label: 'Aux. MO/Pza (Q)' },
    R: { letter: indexToExcelCol(finalStartIndex + 2), label: 'Costo + Ajuste (R)' },
    S: { letter: indexToExcelCol(finalStartIndex + 3), label: 'Adic. x Pza (S)' },
    T: { letter: indexToExcelCol(finalStartIndex + 4), label: 'Costo Total Unit. (T)' },
    U: {
      letter: indexToExcelCol(finalStartIndex + 5),
      label:
        config.marginMode === 'margin_on_sell'
          ? `Prec. Venta (${config.marginPercent}% s/V)`
          : `Prec. ${(100 + config.marginPercent) / 100} (${100 + config.marginPercent}%)`,
    },
  };

  // Register Zone 2 Headers
  cellsByCoord[`A${zone2HeaderRow}`] = {
    coord: `A${zone2HeaderRow}`,
    colLetter: 'A',
    row: zone2HeaderRow,
    value: 'Producto',
    formula: 'Producto',
    isFormula: false,
    isInput: false,
    kind: 'header',
  };
  cellsByCoord[`B${zone2HeaderRow}`] = {
    coord: `B${zone2HeaderRow}`,
    colLetter: 'B',
    row: zone2HeaderRow,
    value: 'Cant.',
    formula: 'Cant.',
    isFormula: false,
    isInput: false,
    kind: 'header',
  };

  costBlockColumns.forEach((colDef) => {
    const coord = `${colDef.colLetter}${zone2HeaderRow}`;
    cellsByCoord[coord] = {
      coord,
      colLetter: colDef.colLetter,
      row: zone2HeaderRow,
      value: colDef.label,
      formula: colDef.label,
      isFormula: false,
      isInput: false,
      kind: colDef.kind === 'free' ? 'free' : 'header',
    };
  });

  Object.values(finalColumns).forEach((fc) => {
    const coord = `${fc.letter}${zone2HeaderRow}`;
    cellsByCoord[coord] = {
      coord,
      colLetter: fc.letter,
      row: zone2HeaderRow,
      value: fc.label,
      formula: fc.label,
      isFormula: false,
      isInput: false,
      kind: 'header',
    };
  });

  // Compute total hours per machine across all products (for proportional distribution)
  const totalMachineHoursById = new Map<string, number>();
  config.machines.forEach((m) => {
    const sumH = config.products.reduce((acc, p) => {
      const h = p.machineHours[m.id] !== undefined ? p.machineHours[m.id] : p.sharedWorkshopHours;
      return acc + Math.max(0, h || 0);
    }, 0);
    totalMachineHoursById.set(m.id, sumH);
  });

  // Evaluate each product row (starting at zone2HeaderRow + 1)
  const productRows: EvaluatedProductRow[] = config.products.map((prod, idx) => {
    const excelRow = zone2HeaderRow + 1 + idx;
    const qty = Math.max(1, prod.qty || 1);

    cellsByCoord[`A${excelRow}`] = {
      coord: `A${excelRow}`,
      colLetter: 'A',
      row: excelRow,
      value: prod.name,
      formula: prod.name,
      isFormula: false,
      isInput: true,
      kind: 'product',
    };
    cellsByCoord[`B${excelRow}`] = {
      coord: `B${excelRow}`,
      colLetter: 'B',
      row: excelRow,
      value: qty,
      formula: String(qty),
      isFormula: false,
      isInput: true,
      kind: 'product',
    };

    const costCells: EvaluatedProductRow['costCells'] = {};
    let sumCostCtoO = 0;

    costBlockColumns.forEach((colDef) => {
      const coord = `${colDef.colLetter}${excelRow}`;
      if (colDef.kind === 'free') {
        costCells[colDef.colLetter] = { value: 0, formula: '', kind: 'free' };
        cellsByCoord[coord] = {
          coord,
          colLetter: colDef.colLetter,
          row: excelRow,
          value: '',
          formula: '',
          isFormula: false,
          isInput: false,
          kind: 'free',
        };
        return;
      }

      if (colDef.kind === 'process') {
        const proc = config.processes.find((pr) => pr.id === colDef.id);
        const daysMap = prod.processDays[colDef.id] || {};
        const terms: string[] = [];
        let val = 0;

        (proc?.assignedOperatorIds || []).forEach((opId) => {
          const opEval = operatorRowById.get(opId);
          if (!opEval) return;
          const days = Math.max(0, daysMap[opId] ?? 0);
          if (days > 0) {
            terms.push(`${days}*D${opEval.excelRow}`);
            val += days * opEval.dailyCostD;
          } else if (proc && proc.assignedOperatorIds.length === 1) {
            terms.push(`0*D${opEval.excelRow}`);
          }
        });

        const formula = terms.length > 0 ? `=${terms.join('+')}` : '=0';
        const roundedVal = round2(val);
        sumCostCtoO += val;

        costCells[colDef.colLetter] = { value: roundedVal, formula, kind: 'process' };
        cellsByCoord[coord] = {
          coord,
          colLetter: colDef.colLetter,
          row: excelRow,
          value: roundedVal,
          formula,
          isFormula: true,
          isInput: false,
          kind: 'cost',
          note: `Toma D de Zona 1 por fórmula (${formula})`,
        };
        return;
      }

      if (colDef.kind === 'machine') {
        const mach = config.machines.find((m) => m.id === colDef.id);
        const totalCost = mach ? Math.max(0, mach.totalCostPen) : 0;
        const prodH = Math.max(
          0,
          prod.machineHours[colDef.id] !== undefined
            ? prod.machineHours[colDef.id]
            : prod.sharedWorkshopHours || 0
        );
        const totalH = totalMachineHoursById.get(colDef.id) || 0;
        const val = totalH > 0 ? totalCost * (prodH / totalH) : 0;
        const formula =
          totalH > 0 ? `=${round2(totalCost)}*(${prodH}/${round2(totalH)})` : `=0`;
        const roundedVal = round2(val);
        sumCostCtoO += val;

        costCells[colDef.colLetter] = { value: roundedVal, formula, kind: 'machine' };
        cellsByCoord[coord] = {
          coord,
          colLetter: colDef.colLetter,
          row: excelRow,
          value: roundedVal,
          formula,
          isFormula: true,
          isInput: false,
          kind: 'cost',
          note: `Prorrateo ${prodH}h / ${round2(totalH)}h (${totalH > 0 ? ((prodH / totalH) * 100).toFixed(1) : '0'}%)`,
        };
        return;
      }

      if (colDef.kind === 'consumable') {
        const cons = config.consumables.find((c) => c.id === colDef.id);
        const unitCost = cons ? Math.max(0, cons.unitCostPen) : 0;
        const units = Math.max(0, prod.consumableUnits[colDef.id] ?? 0);
        const val = units * unitCost;
        const formula = `=${units}*${unitCost}`;
        const roundedVal = round2(val);
        sumCostCtoO += val;

        costCells[colDef.colLetter] = { value: roundedVal, formula, kind: 'consumable' };
        cellsByCoord[coord] = {
          coord,
          colLetter: colDef.colLetter,
          row: excelRow,
          value: roundedVal,
          formula,
          isFormula: true,
          isInput: false,
          kind: 'cost',
        };
        return;
      }

      // Type 4: Material
      const matVal = computeProductMaterialsCost(prod);
      sumCostCtoO += matVal;
      const matFormula =
        prod.materials.length > 0
          ? `=${prod.materials.map((m) => `${m.quantity}*${m.unitPricePen}`).join('+')}`
          : String(matVal);

      costCells[colDef.colLetter] = { value: matVal, formula: matFormula, kind: 'material' };
      cellsByCoord[coord] = {
        coord,
        colLetter: colDef.colLetter,
        row: excelRow,
        value: matVal,
        formula: matFormula,
        isFormula: prod.materials.length > 0,
        isInput: prod.materials.length === 0,
        kind: 'cost',
        note:
          prod.materials.length > 0
            ? `${prod.materials.length} material(es) del catálogo`
            : 'Monto directo de lista de materiales',
      };
    });

    // Final Calculations P..U
    const unitCostP = round2(sumCostCtoO / qty);
    const auxQ = round2(1.5 * 4 * qty);
    const rAdj = Math.max(0, config.rFixedAdjustmentPerPiece || 0);
    const adjustedCostR = round2(unitCostP + rAdj);
    const extraS = round2(Math.max(0, prod.extraPerPieceS || 0));
    const totalUnitCostT = round2(adjustedCostR + extraS);

    const marginFrac = Math.min(0.85, Math.max(0.01, (config.marginPercent || 0) / 100));
    const unitSalePriceU =
      config.marginMode === 'margin_on_sell'
        ? round2(totalUnitCostT / (1 - marginFrac))
        : round2(totalUnitCostT * (1 + (config.marginPercent || 0) / 100));

    const pLet = finalColumns.P.letter;
    const qLet = finalColumns.Q.letter;
    const rLet = finalColumns.R.letter;
    const sLet = finalColumns.S.letter;
    const tLet = finalColumns.T.letter;
    const uLet = finalColumns.U.letter;

    const formulaP = `=SUMA(C${excelRow}:${lastCostColLetter}${excelRow})/B${excelRow}`;
    const formulaQ = `=1.5*4*B${excelRow}`;
    const formulaR = `=${pLet}${excelRow}+${rAdj}`;
    const formulaT = `=${rLet}${excelRow}+${sLet}${excelRow}`;
    const formulaU =
      config.marginMode === 'margin_on_sell'
        ? `=${tLet}${excelRow}/(1-${config.marginPercent}%)`
        : `=${tLet}${excelRow}*${100 + config.marginPercent}%`;

    cellsByCoord[`${pLet}${excelRow}`] = {
      coord: `${pLet}${excelRow}`,
      colLetter: pLet,
      row: excelRow,
      value: unitCostP,
      formula: formulaP,
      isFormula: true,
      isInput: false,
      kind: 'final',
    };
    cellsByCoord[`${qLet}${excelRow}`] = {
      coord: `${qLet}${excelRow}`,
      colLetter: qLet,
      row: excelRow,
      value: auxQ,
      formula: formulaQ,
      isFormula: true,
      isInput: false,
      kind: 'final',
      note: 'Columna auxiliar de MO por pieza (no usada por otras celdas)',
    };
    cellsByCoord[`${rLet}${excelRow}`] = {
      coord: `${rLet}${excelRow}`,
      colLetter: rLet,
      row: excelRow,
      value: adjustedCostR,
      formula: formulaR,
      isFormula: true,
      isInput: false,
      kind: 'final',
    };
    cellsByCoord[`${sLet}${excelRow}`] = {
      coord: `${sLet}${excelRow}`,
      colLetter: sLet,
      row: excelRow,
      value: extraS,
      formula: String(extraS),
      isFormula: false,
      isInput: true,
      kind: 'final',
    };
    cellsByCoord[`${tLet}${excelRow}`] = {
      coord: `${tLet}${excelRow}`,
      colLetter: tLet,
      row: excelRow,
      value: totalUnitCostT,
      formula: formulaT,
      isFormula: true,
      isInput: false,
      kind: 'final',
    };
    cellsByCoord[`${uLet}${excelRow}`] = {
      coord: `${uLet}${excelRow}`,
      colLetter: uLet,
      row: excelRow,
      value: unitSalePriceU,
      formula: formulaU,
      isFormula: true,
      isInput: false,
      kind: 'final',
    };

    const lotCostTotal = round2(totalUnitCostT * qty);
    const lotSaleTotal = round2(unitSalePriceU * qty);

    return {
      product: prod,
      excelRow,
      costCells,
      sumCostCtoO: round2(sumCostCtoO),
      unitCostP,
      auxQ,
      adjustedCostR,
      extraS,
      totalUnitCostT,
      unitSalePriceU,
      lotCostTotal,
      lotSaleTotal,
      formulaP,
      formulaQ,
      formulaR,
      formulaT,
      formulaU,
    };
  });

  // Rule #6 verification: machine fractions must sum to 1 across all products
  const machineValidations: MachineFractionValidation[] = config.machines.map((m) => {
    const totalH = totalMachineHoursById.get(m.id) || 0;
    const fractionSum =
      totalH > 0
        ? round4(
            config.products.reduce((acc, p) => {
              const h =
                p.machineHours[m.id] !== undefined ? p.machineHours[m.id] : p.sharedWorkshopHours || 0;
              return acc + Math.max(0, h) / totalH;
            }, 0)
          )
        : 0;
    const isValid = config.products.length === 0 || (totalH > 0 && Math.abs(fractionSum - 1) < 0.001);
    return {
      machineId: m.id,
      machineName: m.name,
      totalHours: round2(totalH),
      fractionSum,
      isValid,
    };
  });

  const totalLotCostPen = round2(productRows.reduce((a, r) => a + r.lotCostTotal, 0));
  const totalLotSaleNoIgvPen = round2(productRows.reduce((a, r) => a + r.lotSaleTotal, 0));
  const totalLotSaleWithIgvPen = round2(totalLotSaleNoIgvPen * 1.18);
  const totalPieces = productRows.reduce((a, r) => a + r.product.qty, 0);

  const effectiveMarginOnSellPct =
    totalLotSaleNoIgvPen > 0
      ? round2(((totalLotSaleNoIgvPen - totalLotCostPen) / totalLotSaleNoIgvPen) * 100)
      : 0;
  const effectiveMarkupPct =
    totalLotCostPen > 0
      ? round2(((totalLotSaleNoIgvPen - totalLotCostPen) / totalLotCostPen) * 100)
      : 0;

  return {
    titleA1,
    zone1HeaderRow,
    operatorRows,
    zone2HeaderRow,
    costBlockColumns,
    lastCostColLetter,
    separatorColLetter,
    finalColumns,
    productRows,
    machineValidations,
    allFormulasValid:
      operatorRows.length > 0 &&
      productRows.length > 0 &&
      machineValidations.every((mv) => mv.isValid),
    totalLotCostPen,
    totalLotSaleNoIgvPen,
    totalLotSaleWithIgvPen,
    totalPieces,
    effectiveMarginOnSellPct,
    effectiveMarkupPct,
    cellsByCoord,
  };
}

/**
 * Generates CSV content representing the 3-zone Excel sheet (Zona 0, Zona 1, 2 empty rows, Zona 2)
 */
export function buildExcelSheetCsv(evaluated: EvaluatedExcelSheet): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  const lines: string[] = [];
  // Row 1: Zona 0
  lines.push(esc(evaluated.titleA1));
  // Row 2: blank
  lines.push('');
  // Row 3: Zona 1 label
  lines.push('ZONA 1: OPERARIOS');
  // Row 4: Zona 1 headers
  lines.push(['Operario', 'Costo/Hora (S/)', 'Hora Extra (125%)', 'Costo Dia (8.5h+HE)'].map(esc).join(','));
  // Rows 5+: Operators
  evaluated.operatorRows.forEach((op) => {
    lines.push(
      [
        op.operator.name,
        op.hourlyRateB.toFixed(2),
        op.overtimeHourRateC.toFixed(2),
        op.dailyCostD.toFixed(2),
      ]
        .map(esc)
        .join(',')
    );
  });
  // 2 empty rows
  lines.push('');
  lines.push('');
  // Zona 2 Header
  const z2Headers = [
    'Producto',
    'Cant.',
    ...evaluated.costBlockColumns.map((c) => c.label),
    evaluated.finalColumns.P.label,
    evaluated.finalColumns.Q.label,
    evaluated.finalColumns.R.label,
    evaluated.finalColumns.S.label,
    evaluated.finalColumns.T.label,
    evaluated.finalColumns.U.label,
  ];
  lines.push(z2Headers.map(esc).join(','));

  // Zona 2 Product Rows
  evaluated.productRows.forEach((pr) => {
    const rowVals: (string | number)[] = [
      pr.product.name,
      pr.product.qty,
      ...evaluated.costBlockColumns.map((c) =>
        c.kind === 'free' ? '' : (pr.costCells[c.colLetter]?.value ?? 0).toFixed(2)
      ),
      pr.unitCostP.toFixed(2),
      pr.auxQ.toFixed(2),
      pr.adjustedCostR.toFixed(2),
      pr.extraS.toFixed(2),
      pr.totalUnitCostT.toFixed(2),
      pr.unitSalePriceU.toFixed(2),
    ];
    lines.push(rowVals.map(esc).join(','));
  });

  return lines.join('\n');
}

/**
 * Case Study Preset: ShopSmart (5 products, 111 units, 4 operators) from DataFromClaudeJoshERP
 */
export function createShopSmartCasePreset(): ExcelCostSheetConfig {
  const opTorres = 'op-ss-torres';
  const opPena = 'op-ss-pena';
  const opRodrigo = 'op-ss-rodrigo';
  const opLitano = 'op-ss-litano';

  const procCorte = 'proc-ss-corte';
  const procArmado = 'proc-ss-armado';
  const procSoldado = 'proc-ss-soldado';
  const procAcabado = 'proc-ss-acabado';

  const machLaser = 'mach-ss-laser';
  const machLuz = 'mach-ss-luz';
  const machDesgastes = 'mach-ss-desgastes';
  const machIndirectos = 'mach-ss-indirectos';

  const consId = 'cons-ss-general';

  return {
    clientOrOrderTitle: 'ShopSmart (Caso Real de Estudio · 111 Muebles)',
    dateStr: '2026-10-19',
    operators: [
      { id: opTorres, name: 'Torres (Corte)', role: 'Corte', hourlyRate: 14.28, includeDailyOvertime: true },
      { id: opPena, name: 'Peña (Armado)', role: 'Armado', hourlyRate: 15.45, includeDailyOvertime: true },
      { id: opRodrigo, name: 'Rodrigo (Soldado)', role: 'Soldado', hourlyRate: 12.8, includeDailyOvertime: true },
      { id: opLitano, name: 'Litano (Acabado)', role: 'Acabado', hourlyRate: 15.79, includeDailyOvertime: true },
    ],
    machines: [
      {
        id: machLaser,
        name: 'Laser',
        category: 'maquina',
        totalCostPen: 241.58,
        hourlyRatePen: 14.21,
        sourceLabel: 'Hoja ShopSmart Col G (17h)',
      },
      {
        id: machLuz,
        name: 'Luz',
        category: 'taller',
        totalCostPen: 3923.08,
        hourlyRatePen: 230.77,
        sourceLabel: '6000 * 17/26',
      },
      {
        id: machDesgastes,
        name: 'Desgastes',
        category: 'taller',
        totalCostPen: 710.16,
        hourlyRatePen: 41.77,
        sourceLabel: 'Fondo 17 días',
      },
      {
        id: machIndirectos,
        name: 'Indirectos',
        category: 'taller',
        totalCostPen: 2698.78,
        hourlyRatePen: 158.75,
        sourceLabel: '56.03 * 8.5 * 17 * 4/12',
      },
    ],
    processes: [
      { id: procCorte, name: 'Corte', assignedOperatorIds: [opTorres] },
      { id: procArmado, name: 'Armado', assignedOperatorIds: [opPena] },
      { id: procSoldado, name: 'Soldado', assignedOperatorIds: [opRodrigo] },
      { id: procAcabado, name: 'Acabado', assignedOperatorIds: [opLitano] },
    ],
    consumables: [{ id: consId, name: 'Consumibles', unitCostPen: 200.6 }],
    products: [
      {
        id: 'prod-ss-1',
        name: 'Mesa primer nivel',
        qty: 54,
        processDays: {
          [procCorte]: { [opTorres]: 1 },
          [procArmado]: { [opPena]: 2.2 },
          [procSoldado]: { [opRodrigo]: 2 },
          [procAcabado]: { [opLitano]: 3.6 },
        },
        machineHours: { [machLaser]: 5, [machLuz]: 5, [machDesgastes]: 5, [machIndirectos]: 5 },
        sharedWorkshopHours: 5,
        consumableUnits: { [consId]: 3 },
        materials: [],
        manualMaterialCostPen: 4103.7,
        extraPerPieceS: 50,
      },
      {
        id: 'prod-ss-2',
        name: 'Cabecera Mesa Baja',
        qty: 15,
        processDays: {
          [procCorte]: { [opTorres]: 2 },
          [procArmado]: { [opPena]: 1.5 },
          [procSoldado]: { [opRodrigo]: 1.5 },
          [procAcabado]: { [opLitano]: 1 },
        },
        machineHours: { [machLaser]: 3.5, [machLuz]: 3.5, [machDesgastes]: 3.5, [machIndirectos]: 3.5 },
        sharedWorkshopHours: 3.5,
        consumableUnits: { [consId]: 1 },
        materials: [],
        manualMaterialCostPen: 957.65,
        extraPerPieceS: 50,
      },
      {
        id: 'prod-ss-3',
        name: 'Cabecera Mesa Alta',
        qty: 15,
        processDays: {
          [procCorte]: { [opTorres]: 1 },
          [procArmado]: { [opPena]: 1 },
          [procSoldado]: { [opRodrigo]: 0.75 },
          [procAcabado]: { [opLitano]: 1 },
        },
        machineHours: { [machLaser]: 2, [machLuz]: 2, [machDesgastes]: 2, [machIndirectos]: 2 },
        sharedWorkshopHours: 2,
        consumableUnits: { [consId]: 0.5 },
        materials: [],
        manualMaterialCostPen: 607.56,
        extraPerPieceS: 50,
      },
      {
        id: 'prod-ss-4',
        name: 'Caballete Alto',
        qty: 17,
        processDays: {
          [procCorte]: { [opTorres]: 2 },
          [procArmado]: { [opPena]: 2 },
          [procSoldado]: { [opRodrigo]: 1.5 },
          [procAcabado]: { [opLitano]: 1 },
        },
        machineHours: { [machLaser]: 3.5, [machLuz]: 3.5, [machDesgastes]: 3.5, [machIndirectos]: 3.5 },
        sharedWorkshopHours: 3.5,
        consumableUnits: { [consId]: 0.6 },
        materials: [],
        manualMaterialCostPen: 2065.69,
        extraPerPieceS: 80,
      },
      {
        id: 'prod-ss-5',
        name: 'Caballete Alto Con Bandeja Superior',
        qty: 10,
        processDays: {
          [procCorte]: { [opTorres]: 1.5 },
          [procArmado]: { [opPena]: 2 },
          [procSoldado]: { [opRodrigo]: 1 },
          [procAcabado]: { [opLitano]: 1 },
        },
        machineHours: { [machLaser]: 3, [machLuz]: 3, [machDesgastes]: 3, [machIndirectos]: 3 },
        sharedWorkshopHours: 3,
        consumableUnits: { [consId]: 1 },
        materials: [],
        manualMaterialCostPen: 1351.96,
        extraPerPieceS: 80,
      },
    ],
    rFixedAdjustmentPerPiece: 6, // 4 * 1.5
    marginMode: 'markup_excel',
    marginPercent: 35, // 135%
    minFreeColumnsInCostBlock: 13, // C..O
  };
}

/**
 * Clean starting template for a brand-new custom production (no ShopSmart numbers copied)
 */
export function createBlankProductionConfig(): ExcelCostSheetConfig {
  return {
    clientOrOrderTitle: 'Nueva Producción Única',
    dateStr: new Date().toISOString().slice(0, 10),
    operators: [],
    machines: [],
    processes: [],
    consumables: [{ id: 'cons-default', name: 'Consumibles', unitCostPen: 25 }],
    products: [],
    rFixedAdjustmentPerPiece: 0,
    marginMode: 'margin_on_sell',
    marginPercent: 35,
    minFreeColumnsInCostBlock: 13,
  };
}
