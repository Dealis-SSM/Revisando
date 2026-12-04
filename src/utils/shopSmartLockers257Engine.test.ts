import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMETROS_ESTRUMETAL,
  DEFAULT_PARAM_PINTURA,
} from './gristDataLoader';
import {
  createDefaultLockers257Config,
  createLockers257ExcelPreset,
  evaluateLockers257Quote,
} from './shopSmartLockers257Engine';

describe('shopSmartLockers257Engine (COT-257-2026)', () => {
  const defaultGlobal = {
    costMode: 'economico' as const,
    targetMarginPct: 0.35,
    includePaint: true,
    paintOvenBakesMonthBasis: 41,
    creditDays: 30,
    applyCreditSurcharge: true,
  };

  it('computes exact BOM totals for 30 lockers (LAF 1mm, 0.6mm, hinges, RAL 7035)', () => {
    const cfg = createDefaultLockers257Config(DEFAULT_PARAMETROS_ESTRUMETAL);
    const res = evaluateLockers257Quote(
      cfg,
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );

    // 33*72.30 (2385.90) + 17.81 + 30*3.90 (117.00) + 2*370 (740.00) = 3260.71
    expect(res.bomDirectTotalPen).toBeCloseTo(3260.71, 2);
    expect(res.bomEconTotalPen).toBeGreaterThan(res.bomDirectTotalPen);

    // Consumables: 10 O2 * 60 (600) + 4 flap * 5.20 (20.80) = 620.80
    expect(res.totalConsumablesPen).toBeCloseTo(620.8, 2);
  });

  it('calculates exact JFY bending hours with 10 min fixed setup per piece and invariant setup at 200 units', () => {
    const cfg30 = createDefaultLockers257Config(DEFAULT_PARAMETROS_ESTRUMETAL);
    const res30 = evaluateLockers257Quote(
      cfg30,
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );

    // 90+30+60+150+120+210+120+40+120+30 = 970 min = 16.17 h + 10*10 min setup = 1.67 h -> 17.83 h
    expect(res30.bendingRunHoursTotal).toBeCloseTo(970 / 60, 2);
    expect(res30.bendingSetupHoursTotal).toBeCloseTo(100 / 60, 2);
    expect(res30.bendingTotalHours).toBeCloseTo(1070 / 60, 2);

    // At 200 units: run time scales by 200/30, setup stays exactly 1.67 h
    const cfg200 = { ...cfg30, qty: 200 };
    const res200 = evaluateLockers257Quote(
      cfg200,
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );
    expect(res200.bendingSetupHoursTotal).toBeCloseTo(100 / 60, 2);
    expect(res200.bendingRunHoursTotal).toBeCloseTo((970 / 60) * (200 / 30), 1);
    expect(res200.unitCostEconPen).toBeLessThan(res30.unitCostEconPen);
  });

  it('models 60 lockers per oven bake (0.50 bake for 30 lockers) and full-bake toggle', () => {
    const cfg = createDefaultLockers257Config(DEFAULT_PARAMETROS_ESTRUMETAL);
    const halfRes = evaluateLockers257Quote(
      cfg,
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );
    expect(halfRes.paintBakesProportional).toBeCloseTo(0.5, 2);
    expect(halfRes.paintBakesEffective).toBeCloseTo(0.5, 2);

    const fullOvenRes = evaluateLockers257Quote(
      { ...cfg, ovenBillingMode: 'horneada_completa_min' },
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );
    expect(fullOvenRes.paintBakesEffective).toBe(1);
    expect(fullOvenRes.totalCostEconPen).toBeGreaterThan(halfRes.totalCostEconPen);
  });

  it('tracks laser helper sensitivity and separates amortized habilitaciones from upfront cash outlay', () => {
    const cfg = createDefaultLockers257Config(DEFAULT_PARAMETROS_ESTRUMETAL);
    const noHelper = evaluateLockers257Quote(
      cfg,
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );
    const withHelper = evaluateLockers257Quote(
      { ...cfg, includeLaserHelper: true },
      DEFAULT_PARAMETROS_ESTRUMETAL,
      DEFAULT_PARAM_PINTURA,
      [],
      defaultGlobal
    );

    // 2 days * 8.5h = 17 HH added for helper
    const laserNoH = noHelper.processRows.find((r) => r.key === 'laser')!;
    const laserWithH = withHelper.processRows.find((r) => r.key === 'laser')!;
    expect(laserWithH.hhTotal - laserNoH.hhTotal).toBeCloseTo(17, 1);
    expect(withHelper.totalCostEconPen - noHelper.totalCostEconPen).toBeCloseTo(
      noHelper.laserHelperDeltaEconPen,
      1
    );

    // Electrodos: 3 * 450 = 1,350 upfront; amortized 30/230 = 176.09
    expect(noHelper.electrodesUpfrontPen).toBe(1350);
    expect(noHelper.electrodesAllocatedPen).toBeCloseTo(1350 * (30 / 230), 2);

    // Tinas: 1,664 USD * TC upfront; amortized 0.5 / 100 bakes
    const expectedTinasPen = 1664 * (DEFAULT_PARAMETROS_ESTRUMETAL.Tipo_cambio_inmueble || 3.67);
    expect(noHelper.tinasUpfrontPen).toBeCloseTo(expectedTinasPen, 1);
    expect(noHelper.tinasAllocatedPen).toBeCloseTo(expectedTinasPen * (0.5 / 100), 1);

    // Upfront cash outlay includes 100% BOM + consumables + 100% electrodes + 100% tinas
    expect(noHelper.upfrontDirectCashOutlayPen).toBeCloseTo(
      noHelper.bomDirectTotalPen +
        noHelper.totalConsumablesPen +
        noHelper.electrodesUpfrontPen +
        noHelper.tinasUpfrontPen,
      1
    );

    // Excel 3-zones preset conversion
    const excelPreset = createLockers257ExcelPreset(cfg, noHelper, 35);
    expect(excelPreset.products).toHaveLength(1);
    expect(excelPreset.products[0].qty).toBe(30);
    expect(excelPreset.products[0].materials.length).toBe(4);
  });
});
