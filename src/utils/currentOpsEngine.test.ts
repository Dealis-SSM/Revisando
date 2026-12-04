import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  OpLibroPayload,
  createNextOpRecord,
  filterOpActuales,
  normalizeOpLibroPayload,
  summarizeOpLibro,
} from './currentOpsEngine';

const rawJson = fs.readFileSync(
  path.join(process.cwd(), 'public/assets/aistudio/OP_dfa6f221.json'),
  'utf-8'
);
const libroPayload: OpLibroPayload = JSON.parse(rawJson);

test('OP_dfa6f221.json loads all 25 current OPs (OP 097 to OP 123) and 90 items', () => {
  const ops = normalizeOpLibroPayload(libroPayload);
  const summary = summarizeOpLibro(ops, libroPayload.meta.numeracion_faltante);

  assert.equal(ops.length, 25);
  assert.equal(summary.totalOps, 25);
  assert.equal(summary.totalItems, 90);
  assert.deepEqual(summary.numeracionFaltante, ['099', '104']);
  assert.equal(ops[0].hoja, 'OP 097');
  assert.equal(ops[24].hoja, 'OP 123');
});

test('OP_dfa6f221.json preserves special notes,COT-130# orders, and null quantities', () => {
  const ops = normalizeOpLibroPayload(libroPayload);

  const op109 = ops.find((o) => o.numero_op === '109');
  assert.ok(op109);
  assert.equal(op109.notas_sueltas[0]?.texto, '4 FILAS');

  const op117 = ops.find((o) => o.numero_op === '117');
  assert.ok(op117);
  assert.equal(op117.pedido, 'COT-130#');
  assert.equal(op117.items.length, 4);

  const op120 = ops.find((o) => o.numero_op === '120');
  assert.ok(op120);
  assert.match(op120.notas_sueltas[0]?.texto || '', /260 UND/);

  const op123 = ops.find((o) => o.numero_op === '123');
  assert.ok(op123);
  assert.equal(op123.items[0]?.cantidad, null);
});

test('filterOpActuales filters by area, trabajo, client, and item search, and createNextOpRecord creates OP 124', () => {
  const ops = normalizeOpLibroPayload(libroPayload);

  const pinturaOps = filterOpActuales(ops, { trabajo: 'PINTURA' });
  assert.equal(pinturaOps.length, 4); // OP 111, OP 114, OP 119, OP 122

  const shopSmartOps = filterOpActuales(ops, { search: 'Shop' });
  assert.equal(shopSmartOps.length, 4); // OP 117, 118, 119, 122

  const nextOp = createNextOpRecord(ops, {
    cliente: 'PRODAC BEKAERT S.A.',
    trabajo: 'FABRICACIÓN',
    pedido: 'COT-239-2026',
    area: 'Corte, Soldadura y Pintura',
    emision: '2026-11-12',
    items: [{ item: 1, producto: 'GANCHERA GIRATORIA TIPO PULPO', um: 'UND', cantidad: 500, notas: [] }],
  });

  assert.equal(nextOp.hoja, 'OP 124');
  assert.equal(nextOp.numero_op, '124');
  assert.equal(nextOp.titulo, 'ORDEN DE PRODUCCIÓN N° 124-2026');
  assert.equal(nextOp.rotulo, 'ORIGINAL · ADMINISTRACIÓN');
});
