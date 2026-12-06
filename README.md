# manual-j-btu-load

Zero-dependency TypeScript library for **ACCA Manual J** cooling and heating BTU load estimation, **ACCA Manual S** nominal HVAC tonnage selection, **CFM airflow** sizing, **EER2 / COP** conversion, and **NEC Article 440** electrical circuit helpers across **IECC Climate Zones 1 through 7**.

Live interactive Manual J load, tonnage, and mini-split calculators maintained by **Ulysan**:
- Manual J & Mini-Split BTU Calculator: [BTULoad.com](https://btuload.com/)
- Free embeddable iframe widget: [BTULoad Embed Widget](https://btuload.com/embed/)

## Installation

```bash
npm install manual-j-btu-load
```

## Quick Start

```ts
import { calculateThermalLoad, convertHvacCapacity } from 'manual-j-btu-load';

// 24x24 garage (576 sq ft) in IECC Climate Zone 6
const load = calculateThermalLoad({
  lengthFt: 24,
  widthFt: 24,
  ceilingFt: 9,
  usage: 'garage',
  insulation: 'average',
  sunExposure: 'moderate',
  climateZone: 6
});

console.log({
  coolingBtu: load.coolingTotalBtu,
  heatingBtu: load.heatingTotalBtu,
  nominalTons: load.nominalTons,
  airflowCfm: load.airflowCfm,
  breakerSpec: load.breakerSpec,
  manualSStatus: load.manualSStatus
});

// Convert 2.0 Tons at 12 EER2 and 400 CFM/ton
const conv = convertHvacCapacity(2.0, 'tons', 12, 400);
console.log(conv.btuPerHr, conv.airflowCfm, conv.estRunningAmps230V);
```

## API

- `calculateThermalLoad(params: ThermalLoadInput): ThermalCalculationResult`: Estimates sensible/latent cooling load, envelope/slab heating load, nominal tonnage tier, CFM airflow, Manual S status, and NEC 440 breaker/wire specs.
- `convertHvacCapacity(rawValue, unit, rawEer2?, rawCfmPerTon?)`: Converts between `btu`, `tons`, `mbh`, and `kw` with CFM, COP, electrical kW, and 230V running amps.
- `evaluateManualS(coolingTotalBtu, governingLoadBtu, tier, climateZone)`: ACCA Manual S cooling limit and inverter turndown check.
- `resolveNominalTier(governingLoadBtu)`: Maps governing BTU/hr load to AHRI 210/240 nominal tier specs (0.75 to 12.0 tons).
- `defaultFloorType(usage)` / `clampPositive(raw, fallback, min, max)` / `toBtuPerHr(value, unit)`.
- Tables: `CLIMATE_ZONE_DATA`, `SPACE_USAGE_FACTORS`, `FLOOR_TYPE_FACTORS`, `INSULATION_FACTORS`, `SUN_EXPOSURE_FACTORS`, `NOMINAL_TIERS`.

## License

MIT License. Maintained by **Ulysan** ([https://btuload.com/](https://btuload.com/)).
