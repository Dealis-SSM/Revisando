import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLockerCot257ExcelPreset,
  buildLockerCot257QuoterPayload,
  createDefaultLockerCot257Config,
  evaluateLockerCot257,
} from './lockerCot257Engine';
import { buildLockerCot257PdfDocument } from './lockerCot257Pdf';
import { evaluateExcelCostSheet } from './excelProductionCosting';

test('COT-257 direct materials (SIN IGV) match exact user BOM for 30 lockers', () => {
  const cfg = createDefaultLockerCot257Config();
  const res = evaluateLockerCot257(cfg);
  // 33*72.30 (2385.90) + 17.81 + 30*3.90 (117.00) + 2*370 (740.00) = 3260.71
  assert.equal(res.piloto30.materialsCajaPen, 3260.71);
  assert.equal(res.piloto30.bomLines.length, 4);
  assert.ok(res.piloto30.almacen1SurchargePen > 0);
});

test('COT-257 JFY 10-part bending has fixed 10-min setup per part and dilutes cleanly on 200 units', () => {
  const cfg = createDefaultLockerCot257Config();
  const res = evaluateLockerCot257(cfg);

  assert.equal(res.piloto30.jfyParts.length, 10);
  // 10 parts * 10 min = 100 min = 1.67 h fixed setup
  assert.equal(res.piloto30.jfySetupHours, 1.67);
  // 1.5 + 0.5 + 1.0 + 2.5 + 2.0 + 3.5 + 2.0 + 0.6667 + 2.0 + 0.5 = 16.17 h
  assert.equal(res.piloto30.jfyRunHours, 16.17);
  assert.equal(res.piloto30.jfyTotalHours, 17.83);

  // Serie 200: setup stays 1.67 h fixed while run scales 200/30 = 107.78 h
  assert.equal(res.serie200.jfySetupHours, 1.67);
  assert.equal(res.serie200.jfyRunHours, 107.78);
  assert.ok(res.serie200.unitEconPen < res.piloto30.unitEconPen);

  // Programa 230: 2 separate runs (30 + 200) -> 2 * 1.67 h = 3.33 h setup
  assert.equal(res.programa230.jfySetupHours, 3.33);
});

test('COT-257 laser helper is ON by default and toggling OFF removes 17 HH on 30 lockers', () => {
  const cfgOn = createDefaultLockerCot257Config();
  assert.equal(cfgOn.incluirAyudanteLaser, true);
  const resOn = evaluateLockerCot257(cfgOn);

  const cfgOff = { ...cfgOn, incluirAyudanteLaser: false };
  const resOff = evaluateLockerCot257(cfgOff);

  assert.equal(resOn.laserHelperDelta.hhSavedWhenOff, 17);
  assert.equal(
    Number((resOn.piloto30.totalDirectHh - resOff.piloto30.totalDirectHh).toFixed(2)),
    17
  );
  assert.ok(resOff.piloto30.unitEconPen < resOn.piloto30.unitEconPen);
});

test('COT-257 Celindi oven capacity is 60 lockers/bake (0.5 bake shared vs 1.0 dedicated for 30)', () => {
  const cfgShared = createDefaultLockerCot257Config();
  const resShared = evaluateLockerCot257(cfgShared);
  assert.equal(resShared.piloto30.bakesUsed, 0.5);
  assert.equal(resShared.serie200.bakesUsed, 3.33);

  const cfgDedicated = { ...cfgShared, horneadaCompartida: false };
  const resDedicated = evaluateLockerCot257(cfgDedicated);
  assert.equal(resDedicated.piloto30.bakesUsed, 1);
  assert.equal(resDedicated.serie200.bakesUsed, 4);
  assert.ok(resDedicated.piloto30.totalEconPen > resShared.piloto30.totalEconPen);
});

test('COT-257 amortizes 3 electrodes over 230 lockers and PT-0201/0301 chemicals over annual Celindi bakes', () => {
  const cfg = createDefaultLockerCot257Config();
  const res = evaluateLockerCot257(cfg);

  assert.equal(res.investments.electrodosTotalSinIgvPen, 1350);
  // 1350 / 230 = 5.87 / locker
  assert.equal(res.investments.electrodosAmortUnitPen, 5.87);
  assert.equal(res.piloto30.electrodosAmortPen, 176.09);
  assert.equal(res.programa230.electrodosAmortPen, 1350);

  // US$ 1,664 * 3.67 = S/ 6,106.88 / 276 bakes = S/ 22.13 / bake -> 0.5 bake = S/ 11.06
  assert.equal(res.investments.tinasTotalUsdSinIgv, 1664);
  assert.equal(res.investments.tinasTotalPenSinIgv, 6106.88);
  assert.equal(res.investments.tinasAmortPerBakePen, 22.13);
  assert.equal(res.piloto30.tinasQuimicosAmortPen, 11.06);

  // Day-1 cashflow includes full upfront capex + pilot materials & consumables (O2 + flap)
  assert.equal(res.investments.capexUpfrontTotalPen, 7456.88);
  assert.equal(res.investments.pilotDirectPurchasesPen, 3881.51);
  assert.equal(res.investments.day1CashRequiredPen, 11338.39);
});

test('COT-257 Excel 3-Zone preset and Direct Quoter payload evaluate cleanly', () => {
  const cfg = createDefaultLockerCot257Config();
  const res = evaluateLockerCot257(cfg);

  const preset = buildLockerCot257ExcelPreset(res);
  const evaluated = evaluateExcelCostSheet(preset);
  assert.equal(evaluated.totalPieces, 30);
  assert.ok(evaluated.totalLotCostPen > 5000);
  assert.ok(evaluated.totalLotSaleNoIgvPen > evaluated.totalLotCostPen);
  assert.ok(Number.isFinite(evaluated.effectiveMarginOnSellPct));

  const payload = buildLockerCot257QuoterPayload(res);
  assert.equal(payload.clientName, 'Shop Smart');
  assert.equal(payload.items.length, 1);
  assert.equal(payload.items[0].cantidad, 30);
  assert.equal(payload.items[0].precio, res.piloto30.recommendedUnitSinIgvPen);
});

test('COT-257 PDF generator produces strictly 2 A4 pages for Piloto 30 and Serie 200', () => {
  const cfg30 = createDefaultLockerCot257Config();
  const doc30 = buildLockerCot257PdfDocument(evaluateLockerCot257(cfg30));
  assert.equal(doc30.getNumberOfPages(), 2);

  const cfg200 = { ...cfg30, activeScenario: 'serie_200' as const };
  const doc200 = buildLockerCot257PdfDocument(evaluateLockerCot257(cfg200));
  assert.equal(doc200.getNumberOfPages(), 2);
});
