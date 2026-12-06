export type ClimateZone = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type SpaceUsage =
  | 'garage'
  | 'workshop'
  | 'bedroom'
  | 'living'
  | 'basement'
  | 'sunroom'
  | 'office'
  | 'bonus-room'
  | 'whole-house'
  | 'server-room';

export type FloorType = 'slab_on_grade' | 'conditioned_below' | 'unconditioned_basement';

export type InsulationGrade = 'excellent' | 'average' | 'poor' | 'uninsulated';

export type SunExposure = 'low' | 'moderate' | 'high';

export type ManualSStatus =
  | 'optimal'
  | 'heating-governed-turndown'
  | 'oversized-latent-risk'
  | 'exceeds-max-tier';

export type HvacCapacityUnit = 'btu' | 'tons' | 'mbh' | 'kw';

export interface NominalTierSpec {
  maxGoverningBtu: number;
  nominalBtu: number;
  nominalTons: number;
  minTurndownBtu: number;
  peakOutputBtu: number;
  voltageSpec: string;
  breakerSpec: string;
  wireAwgSpec: string;
  refSeer2: number;
  refHspf2: number;
}

export const CLIMATE_ZONE_DATA: Record<
  ClimateZone,
  {
    zone: ClimateZone;
    name: string;
    ieccCode: string;
    summerDesignTempF: number;
    winterDesignTempF: number;
    coolMultiplier: number;
    heatMultiplier: number;
    recommendedTech: string;
  }
> = {
  1: { zone: 1, name: 'Zone 1 (Very Hot / Humid)', ieccCode: 'IECC 1A', summerDesignTempF: 92, winterDesignTempF: 47, coolMultiplier: 1.24, heatMultiplier: 0.55, recommendedTech: 'High-SEER2 Variable-Speed Inverter with Dry Mode' },
  2: { zone: 2, name: 'Zone 2 (Hot Humid / Dry)', ieccCode: 'IECC 2A / 2B', summerDesignTempF: 101, winterDesignTempF: 31, coolMultiplier: 1.2, heatMultiplier: 0.72, recommendedTech: 'High-EER2 Inverter (12.5+ EER2 @ 95F)' },
  3: { zone: 3, name: 'Zone 3 (Warm Mixed / Marine)', ieccCode: 'IECC 3A / 3B / 3C', summerDesignTempF: 95, winterDesignTempF: 22, coolMultiplier: 1.08, heatMultiplier: 0.9, recommendedTech: 'Standard 20+ SEER2 / 10.0+ HSPF2 Heat Pump' },
  4: { zone: 4, name: 'Zone 4 (Mixed Temperate)', ieccCode: 'IECC 4A / 4B / 4C', summerDesignTempF: 90, winterDesignTempF: 14, coolMultiplier: 1.0, heatMultiplier: 1.05, recommendedTech: 'Low-Ambient Heat Pump Rated to -5F' },
  5: { zone: 5, name: 'Zone 5 (Cool / Cold Winter)', ieccCode: 'IECC 5A / 5B', summerDesignTempF: 88, winterDesignTempF: 2, coolMultiplier: 0.92, heatMultiplier: 1.22, recommendedTech: 'Cold-Climate Heat Pump (100% Output @ +5F)' },
  6: { zone: 6, name: 'Zone 6 (Cold Northern)', ieccCode: 'IECC 6A / 6B', summerDesignTempF: 85, winterDesignTempF: -11, coolMultiplier: 0.86, heatMultiplier: 1.38, recommendedTech: 'Hyper-Heat / Arctic Inverter Rated to -22F' },
  7: { zone: 7, name: 'Zone 7 (Very Cold / Subarctic)', ieccCode: 'IECC 7', summerDesignTempF: 82, winterDesignTempF: -21, coolMultiplier: 0.82, heatMultiplier: 1.52, recommendedTech: 'CEE Tier 2 Cold-Climate Hyper-Heat (-22F to -30F)' }
};

export const SPACE_USAGE_FACTORS: Record<
  SpaceUsage,
  { label: string; envelopeFactor: number; internalGainBtu: number; shrTarget: number }
> = {
  garage: { label: 'Garage (Attached / Detached)', envelopeFactor: 1.34, internalGainBtu: 1400, shrTarget: 0.79 },
  workshop: { label: 'Workshop / Pole Barn / Metal Shop', envelopeFactor: 1.46, internalGainBtu: 2400, shrTarget: 0.81 },
  bedroom: { label: 'Primary Bedroom / Guest Suite', envelopeFactor: 0.92, internalGainBtu: 800, shrTarget: 0.76 },
  living: { label: 'Living Room / Great Room / Open Loft', envelopeFactor: 1.02, internalGainBtu: 1600, shrTarget: 0.77 },
  basement: { label: 'Finished / Unfinished Basement', envelopeFactor: 0.82, internalGainBtu: 900, shrTarget: 0.71 },
  sunroom: { label: 'Sunroom / 3-Season Room / ADU', envelopeFactor: 1.58, internalGainBtu: 1100, shrTarget: 0.83 },
  office: { label: 'Home Office / Studio / Shed', envelopeFactor: 0.96, internalGainBtu: 1350, shrTarget: 0.78 },
  'bonus-room': { label: 'Bonus Room Over Garage (FROG) / Attic', envelopeFactor: 1.28, internalGainBtu: 1100, shrTarget: 0.78 },
  'whole-house': { label: 'Whole-House Residential Envelope', envelopeFactor: 1.0, internalGainBtu: 3200, shrTarget: 0.75 },
  'server-room': { label: 'IT Closet / Home Lab / Grow Room', envelopeFactor: 1.4, internalGainBtu: 4200, shrTarget: 0.9 }
};

export const FLOOR_TYPE_FACTORS: Record<FloorType, { label: string; slabMultiplier: number }> = {
  slab_on_grade: { label: 'Slab-on-Grade / Foundation Edge (x0.45 exterior share)', slabMultiplier: 1.0 },
  conditioned_below: { label: 'Conditioned Space Below / Upper Floor (0 Slab Edge)', slabMultiplier: 0 },
  unconditioned_basement: { label: 'Over Unconditioned Basement / Vented Crawlspace', slabMultiplier: 0.55 }
};

export const INSULATION_FACTORS: Record<InsulationGrade, { label: string; multiplier: number }> = {
  excellent: { label: 'Well Insulated (R-21 Walls / R-49 Roof / Low-E)', multiplier: 0.84 },
  average: { label: 'Average Code (R-13 to R-15 Walls / R-30 Ceiling)', multiplier: 1.05 },
  poor: { label: 'Poor / Older (R-7 Walls / Drafty Envelope)', multiplier: 1.36 },
  uninsulated: { label: 'Uninsulated Shell (Exposed Studs / Raw Envelope)', multiplier: 1.68 }
};

export const SUN_EXPOSURE_FACTORS: Record<SunExposure, { label: string; solarGainBtu: number; multiplier: number }> = {
  low: { label: 'North / Shaded / Minimal Glass', solarGainBtu: 650, multiplier: 0.94 },
  moderate: { label: 'East / West Standard Windows', solarGainBtu: 1450, multiplier: 1.0 },
  high: { label: 'South / West Direct Sun or Skylights', solarGainBtu: 2850, multiplier: 1.12 }
};

export const NOMINAL_TIERS: readonly NominalTierSpec[] = [
  { maxGoverningBtu: 9000, nominalBtu: 9000, nominalTons: 0.75, minTurndownBtu: 3100, peakOutputBtu: 10900, voltageSpec: '115V or 208/230V', breakerSpec: '15A Circuit Breaker', wireAwgSpec: '14/2 AWG Cu (75C)', refSeer2: 22.5, refHspf2: 10.8 },
  { maxGoverningBtu: 12000, nominalBtu: 12000, nominalTons: 1.0, minTurndownBtu: 3300, peakOutputBtu: 13800, voltageSpec: '115V or 208/230V', breakerSpec: '15A Double-Pole (230V) or 20A (115V)', wireAwgSpec: '14/2 AWG (230V) / 12/2 AWG (115V)', refSeer2: 22.5, refHspf2: 10.8 },
  { maxGoverningBtu: 18000, nominalBtu: 18000, nominalTons: 1.5, minTurndownBtu: 4800, peakOutputBtu: 21200, voltageSpec: '208/230V Single-Phase', breakerSpec: '20A Double-Pole Breaker', wireAwgSpec: '12/2 AWG Copper Whip', refSeer2: 20.5, refHspf2: 10.0 },
  { maxGoverningBtu: 24000, nominalBtu: 24000, nominalTons: 2.0, minTurndownBtu: 6200, peakOutputBtu: 27800, voltageSpec: '208/230V Single-Phase', breakerSpec: '25A Double-Pole Breaker', wireAwgSpec: '10/2 AWG Copper Whip', refSeer2: 20.5, refHspf2: 10.0 },
  { maxGoverningBtu: 30000, nominalBtu: 30000, nominalTons: 2.5, minTurndownBtu: 7800, peakOutputBtu: 33600, voltageSpec: '208/230V Single-Phase', breakerSpec: '30A Double-Pole Breaker', wireAwgSpec: '10/2 AWG Copper Whip', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 36000, nominalBtu: 36000, nominalTons: 3.0, minTurndownBtu: 9400, peakOutputBtu: 40800, voltageSpec: '208/230V Single-Phase', breakerSpec: '35A / 40A Double-Pole Breaker', wireAwgSpec: '8/2 AWG Copper Whip', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 42000, nominalBtu: 42000, nominalTons: 3.5, minTurndownBtu: 10800, peakOutputBtu: 47000, voltageSpec: '208/230V Single-Phase', breakerSpec: '40A / 45A Double-Pole Breaker', wireAwgSpec: '8/2 THHN (75C) or 6/2 NM-B', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 48000, nominalBtu: 48000, nominalTons: 4.0, minTurndownBtu: 12000, peakOutputBtu: 54000, voltageSpec: '208/230V Single-Phase', breakerSpec: '45A / 50A Double-Pole Breaker', wireAwgSpec: '6/2 NM-B (55A @ 60C) or #6 Cu THHN (75C)', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 60000, nominalBtu: 60000, nominalTons: 5.0, minTurndownBtu: 15000, peakOutputBtu: 64500, voltageSpec: '208/230V Single-Phase', breakerSpec: '60A Double-Pole Breaker', wireAwgSpec: '#6 AWG Cu THHN (75C) or 4/2 NM-B (60C)', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 72000, nominalBtu: 72000, nominalTons: 6.0, minTurndownBtu: 18800, peakOutputBtu: 81600, voltageSpec: '208/230V Dual-Circuit', breakerSpec: 'Dual 35A Double-Pole Breakers', wireAwgSpec: 'Dual 8/2 AWG Copper Whips', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 96000, nominalBtu: 96000, nominalTons: 8.0, minTurndownBtu: 24000, peakOutputBtu: 108000, voltageSpec: '208/230V Dual-Circuit', breakerSpec: 'Dual 45A Double-Pole Breakers', wireAwgSpec: 'Dual 6/2 NM-B (55A @ 60C) or #6 Cu THHN (75C)', refSeer2: 18.5, refHspf2: 9.2 },
  { maxGoverningBtu: 120000, nominalBtu: 120000, nominalTons: 10.0, minTurndownBtu: 30000, peakOutputBtu: 129000, voltageSpec: '208/230V Dual-Circuit', breakerSpec: 'Dual 60A Double-Pole Breakers', wireAwgSpec: 'Dual #6 AWG Cu THHN (75C) or Dual 4/2 NM-B', refSeer2: 18.5, refHspf2: 9.2 }
];

export const MAX_NOMINAL_TIER: NominalTierSpec = {
  maxGoverningBtu: Infinity,
  nominalBtu: 144000,
  nominalTons: 12.0,
  minTurndownBtu: 36000,
  peakOutputBtu: 154000,
  voltageSpec: '208/230V Multi-Circuit',
  breakerSpec: 'Triple 50A Double-Pole Breakers',
  wireAwgSpec: 'Triple 6/2 NM-B (55A @ 60C) or #6 Cu THHN (75C)',
  refSeer2: 18.5,
  refHspf2: 9.2
};

export const SLAB_BASE_BY_USAGE: Record<SpaceUsage, number> = {
  garage: 48,
  workshop: 48,
  bedroom: 28,
  living: 28,
  basement: 28,
  sunroom: 28,
  office: 28,
  'bonus-room': 28,
  'whole-house': 28,
  'server-room': 28
};
