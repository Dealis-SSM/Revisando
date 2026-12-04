import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMETROS_ESTRUMETAL } from './gristDataLoader';
import { calculateUnifiedPlantRates } from './economicCostingEngine';
import {
  DEFAULT_PLANT_SCHEDULE,
  calculateMeshServiceEconomics,
  calculateShiftHoursBetween,
  createPresetOrderConfig,
} from './meshServiceCostingEngine';

describe('meshServiceCostingEngine', () => {
  const unifiedRates = calculateUnifiedPlantRates(DEFAULT_PARAMETROS_ESTRUMETAL, []);

  it('calculates exact 26.50 hours for Geiser 250 pisos from Thu 10:30 to Mon 15:30 with L-V 8.5h + Sat 5.5h', () => {
    const timing = calculateShiftHoursBetween(
      {
        unitsProduced: 250,
        startDayIndex: 3, // Jueves
        startHour: 10.5, // 10:30 am
        endDayIndex: 0, // Lunes
        endHour: 15.5, // 3:30 pm
        extraFullWeeks: 0,
        manualOverrideHours: null,
      },
      DEFAULT_PLANT_SCHEDULE
    );

    expect(timing.totalHoursMeasured).toBe(26.5);
    expect(timing.segments).toHaveLength(4); // Jue, Vie, Sab, Lun
    expect(timing.segments.map((s) => s.netHours)).toEqual([6, 8.5, 5.5, 6.5]);
    expect(timing.unitsPerHour).toBeCloseTo(250 / 26.5, 3);
  });

  it('projects exact hours for 484 pisos and 484 techos and zeroes OFF processes in current order preset', () => {
    const config = createPresetOrderConfig('pedido_actual_484');
    const result = calculateMeshServiceEconomics(config, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);

    // 484 pisos at 250/26.5 u/h = 51.304 h -> 51.30
    expect(result.pisos.weavingHoursTotal).toBeCloseTo(51.3, 1);
    // 484 techos at 130/day (8.5 h) = 31.646 h -> 31.65
    expect(result.techos.weavingHoursTotal).toBeCloseTo(31.65, 1);

    // Enderezadora, recorte, pulido y doblez deben ser exactamente 0 en el pedido actual
    const enderezadora = result.processRows.find((r) => r.key === 'enderezadoraJorge')!;
    const recorte = result.processRows.find((r) => r.key === 'recorteCizalla')!;
    const pulido = result.processRows.find((r) => r.key === 'pulidoFlap')!;
    const doblez = result.processRows.find((r) => r.key === 'doblezPlegadora')!;
    expect(enderezadora.enabled).toBe(false);
    expect(enderezadora.econTotalPen).toBe(0);
    expect(recorte.econTotalPen).toBe(0);
    expect(pulido.econTotalPen).toBe(0);
    expect(doblez.enabled).toBe(false);
    expect(doblez.econTotalPen).toBe(0);

    // Descarga: 4 viajes pisos (2 ya hechos p/ 250 u + 2 saldo) + 2 viajes techos = 6 viajes * 10 min * 3 pers = 3.00 HH
    const descarga = result.processRows.find((r) => r.key === 'descarga')!;
    expect(descarga.hhTotal).toBe(3);
    expect(result.totals.detraccion10Pen).toBe(Math.round(result.totals.totalWithIgvSuggestedPen * 0.1));
  });

  it('enforces automatic truck loading rule (<=250: 3p, >250: 4p) and 25m pallet transfer time', () => {
    const config = createPresetOrderConfig('pedido_actual_484');
    config.remainingDispatchGrouping = 'dos_camiones_separados';
    const sepResult = calculateMeshServiceEconomics(config, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);

    // Leg 1: 250 pisos -> 3 workers, 25 min -> 1.25 HH, 1 pallet * 2.5 min / 60 = 0.0417 HH
    expect(sepResult.dispatchLegs[0].workersRequired).toBe(3);
    expect(sepResult.dispatchLegs[0].loadingMinutes).toBe(25);
    expect(sepResult.dispatchLegs[0].loadingHh).toBeCloseTo(1.25, 2);
    expect(sepResult.dispatchLegs[0].transfer25mHh).toBeCloseTo(2.5 / 60, 4);

    // Leg 2: 234 pisos (<=250) -> 3 workers
    expect(sepResult.dispatchLegs[1].workersRequired).toBe(3);
    // Leg 3: 484 techos (>250) -> 4 workers
    expect(sepResult.dispatchLegs[2].workersRequired).toBe(4);

    // Consolidated truck: 234 + 484 = 718 (>250) -> 4 workers
    config.remainingDispatchGrouping = 'un_camion_grande';
    const consolidated = calculateMeshServiceEconomics(config, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);
    expect(consolidated.dispatchLegs).toHaveLength(2);
    expect(consolidated.dispatchLegs[1].units).toBe(718);
    expect(consolidated.dispatchLegs[1].workersRequired).toBe(4);
  });

  it('maintains Economic Cost > Cash Floor and accurate 35%-50% margin pricing', () => {
    const config = createPresetOrderConfig('pedido_actual_484');
    config.targetMarginPct = 0.4;
    config.pricingBasis = 'economico';
    const result = calculateMeshServiceEconomics(config, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);

    expect(result.pisos.unitEconPen).toBeGreaterThan(result.pisos.unitCajaPen);
    expect(result.techos.unitEconPen).toBeGreaterThan(result.techos.unitCajaPen);
    expect(result.pisos.suggestedPriceAtMarginPen).toBeCloseTo(result.pisos.unitEconPen / 0.6, 1);
    expect(result.pisos.suggestedPriceEcon50Pen).toBeGreaterThan(result.pisos.suggestedPriceEcon35Pen);
    expect(result.totals.marginEconAtSuggestedPct).toBeCloseTo(40, 0);
  });

  it('activates straightener, trim/polish, and bending (4-6 pisos / 2-3 techos) in full maquila preset', () => {
    const full = createPresetOrderConfig('servicio_completo_maquila');
    const fullRes = calculateMeshServiceEconomics(full, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);
    const basic = createPresetOrderConfig('pedido_actual_484');
    const basicRes = calculateMeshServiceEconomics(basic, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);

    const enderezadora = fullRes.processRows.find((r) => r.key === 'enderezadoraJorge')!;
    const pulido = fullRes.processRows.find((r) => r.key === 'pulidoFlap')!;
    const doblez = fullRes.processRows.find((r) => r.key === 'doblezPlegadora')!;

    expect(enderezadora.enabled).toBe(true);
    expect(enderezadora.machineHours).toBeGreaterThan(50);
    expect(pulido.enabled).toBe(true);
    expect(doblez.enabled).toBe(true);

    // 484 * 5 = 2,420 bajadas pisos (26.89 h @ 90/h) + 484 * 2.5 = 1,210 bajadas techos (13.44 h @ 90/h)
    expect(fullRes.bendingSummary.bendsPisosTotal).toBe(2420);
    expect(fullRes.bendingSummary.bendsTechosTotal).toBe(1210);
    expect(fullRes.bendingSummary.machineHoursPisos).toBeCloseTo(2420 / 90, 2);
    expect(fullRes.bendingSummary.machineHoursTechos).toBeCloseTo(1210 / 90, 2);
    expect(doblez.econTotalPen).toBeGreaterThan(doblez.cajaTotalPen);

    expect(fullRes.pisos.unitEconPen).toBeGreaterThan(basicRes.pisos.unitEconPen);

    // Switching from JFY to Dobladora Manual lowers bending cost
    const manualCfg = createPresetOrderConfig('servicio_completo_maquila');
    manualCfg.bendingMachineId = 'dobladora_manual';
    const manualRes = calculateMeshServiceEconomics(manualCfg, DEFAULT_PARAMETROS_ESTRUMETAL, unifiedRates);
    const manualDoblez = manualRes.processRows.find((r) => r.key === 'doblezPlegadora')!;
    expect(manualDoblez.econTotalPen).toBeLessThan(doblez.econTotalPen);
  });
});
