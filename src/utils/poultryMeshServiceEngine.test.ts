import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPoultryMeshExcelPreset,
  calculateLoadingHoursForBatch,
  createPoultryMeshPreset,
  evaluatePoultryMeshService,
} from './poultryMeshServiceEngine';
import { evaluateExcelCostSheet } from './excelProductionCosting';
import { buildPoultryMeshPdfDocument } from './poultryMeshServicePdf';

test('Poultry mesh chronometer reproduces Jue 10:30 -> Lun 15:30 (26.5h for 250 pisos) and 130 techos/day', () => {
  const cfg = createPoultryMeshPreset('pedido_actual_484');
  const res = evaluatePoultryMeshService(cfg);

  // Jue 5.5 + Vie 8.5 + Sab 5.5 + Lun 7.0 = 26.5h for 250 pisos
  assert.equal(res.chronometer.measuredHours, 26.5);
  assert.equal(res.chronometer.pisosPerHour, 9.43);
  assert.equal(res.chronometer.pisosPerDay, 80.19);

  // 484 pisos at 250 / 26.5 h -> 51.30 h
  assert.equal(res.pisos.qty, 484);
  assert.equal(res.pisos.deliveredQty, 250);
  assert.equal(res.pisos.pendingQty, 234);
  assert.equal(res.pisos.weavingHours, 51.3);

  // 484 techos at 130/day (8.5h/day) -> 31.65 h
  assert.equal(res.techos.qty, 484);
  assert.equal(res.techos.weavingHours, 31.65);

  // Enderezado, Flap, Doblez, and Precintos MUST be excluded (S/ 0) in pedido_actual_484
  const pisosEnd = res.pisos.stages.find((s) => s.id === 'enderezado');
  const pisosFlap = res.pisos.stages.find((s) => s.id === 'acabado_flap');
  const pisosDoblez = res.pisos.stages.find((s) => s.id === 'doblez_jfy');
  const pisosPrec = res.pisos.stages.find((s) => s.id === 'precintos');
  const pisosCarga = res.pisos.stages.find((s) => s.id === 'carga_25m');
  assert.equal(pisosEnd?.active, false);
  assert.equal(pisosEnd?.econPen, 0);
  assert.equal(pisosFlap?.active, false);
  assert.equal(pisosFlap?.econPen, 0);
  assert.equal(pisosDoblez?.active, false);
  assert.equal(pisosDoblez?.econPen, 0);
  assert.equal(pisosPrec?.active, false);
  assert.equal(pisosPrec?.econPen, 0);
  assert.ok(pisosCarga?.stage.includes('25 m'));
  assert.equal(cfg.trasladoCargaMinPorPallet, 6);

  // Economic cost must exceed Cash cost (machine replacement + VES rent + plant storage)
  assert.ok(res.pisos.unitEconPen > res.pisos.unitCajaPen);
  assert.ok(res.techos.unitEconPen > res.techos.unitCajaPen);
  assert.ok(res.pisos.recommendedUnitNoIgv > res.pisos.unitEconPen);
  assert.ok(res.techos.recommendedUnitNoIgv > res.techos.unitEconPen);

  // Copper bar 20cm x 2.5cm x 2.5cm weighs 1.12 kg
  assert.equal(res.rates.pesoBarraCobreKg, 1.12);
});

test('Loading crew rule switches from 3 workers (<=250) to 4 workers (>250) at 1 min per 10-unit bundle', () => {
  const batch250 = calculateLoadingHoursForBatch(250, 250);
  assert.equal(batch250.trips, 1);
  assert.equal(batch250.crewPerTrip, 3);
  assert.equal(batch250.bundlesTotal, 25);
  assert.equal(batch250.totalManHours, (25 * 3) / 60); // 25 min * 3 workers = 1.25 HH

  const batch484BigTruck = calculateLoadingHoursForBatch(484, 500);
  assert.equal(batch484BigTruck.trips, 1);
  assert.equal(batch484BigTruck.crewPerTrip, 4);
  assert.equal(batch484BigTruck.bundlesTotal, 49);
  assert.equal(batch484BigTruck.totalManHours, (49 * 4) / 60);
});

test('Full-service preset includes enderezado + cizalla/flap + doblez JFY (5 pisos / 2.5 techos) + precintos', () => {
  const resActual = evaluatePoultryMeshService(createPoultryMeshPreset('pedido_actual_484'));
  const resFull = evaluatePoultryMeshService(createPoultryMeshPreset('servicio_completo_rollo'));

  const pisosDoblez = resFull.pisos.stages.find((s) => s.id === 'doblez_jfy');
  const techosDoblez = resFull.techos.stages.find((s) => s.id === 'doblez_jfy');
  assert.equal(pisosDoblez?.active, true);
  assert.equal(pisosDoblez?.hours, 26.89); // 484 * 5 / 90 = 26.89h
  assert.equal(techosDoblez?.active, true);
  assert.equal(techosDoblez?.hours, 13.44); // 484 * 2.5 / 90 = 13.44h

  assert.ok(resFull.pisos.unitEconPen > resActual.pisos.unitEconPen + 4.0);
  assert.ok(resFull.techos.unitEconPen > resActual.techos.unitEconPen + 2.5);
  assert.ok(resFull.totals.totalEconPen > resActual.totals.totalEconPen + 3000);
});

test('Poultry mesh Excel 3-Zone export evaluates cleanly and binary PDF has strictly 2 A4 pages for both presets', () => {
  const resActual = evaluatePoultryMeshService(createPoultryMeshPreset('pedido_actual_484'));
  const resFull = evaluatePoultryMeshService(createPoultryMeshPreset('servicio_completo_rollo'));

  const excelCfg = buildPoultryMeshExcelPreset(resFull);
  const sheet = evaluateExcelCostSheet(excelCfg);

  assert.equal(sheet.productRows.length, 2);
  assert.ok(sheet.productRows[0].unitSalePriceU > 0);
  assert.ok(sheet.productRows[1].unitSalePriceU > 0);

  for (const res of [resActual, resFull]) {
    const pdfDoc = buildPoultryMeshPdfDocument(res);
    assert.equal(pdfDoc.getNumberOfPages(), 2, 'Poultry mesh PDF must fit strictly in 2 A4 pages');
    const bytes = new Uint8Array(pdfDoc.output('arraybuffer'));
    assert.ok(bytes.byteLength > 5000);
    assert.equal(String.fromCharCode(...bytes.slice(0, 5)), '%PDF-');
  }
});
