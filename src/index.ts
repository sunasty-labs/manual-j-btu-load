import {
  CLIMATE_ZONE_DATA,
  FLOOR_TYPE_FACTORS,
  INSULATION_FACTORS,
  MAX_NOMINAL_TIER,
  NOMINAL_TIERS,
  SLAB_BASE_BY_USAGE,
  SPACE_USAGE_FACTORS,
  SUN_EXPOSURE_FACTORS,
  type ClimateZone,
  type FloorType,
  type HvacCapacityUnit,
  type InsulationGrade,
  type ManualSStatus,
  type NominalTierSpec,
  type SpaceUsage,
  type SunExposure
} from './data.js';

export * from './data.js';

export const BTU_PER_TON = 12_000;
export const BTU_PER_MBH = 1_000;
export const BTU_PER_KW = 3_412.141633;

const CONDITIONED_BELOW_USAGES = new Set<SpaceUsage>([
  'bedroom',
  'office',
  'bonus-room',
  'server-room'
]);

const UNIT_TO_BTU_FACTOR: Record<HvacCapacityUnit, number> = {
  btu: 1,
  tons: BTU_PER_TON,
  mbh: BTU_PER_MBH,
  kw: BTU_PER_KW
};

const DEFAULT_CAPACITY_BY_UNIT: Record<HvacCapacityUnit, number> = {
  btu: 36_000,
  tons: 3,
  mbh: 36,
  kw: 10.55
};

export interface ThermalLoadInput {
  lengthFt: number;
  widthFt: number;
  sqFt?: number;
  ceilingFt: number;
  usage: SpaceUsage;
  floorType?: FloorType;
  insulation: InsulationGrade;
  sunExposure: SunExposure;
  climateZone: ClimateZone;
}

export interface ThermalCalculationResult {
  sqft: number;
  volumeCuFt: number;
  perimeterFt: number;
  floorType: FloorType;
  floorLabel: string;
  coolingSensibleBtu: number;
  coolingLatentBtu: number;
  coolingTotalBtu: number;
  coolingBtusPerSqFt: number;
  heatingEnvelopeBtu: number;
  heatingSlabPerimeterBtu: number;
  heatingSlabWeightedBtu: number;
  heatingTotalBtu: number;
  heatingBtusPerSqFt: number;
  governingLoadBtu: number;
  governingMode: 'Cooling' | 'Heating';
  nominalBtu: number;
  nominalTons: number;
  airflowCfm: number;
  minTurndownBtu: number;
  peakOutputBtu: number;
  coolingWatts: number;
  heatingWatts: number;
  voltageSpec: string;
  breakerSpec: string;
  wireAwgSpec: string;
  shr: number;
  summerMonthlyCostUsd: number;
  winterMonthlyCostUsd: number;
  coolingSizingRatioPct: number;
  manualSLimitPct: number;
  manualSStatus: ManualSStatus;
  manualSNote: string;
}

export interface HvacCapacityConversion {
  inputValue: number;
  inputUnit: HvacCapacityUnit;
  btuPerHr: number;
  tons: number;
  mbh: number;
  thermalKw: number;
  eer2: number;
  cop: number;
  cfmPerTon: number;
  airflowCfm: number;
  estElectricalKw: number;
  estRunningAmps230V: number;
  matchedTier: NominalTierSpec;
}

export function clampPositive(raw: number | undefined, fallback: number, min: number, max: number): number {
  if (raw === undefined || !Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export function defaultFloorType(usage: SpaceUsage): FloorType {
  return CONDITIONED_BELOW_USAGES.has(usage) ? 'conditioned_below' : 'slab_on_grade';
}

export function resolveNominalTier(governingLoadBtu: number): NominalTierSpec {
  const safeLoad = Number.isFinite(governingLoadBtu) && governingLoadBtu > 0 ? governingLoadBtu : 0;
  return NOMINAL_TIERS.find((tier) => safeLoad <= tier.maxGoverningBtu) ?? MAX_NOMINAL_TIER;
}

export function evaluateManualS(
  coolingTotalBtu: number,
  governingLoadBtu: number,
  tier: NominalTierSpec,
  climateZone: ClimateZone
): { coolingSizingRatioPct: number; manualSLimitPct: number; manualSStatus: ManualSStatus; manualSNote: string } {
  const coolingSizingRatioPct = Math.round((tier.nominalBtu / coolingTotalBtu) * 100);
  const manualSLimitPct = climateZone <= 3 ? 115 : 125;

  if (governingLoadBtu > tier.nominalBtu) {
    return {
      coolingSizingRatioPct,
      manualSLimitPct,
      manualSStatus: 'exceeds-max-tier',
      manualSNote: `Exceeds 12-Ton (${tier.nominalBtu.toLocaleString('en-US')} BTU/hr) residential/light-commercial tier.`
    };
  }
  const minFloorText = tier.minTurndownBtu.toLocaleString('en-US');
  if (coolingSizingRatioPct <= manualSLimitPct) {
    return {
      coolingSizingRatioPct,
      manualSLimitPct,
      manualSStatus: 'optimal',
      manualSNote: `ACCA Manual S optimal (${coolingSizingRatioPct}% of cooling load <= ${manualSLimitPct}% Zone ${climateZone} limit; modulates to ${minFloorText} BTU/hr).`
    };
  }
  if (tier.minTurndownBtu <= coolingTotalBtu * 0.6) {
    return {
      coolingSizingRatioPct,
      manualSLimitPct,
      manualSStatus: 'heating-governed-turndown',
      manualSNote: `Heating-governed inverter sizing (${coolingSizingRatioPct}% > ${manualSLimitPct}% Zone ${climateZone} cooling cap): modulates to ${minFloorText} BTU/hr.`
    };
  }
  return {
    coolingSizingRatioPct,
    manualSLimitPct,
    manualSStatus: 'oversized-latent-risk',
    manualSNote: `ACCA Manual S latent warning (${coolingSizingRatioPct}% > ${manualSLimitPct}% Zone ${climateZone} cooling cap): minimum floor (${minFloorText} BTU/hr) exceeds 60% of summer load.`
  };
}

function normalizeThermalInputs(params: ThermalLoadInput) {
  const lengthFt = clampPositive(params.lengthFt, 24, 6, 500);
  const widthFt = clampPositive(params.widthFt, 24, 6, 500);
  const ceilingFt = clampPositive(params.ceilingFt, 8, 6, 30);
  const rawSqFt = params.sqFt !== undefined
    ? clampPositive(params.sqFt, lengthFt * widthFt, 80, 250_000)
    : lengthFt * widthFt;
  const sqft = Math.max(80, Math.round(rawSqFt));
  const floorType = params.floorType ?? defaultFloorType(params.usage);
  return { lengthFt, widthFt, ceilingFt, sqft, floorType };
}

/**
 * Estimates ACCA Manual J cooling and heating loads, ACCA Manual S nominal tonnage tier,
 * nominal airflow (400 CFM/ton), and NEC Article 440 circuit sizing.
 */
export function calculateThermalLoad(params: ThermalLoadInput): ThermalCalculationResult {
  const { lengthFt, widthFt, ceilingFt, sqft, floorType } = normalizeThermalInputs(params);
  const volumeCuFt = Math.round(sqft * ceilingFt);
  const perimeterFt = Math.round(2 * (lengthFt + widthFt));
  const floorInfo = FLOOR_TYPE_FACTORS[floorType];
  const heightFactor = Number((1 + (ceilingFt - 8) * 0.065).toFixed(2));
  const spaceInfo = SPACE_USAGE_FACTORS[params.usage];
  const insulInfo = INSULATION_FACTORS[params.insulation];
  const sunInfo = SUN_EXPOSURE_FACTORS[params.sunExposure];
  const climateInfo = CLIMATE_ZONE_DATA[params.climateZone];

  const rawCooling =
    sqft * 20 * heightFactor * spaceInfo.envelopeFactor * insulInfo.multiplier * climateInfo.coolMultiplier * sunInfo.multiplier +
    sunInfo.solarGainBtu +
    spaceInfo.internalGainBtu;
  const coolingTotalBtu = Math.round(rawCooling / 50) * 50;
  const coolingSensibleBtu = Math.round((coolingTotalBtu * spaceInfo.shrTarget) / 10) * 10;

  const slabLossPerLinearFt = SLAB_BASE_BY_USAGE[params.usage] * insulInfo.multiplier * floorInfo.slabMultiplier;
  const heatingSlabPerimeterBtu =
    floorInfo.slabMultiplier === 0
      ? 0
      : Math.round((perimeterFt * slabLossPerLinearFt * climateInfo.heatMultiplier) / 10) * 10;
  const heatingSlabWeightedBtu = Math.round(heatingSlabPerimeterBtu * 0.45);

  const rawHeatingEnvelope = sqft * 21.5 * heightFactor * spaceInfo.envelopeFactor * insulInfo.multiplier * climateInfo.heatMultiplier;
  const heatingEnvelopeBtu = Math.round(rawHeatingEnvelope / 10) * 10;
  const heatingTotalBtu = Math.round((heatingEnvelopeBtu + heatingSlabPerimeterBtu * 0.45) / 50) * 50;

  const governingLoadBtu = Math.max(coolingTotalBtu, heatingTotalBtu);
  const tier = resolveNominalTier(governingLoadBtu);
  const manualS = evaluateManualS(coolingTotalBtu, governingLoadBtu, tier, params.climateZone);
  const coolingWatts = Math.round(coolingTotalBtu / (tier.refSeer2 * 0.62));
  const heatingWatts = Math.round(heatingTotalBtu / (tier.refHspf2 * 1.05));

  return {
    sqft,
    volumeCuFt,
    perimeterFt,
    floorType,
    floorLabel: floorInfo.label,
    coolingSensibleBtu,
    coolingLatentBtu: coolingTotalBtu - coolingSensibleBtu,
    coolingTotalBtu,
    coolingBtusPerSqFt: Number((coolingTotalBtu / sqft).toFixed(1)),
    heatingEnvelopeBtu,
    heatingSlabPerimeterBtu,
    heatingSlabWeightedBtu,
    heatingTotalBtu,
    heatingBtusPerSqFt: Number((heatingTotalBtu / sqft).toFixed(1)),
    governingLoadBtu,
    governingMode: heatingTotalBtu >= coolingTotalBtu ? 'Heating' : 'Cooling',
    nominalBtu: tier.nominalBtu,
    nominalTons: tier.nominalTons,
    airflowCfm: Math.round(tier.nominalTons * 400),
    minTurndownBtu: tier.minTurndownBtu,
    peakOutputBtu: tier.peakOutputBtu,
    coolingWatts,
    heatingWatts,
    voltageSpec: tier.voltageSpec,
    breakerSpec: tier.breakerSpec,
    wireAwgSpec: tier.wireAwgSpec,
    shr: spaceInfo.shrTarget,
    summerMonthlyCostUsd: Math.max(12, Math.round((coolingWatts / 1000) * 6.5 * 30 * 0.16)),
    winterMonthlyCostUsd: Math.max(16, Math.round((heatingWatts / 1000) * 7.5 * 30 * 0.16)),
    ...manualS
  };
}

export function toBtuPerHr(value: number, unit: HvacCapacityUnit): number {
  return value * UNIT_TO_BTU_FACTOR[unit];
}

/**
 * Converts HVAC capacity across BTU/hr, Tons, MBH, and thermal kW, computing
 * design CFM airflow, COP, electrical kW, estimated 230V running amps (NEC 440), and AHRI tier.
 */
export function convertHvacCapacity(
  rawValue: number,
  unit: HvacCapacityUnit,
  rawEer2 = 12,
  rawCfmPerTon = 400
): HvacCapacityConversion {
  const inputValue = clampPositive(rawValue, DEFAULT_CAPACITY_BY_UNIT[unit], 0.01, 2_000_000);
  const eer2 = clampPositive(rawEer2, 12, 7, 28);
  const cfmPerTon = clampPositive(rawCfmPerTon, 400, 300, 475);

  const btuPerHr = Math.round(toBtuPerHr(inputValue, unit));
  const tons = Number((btuPerHr / BTU_PER_TON).toFixed(2));
  const mbh = Number((btuPerHr / BTU_PER_MBH).toFixed(2));
  const thermalKw = Number((btuPerHr / BTU_PER_KW).toFixed(2));
  const airflowCfm = Math.round((btuPerHr / BTU_PER_TON) * cfmPerTon);
  const estElectricalKw = Number((btuPerHr / (eer2 * 1000)).toFixed(2));
  const estRunningAmps230V = Number((btuPerHr / (eer2 * 230)).toFixed(1));
  const cop = Number((eer2 / 3.412141633).toFixed(2));

  return {
    inputValue,
    inputUnit: unit,
    btuPerHr,
    tons,
    mbh,
    thermalKw,
    eer2,
    cop,
    cfmPerTon,
    airflowCfm,
    estElectricalKw,
    estRunningAmps230V,
    matchedTier: resolveNominalTier(btuPerHr)
  };
}
