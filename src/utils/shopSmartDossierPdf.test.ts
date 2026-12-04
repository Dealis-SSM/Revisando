import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShopSmartDossierData,
  buildShopSmartDossierPdfDocument,
} from './shopSmartDossierPdf';

test('Shop Smart Dossier PDF data has exact verified numbers across Cot. 248, 251, 249, and 250', () => {
  const dossier = buildShopSmartDossierData();
  assert.equal(dossier.quotes.length, 4);

  const byId = Object.fromEntries(dossier.quotes.map((q) => [q.id, q]));

  // Exact net profit and margins requested by user
  assert.equal(byId['248'].subtotalNoIgv, 96542.01);
  assert.equal(byId['248'].profitEconNeta, 31402);
  assert.equal(byId['248'].profitEconNetaPct, 32.5);

  assert.equal(byId['251'].subtotalNoIgv, 83898.31);
  assert.equal(byId['251'].totalWithIgv, 99000.00);
  assert.equal(byId['251'].payment30, 34650.00);
  assert.equal(byId['251'].payment20, 14850.00);
  assert.equal(byId['251'].payment50, 49500.00);
  assert.equal(byId['251'].profitEconNeta, 18910);
  assert.equal(byId['251'].profitEconNetaPct, 22.5);

  assert.equal(byId['249'].subtotalNoIgv, 75255.21);
  assert.equal(byId['249'].profitEconNeta, 25000);
  assert.equal(byId['249'].profitEconNetaPct, 33.2);

  assert.equal(byId['250'].subtotalNoIgv, 23322.30);
  assert.equal(byId['250'].profitEconNeta, 6000);
  assert.equal(byId['250'].profitEconNetaPct, 25.7);

  // Every quote's line items, IGV, 30/20/50 payments, and cost breakdowns reconcile exactly
  for (const q of dossier.quotes) {
    const lineSum = Number(q.items.reduce((s, it) => s + it.totalNoIgv, 0).toFixed(2));
    assert.equal(lineSum, q.subtotalNoIgv, `${q.code} item sum must match subtotal`);

    const totalCheck = Number((q.subtotalNoIgv + q.igv).toFixed(2));
    assert.equal(totalCheck, q.totalWithIgv, `${q.code} subtotal + IGV must match total`);

    const paySum = Number((q.payment30 + q.payment20 + q.payment50).toFixed(2));
    assert.equal(paySum, q.totalWithIgv, `${q.code} 30/20/50 payments must match total con IGV`);

    const cajaBreakdownSum = q.costBreakdown.reduce((s, r) => s + r.cajaPen, 0);
    const econBreakdownSum = q.costBreakdown.reduce((s, r) => s + r.econPen, 0);
    assert.equal(cajaBreakdownSum, q.costCaja, `${q.code} Caja cost breakdown must sum to ${q.costCaja}`);
    assert.equal(econBreakdownSum, q.costEcon, `${q.code} Econ cost breakdown must sum to ${q.costEcon}`);
  }
});

test('Generated binary A4 PDF has EXACTLY 5 pages (Hoja 1 Margins + Hojas 2-5 Details) and valid PDF header', () => {
  const dossier = buildShopSmartDossierData();
  const doc = buildShopSmartDossierPdfDocument(dossier);

  // Critical layout gate: must be strictly 5 A4 pages with zero spillover!
  assert.equal(doc.getNumberOfPages(), 5, 'PDF must be strictly 5 A4 pages (1 summary + 4 detailed quotes)');

  const rawOutput = doc.output('arraybuffer');
  const bytes = new Uint8Array(rawOutput);
  assert.ok(bytes.byteLength > 8000, 'PDF binary should be non-trivial size (>8KB)');
  const header = String.fromCharCode(...bytes.slice(0, 5));
  assert.equal(header, '%PDF-', 'Generated file must start with valid %PDF- signature');
});
