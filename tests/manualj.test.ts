import { describe, expect, it } from 'vitest';
import {
  BTU_PER_TON,
  MAX_NOMINAL_TIER,
  NOMINAL_TIERS,
  calculateThermalLoad,
  clampPositive,
  convertHvacCapacity,
  defaultFloorType,
  evaluateManualS,
  resolveNominalTier,
  toBtuPerHr
} from '../src/index.js';

describe('ACCA Manual J load, tonnage, CFM, EER2, and NEC 440 sizing', () => {
  it('computes heating-governed Zone 6 garage load with slab perimeter loss', () => {
    const res = calculateThermalLoad({
      lengthFt: 24,
      widthFt: 24,
      ceilingFt: 9,
      usage: 'garage',
      insulation: 'average',
      sunExposure: 'moderate',
      climateZone: 6
    });

    expect(res.sqft).toBe(576);
    expect(res.floorType).toBe('slab_on_grade');
    expect(res.heatingSlabPerimeterBtu).toBeGreaterThan(0);
    expect(res.governingMode).toBe('Heating');
    expect(res.nominalTons).toBeGreaterThanOrEqual(2.0);
    expect(res.airflowCfm).toBe(Math.round(res.nominalTons * 400));
    expect(res.breakerSpec).toContain('Breaker');
  });

  it('computes cooling-governed Zone 2 upper bedroom with conditioned_below floor', () => {
    const res = calculateThermalLoad({
      lengthFt: 22,
      widthFt: 20,
      sqFt: 440,
      ceilingFt: 8,
      usage: 'bedroom',
      insulation: 'excellent',
      sunExposure: 'moderate',
      climateZone: 2
    });

    expect(res.floorType).toBe('conditioned_below');
    expect(res.heatingSlabPerimeterBtu).toBe(0);
    expect(res.governingMode).toBe('Cooling');
    expect(res.manualSStatus).toBe('optimal');
  });

  it('evaluates all four Manual S sizing statuses and clampPositive edge cases', () => {
    expect(clampPositive(undefined, 10, 1, 100)).toBe(10);
    expect(clampPositive(-5, 10, 1, 100)).toBe(10);
    expect(clampPositive(500, 10, 1, 100)).toBe(100);
    expect(defaultFloorType('bedroom')).toBe('conditioned_below');
    expect(defaultFloorType('garage')).toBe('slab_on_grade');
    expect(resolveNominalTier(-10)).toEqual(NOMINAL_TIERS[0]);
    expect(resolveNominalTier(200_000)).toEqual(MAX_NOMINAL_TIER);

    const tier3t = NOMINAL_TIERS[5]; // 36000 BTU, minTurndown 9400
    expect(evaluateManualS(34_000, 34_000, tier3t, 2).manualSStatus).toBe('optimal');
    expect(evaluateManualS(18_000, 35_000, tier3t, 6).manualSStatus).toBe('heating-governed-turndown');
    expect(evaluateManualS(10_000, 35_000, tier3t, 2).manualSStatus).toBe('oversized-latent-risk');
    expect(evaluateManualS(100_000, 160_000, MAX_NOMINAL_TIER, 4).manualSStatus).toBe('exceeds-max-tier');
  });

  it('converts BTU/hr, tons, MBH, and thermal kW with CFM airflow and NEC 440 running amps', () => {
    expect(toBtuPerHr(3, 'tons')).toBe(3 * BTU_PER_TON);

    const fromTons = convertHvacCapacity(2.0, 'tons', 12, 400);
    expect(fromTons.btuPerHr).toBe(24_000);
    expect(fromTons.mbh).toBe(24);
    expect(fromTons.airflowCfm).toBe(800);
    expect(fromTons.estElectricalKw).toBe(2);
    expect(fromTons.estRunningAmps230V).toBe(8.7);
    expect(fromTons.cop).toBe(3.52);
    expect(fromTons.matchedTier.nominalTons).toBe(2.0);

    const fromKw = convertHvacCapacity(10.55, 'kw');
    expect(fromKw.btuPerHr).toBe(35_998);

    const fromMbh = convertHvacCapacity(18, 'mbh');
    expect(fromMbh.btuPerHr).toBe(18_000);

    const fromDefault = convertHvacCapacity(-1, 'btu');
    expect(fromDefault.btuPerHr).toBe(36_000);
  });
});
