import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  INITIAL_FORJA_QUOTATIONS,
  INITIAL_GENTLE_SHELL_AGENTS,
  QuotationLineItem,
  buildCotizadorJsonPayload,
  buildSkillErrorContract,
  calculateQuotationTotals,
  computeTableGeometryAndDetailWarnings,
  createOrReuseAgentForQuotation,
  killAgentByUid,
  killAllAgents,
  resolveAvailableCorrelativo,
  splitItemsByFamilyForHeadless,
} from './quotationSkillEngine';

test('calculateQuotationTotals computes table and descriptive totals with and without IGV', () => {
  const items: QuotationLineItem[] = [
    { id: '1', cantidad: 500, precio: 10, nombre: 'GANCHERA', detalle: [] },
    { id: '2', cantidad: 2, precio: 450, nombre: 'HORNEADA', detalle: [] },
  ];
  const withIgv = calculateQuotationTotals('tabla', items, 0, true);
  assert.equal(withIgv.subtotalPEN, 5900);
  assert.equal(withIgv.igvPEN, 1062);
  assert.equal(withIgv.totalConIgvPEN, 6962);

  const descriptiveNoIgv = calculateQuotationTotals('descriptivo', [], 13200, false);
  assert.equal(descriptiveNoIgv.subtotalPEN, 13200);
  assert.equal(descriptiveNoIgv.igvPEN, 0);
  assert.equal(descriptiveNoIgv.totalConIgvPEN, 13200);
});

test('computeTableGeometryAndDetailWarnings warns on silent detail truncation at 12 items and flags >16 items', () => {
  const twelveItems: QuotationLineItem[] = Array.from({ length: 12 }, (_, idx) => ({
    id: `it-${idx}`,
    cantidad: 10,
    precio: 25,
    nombre: `ITEM #${idx + 1}`,
    detalle: ['Línea 1 permitida', 'Línea 2', 'Línea 3 que se recortará en silencio'],
  }));

  const diag = computeTableGeometryAndDetailWarnings(twelveItems);
  assert.equal(diag.requiresFamilySplit, false);
  assert.ok(diag.truncatedItemNames.length > 0);
  assert.ok(diag.warnings.some((w) => w.includes('recorte silencioso')));

  const eighteenItems: QuotationLineItem[] = Array.from({ length: 18 }, (_, idx) => ({
    id: `it-${idx}`,
    cantidad: 5,
    precio: 10,
    nombre: idx % 2 === 0 ? `GANCHERA ${idx}` : `CANASTILLA ${idx}`,
    detalle: ['Detalle corto'],
  }));
  const diag18 = computeTableGeometryAndDetailWarnings(eighteenItems);
  assert.equal(diag18.requiresFamilySplit, true);

  const splitParts = splitItemsByFamilyForHeadless(
    eighteenItems,
    'FABRICACION DE LOTE MIXTO',
    '245-2026',
    'CLIENTE TEST S.A.C.'
  );
  assert.equal(splitParts.length, 2);
  assert.equal(splitParts[0].concepto, 'FABRICACION DE LOTE MIXTO (1/2)');
  assert.equal(splitParts[1].concepto, 'FABRICACION DE LOTE MIXTO (2/2)');
});

test('resolveAvailableCorrelativo picks next free correlative for new quote and v2 for reemission', () => {
  const resConflict = resolveAvailableCorrelativo(
    '239-2026',
    ['239-2026', '240-2026'],
    false
  );
  assert.equal(resConflict.wasChanged, true);
  assert.equal(resConflict.finalNumero, '241-2026');

  const resReemit = resolveAvailableCorrelativo('239-2026', ['239-2026'], true);
  assert.equal(resReemit.wasChanged, false);
  assert.equal(resReemit.versionSuffix, 'v2');
});

test('createOrReuseAgentForQuotation spawns a new agent on new quote and reuses same UID on reemission', () => {
  const baseQuote = INITIAL_FORJA_QUOTATIONS[1]; // cot-239-2026 with agentUid gs-2392026-b82d

  // Re-emitting existing quote must reuse gs-2392026-b82d and increment runCount
  const reemitted = createOrReuseAgentForQuotation(
    INITIAL_GENTLE_SHELL_AGENTS,
    baseQuote,
    true
  );
  assert.equal(reemitted.targetAgent.uid, 'gs-2392026-b82d');
  assert.equal(reemitted.targetAgent.runCount, 2);
  assert.equal(reemitted.targetAgent.status, 'PROCESANDO');
  assert.equal(reemitted.updatedAgents.length, INITIAL_GENTLE_SHELL_AGENTS.length);

  // Creating a brand-new quote must spawn a new UID so context does not saturate
  const newQuote = {
    ...baseQuote,
    id: 'cot-242-2026',
    agentUid: '',
    numero: '242-2026',
  };
  const spawned = createOrReuseAgentForQuotation(
    INITIAL_GENTLE_SHELL_AGENTS,
    newQuote,
    false
  );
  assert.notEqual(spawned.targetAgent.uid, 'gs-2392026-b82d');
  assert.equal(spawned.targetAgent.runCount, 1);
  assert.equal(spawned.updatedAgents.length, INITIAL_GENTLE_SHELL_AGENTS.length + 1);
});

test('killAgentByUid and killAllAgents terminate agents and cancel in-progress quotations', () => {
  const activeQuote = {
    ...INITIAL_FORJA_QUOTATIONS[1],
    estadoEmision: 'EN_PROCESO_AGENTE' as const,
  };
  const afterSingleKill = killAgentByUid(
    INITIAL_GENTLE_SHELL_AGENTS,
    [activeQuote],
    'gs-2392026-b82d'
  );
  assert.equal(afterSingleKill.killedAgent?.status, 'MATADO');
  assert.equal(afterSingleKill.quotations[0].estadoEmision, 'CANCELADA_KILL');

  const afterKillAll = killAllAgents(INITIAL_GENTLE_SHELL_AGENTS, INITIAL_FORJA_QUOTATIONS);
  assert.ok(afterKillAll.killedCount >= 2);
  assert.ok(afterKillAll.agents.every((a) => a.status === 'MATADO'));
});

test('buildCotizadorJsonPayload and buildSkillErrorContract match SKILL.md and errores.md schemas', () => {
  const payload = buildCotizadorJsonPayload(INITIAL_FORJA_QUOTATIONS[0]);
  assert.equal(payload.numero, '230-2026');
  assert.equal(payload.forma_pago, '50_50');
  assert.ok(Array.isArray(payload.items));

  const errContract = buildSkillErrorContract(
    1,
    "Falta el campo obligatorio 'items' en el JSON de entrada.",
    '2',
    '241-2026',
    'CLIENTE DEMO'
  );
  assert.equal(errContract.sistema, 'forjaERP');
  assert.equal(errContract.skill, 'skill-forjaERP-EmitirCotizacion-v1');
  assert.equal(errContract.tipo, 1);
  assert.equal(errContract.tipo_nombre, 'DATOS_INVALIDOS');
});
