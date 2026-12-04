import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExcelSheetCsv,
  createBlankProductionConfig,
  createShopSmartCasePreset,
  evaluateExcelCostSheet,
  indexToExcelCol,
} from './excelProductionCosting';

test('indexToExcelCol converts column indices accurately', () => {
  assert.equal(indexToExcelCol(0), 'A');
  assert.equal(indexToExcelCol(2), 'C');
  assert.equal(indexToExcelCol(14), 'O');
  assert.equal(indexToExcelCol(15), 'P');
  assert.equal(indexToExcelCol(20), 'U');
  assert.equal(indexToExcelCol(25), 'Z');
  assert.equal(indexToExcelCol(26), 'AA');
});

test('ShopSmart case preset matches Excel Zone 0, Zone 1, 2 empty rows, and Zone 2 exact calculations', () => {
  const preset = createShopSmartCasePreset();
  const evaluated = evaluateExcelCostSheet(preset);

  // Zona 0 Title in A1
  assert.match(evaluated.titleA1, /^Estructura de costo - ShopSmart/);

  // Zona 1: 4 operators on rows 5..8
  assert.equal(evaluated.operatorRows.length, 4);
  assert.equal(evaluated.operatorRows[0].excelRow, 5);
  assert.equal(evaluated.operatorRows[3].excelRow, 8);
  assert.equal(evaluated.operatorRows[0].formulaC, '=B5*125%');
  assert.equal(evaluated.operatorRows[0].formulaD, '=8.5*B5+C5');
  assert.equal(Number(evaluated.operatorRows[0].dailyCostD.toFixed(2)), 139.23);
  assert.equal(Number(evaluated.operatorRows[1].dailyCostD.toFixed(2)), 150.64);

  // 2 empty rows (9, 10) -> Zone 2 header on row 11, first product on row 12
  assert.equal(evaluated.zone2HeaderRow, 11);
  assert.equal(evaluated.productRows.length, 5);
  assert.equal(evaluated.productRows[0].excelRow, 12);

  // Columns C..O (13 cols) and P..U
  assert.equal(evaluated.lastCostColLetter, 'O');
  assert.equal(evaluated.finalColumns.P.letter, 'P');
  assert.equal(evaluated.finalColumns.U.letter, 'U');

  // Row 12: Mesa primer nivel (54 und) -> P ~ 151.99, T ~ 207.99, U ~ 280.79
  const mesa = evaluated.productRows[0];
  assert.equal(mesa.product.name, 'Mesa primer nivel');
  assert.equal(mesa.formulaP, '=SUMA(C12:O12)/B12');
  assert.equal(mesa.formulaT, '=R12+S12');
  assert.equal(mesa.formulaU, '=T12*135%');
  assert.ok(Math.abs(mesa.unitCostP - 151.99) < 0.05, `Expected P ~ 151.99, got ${mesa.unitCostP}`);
  assert.ok(Math.abs(mesa.totalUnitCostT - 207.99) < 0.05, `Expected T ~ 207.99, got ${mesa.totalUnitCostT}`);
  assert.ok(Math.abs(mesa.unitSalePriceU - 280.79) < 0.1, `Expected U ~ 280.79, got ${mesa.unitSalePriceU}`);

  // Machine fraction validation: all fractions sum to 1.0000
  assert.equal(evaluated.machineValidations.length, 4);
  for (const mv of evaluated.machineValidations) {
    assert.equal(mv.isValid, true);
    assert.ok(Math.abs(mv.fractionSum - 1) < 0.001);
  }
  assert.equal(evaluated.allFormulasValid, true);
});

test('Dynamic Zone 2 row shifting and >13 cost block column insertion keeps P..U valid', () => {
  const config = createBlankProductionConfig();
  config.clientOrOrderTitle = 'Cliente Prueba';
  config.operators = [
    { id: 'op1', name: 'Operario 1', role: 'Corte', hourlyRate: 12, includeDailyOvertime: false },
    { id: 'op2', name: 'Operario 2', role: 'Soldado', hourlyRate: 15, includeDailyOvertime: false },
  ];
  // 2 operators => rows 5, 6. 2 empty rows => 7, 8. Zone 2 header => row 9!
  // Add 14 processes + 1 material = 15 cost cols (> 13 C..O) => expands to Q, final P shifts to R
  config.processes = Array.from({ length: 14 }, (_, idx) => ({
    id: `p-${idx}`,
    name: `Proceso ${idx + 1}`,
    assignedOperatorIds: [idx % 2 === 0 ? 'op1' : 'op2'],
  }));
  config.consumables = [];
  config.machines = [
    {
      id: 'm1',
      name: 'Plegadora JFY',
      category: 'maquina',
      totalCostPen: 500,
      hourlyRatePen: 50,
      sourceLabel: 'Test',
    },
  ];
  config.products = [
    {
      id: 'pr1',
      name: 'Pieza Única',
      qty: 10,
      processDays: { 'p-0': { op1: 2 } },
      machineHours: { m1: 4 },
      sharedWorkshopHours: 4,
      consumableUnits: {},
      materials: [
        {
          id: 'ml1',
          materialId: 'mat1',
          name: 'Alambre 4mm',
          unit: 'kg',
          quantity: 100,
          unitPricePen: 4.1,
        },
      ],
      manualMaterialCostPen: 0,
      extraPerPieceS: 10,
    },
    {
      id: 'pr2',
      name: 'Pieza Dos',
      qty: 5,
      processDays: { 'p-1': { op2: 1 } },
      machineHours: { m1: 6 },
      sharedWorkshopHours: 6,
      consumableUnits: {},
      materials: [],
      manualMaterialCostPen: 200,
      extraPerPieceS: 0,
    },
  ];

  const evaluated = evaluateExcelCostSheet(config);
  assert.equal(evaluated.zone2HeaderRow, 9);
  assert.equal(evaluated.productRows[0].excelRow, 10);
  // 14 processes + 1 machine + 1 material = 16 columns (indices 2..17 => C..R)
  assert.equal(evaluated.lastCostColLetter, 'R');
  assert.equal(evaluated.finalColumns.P.letter, 'S');
  assert.equal(evaluated.finalColumns.U.letter, 'X');
  assert.equal(evaluated.productRows[0].formulaP, '=SUMA(C10:R10)/B10');

  // Verify machine split: 4/(4+6) = 40% of 500 = 200, 6/10 = 60% of 500 = 300
  const machCol = evaluated.costBlockColumns.find((c) => c.id === 'm1');
  assert.ok(machCol);
  assert.equal(evaluated.productRows[0].costCells[machCol.colLetter].value, 200);
  assert.equal(evaluated.productRows[1].costCells[machCol.colLetter].value, 300);
  assert.equal(evaluated.machineValidations[0].fractionSum, 1);

  // Verify margin on sell (35%): U = T / 0.65
  // Prod 1: MO = 2 * (8.5*12) = 204; Mach = 200; Mat = 410; Sum = 814; P = 81.4; S = 10; T = 91.4; U = 91.4 / 0.65 = 140.62
  assert.equal(evaluated.productRows[0].unitCostP, 81.4);
  assert.equal(evaluated.productRows[0].totalUnitCostT, 91.4);
  assert.equal(evaluated.productRows[0].unitSalePriceU, 140.62);

  // CSV export contains Zona 0, Zona 1, 2 empty rows, and products
  const csv = buildExcelSheetCsv(evaluated);
  assert.match(csv, /Estructura de costo - Cliente Prueba/);
  assert.match(csv, /ZONA 1: OPERARIOS/);
  assert.match(csv, /Pieza Única/);
});
