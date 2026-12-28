import {
  Crop,
  CropGrowthStage,
  Farm,
  FrostHourlyRiskPoint,
  FrostReport,
  FrostRiskLevel,
  FrostThresholdRef,
  WeatherForecast,
} from '../types/index';
import { createId } from '../utils/security';

interface CropThresholdConfig {
  cropLabel: string;
  baseYellowC: number;
  baseRedC: number;
  sensitiveStages: CropGrowthStage[];
  sensitiveBonusC: number;
  tolerantStages: CropGrowthStage[];
  tolerantOffsetC: number;
  sourceReference: string;
  steps: string[];
}

const CROP_THRESHOLDS: Record<string, CropThresholdConfig> = {
  tomato: {
    cropLabel: 'Tomato',
    baseYellowC: 7.0,
    baseRedC: 3.0,
    sensitiveStages: ['flowering', 'fruiting', 'germination'],
    sensitiveBonusC: 2.0,
    tolerantStages: ['maturity'],
    tolerantOffsetC: 0,
    sourceReference: 'FAO / ICAR Solanaceae chilling-injury guidance (chilling starts below ~7–9°C; tissue frost near 0–2°C).',
    steps: [
      'Provide light evening irrigation around root zones to retain ground warmth through radiative cooling.',
      'Cover nursery beds or low rows with breathable shade net, agro-cloth, or dry straw mulch before sunset.',
      'Avoid nitrogen top-dressing right before a cold wave, as tender new shoots suffer heavier injury.',
      'Remove temporary covers after sunrise once ambient air warms above 8°C to prevent condensation fungal stress.',
    ],
  },
  potato: {
    cropLabel: 'Potato',
    baseYellowC: 4.5,
    baseRedC: 1.5,
    sensitiveStages: ['germination', 'vegetative', 'flowering'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['maturity'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-Central Potato Research Institute (CPRI) frost advisory thresholds for North Indian rabi belt.',
    steps: [
      'Apply light furrow irrigation in the evening when calm, clear nights are forecast near or below 4°C.',
      'Maintain earthing-up ridge height to buffer developing tubers from cold surface air.',
      'Check low-lying field depressions first at dawn, where cold air pools earliest.',
      'Consult your local KVK before applying any protective foliar nutrient sprays.',
    ],
  },
  mustard: {
    cropLabel: 'Mustard',
    baseYellowC: 4.0,
    baseRedC: 1.0,
    sensitiveStages: ['flowering', 'fruiting'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['vegetative', 'sowing'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-DRMR & IMD Agromet Advisory frost sensitivity guide for flowering mustard.',
    steps: [
      'Irrigate lightly prior to predicted cold-wave nights, particularly during flowering and siliqua (pod) formation.',
      'Use windbreaks or dry crop-residue smoke bundles on the windward boundary only where permitted by local air-quality rules.',
      'Inspect flower buds and young pods the morning after a clear cold night for translucent or blackened damage.',
    ],
  },
  wheat: {
    cropLabel: 'Wheat',
    baseYellowC: 2.5,
    baseRedC: 0.0,
    sensitiveStages: ['flowering', 'grain_filling'],
    sensitiveBonusC: 2.0,
    tolerantStages: ['vegetative', 'germination'],
    tolerantOffsetC: -1.0,
    sourceReference: 'ICAR-IIWBR & FAO frost sensitivity guide (vegetative wheat tolerates near-freezing; heading/flowering is highly vulnerable).',
    steps: [
      'Light protective irrigation ahead of a cold night helps raise canopy micro-climate temperature slightly.',
      'Avoid delaying scheduled winter irrigation if soil moisture is low during booting or earhead emergence.',
      'Monitor spikelets 2–3 days after any sub-2°C episode for bleached tips or sterility.',
    ],
  },
  chickpea: {
    cropLabel: 'Chickpea (Gram)',
    baseYellowC: 4.0,
    baseRedC: 1.0,
    sensitiveStages: ['flowering', 'fruiting'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['vegetative'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-IIPR pulse crop cold-stress & frost management recommendations.',
    steps: [
      'Provide light evening irrigation if dry soil coincides with predicted calm clear-sky nights.',
      'Inspect open flowers and early pods for aborted blooms after cold snaps.',
      'Seek KVK guidance if prolonged cold coincides with grey mold or Ascochyta blight humidity.',
    ],
  },
  pea: {
    cropLabel: 'Pea',
    baseYellowC: 3.5,
    baseRedC: 0.5,
    sensitiveStages: ['flowering', 'fruiting'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['vegetative'],
    tolerantOffsetC: -0.5,
    sourceReference: 'FAO / State Agricultural University cool-season legume thresholds.',
    steps: [
      'Use light surface irrigation in late afternoon during frost advisories.',
      'Keep field bunds clear of dense weeds that block cold air drainage downslope.',
    ],
  },
  grape: {
    cropLabel: 'Grape',
    baseYellowC: 4.5,
    baseRedC: 1.5,
    sensitiveStages: ['germination', 'vegetative', 'flowering'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['maturity'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-NRC for Grapes (Pune) cold-wave canopy protection advisory.',
    steps: [
      'Keep soil moist beneath vines rather than dry and freshly tilled before a cold night to improve heat radiation.',
      'Deploy overhead micro-sprinklers or orchard air-mixing only if trained for frost-protection run-times.',
      'Inspect young tender shoots in low-elevation blocks first thing after sunrise.',
    ],
  },
  onion: {
    cropLabel: 'Onion',
    baseYellowC: 4.0,
    baseRedC: 1.0,
    sensitiveStages: ['sowing', 'germination'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['vegetative', 'maturity'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-DOGR rabi onion cold-stress and nursery protection guidelines.',
    steps: [
      'Cover raised onion nurseries with straw or agro-net overnight when temperatures approach 4–5°C.',
      'Apply light evening irrigation to stabilize root-zone warmth.',
    ],
  },
  sugarcane: {
    cropLabel: 'Sugarcane',
    baseYellowC: 4.5,
    baseRedC: 1.5,
    sensitiveStages: ['germination', 'vegetative'],
    sensitiveBonusC: 1.0,
    tolerantStages: ['maturity'],
    tolerantOffsetC: -0.5,
    sourceReference: 'ICAR-IISR frost injury management for northern Indian sugarcane belts.',
    steps: [
      'Retain trash mulch between rows to reduce ground-heat loss overnight.',
      'Maintain light soil moisture in ratoon and newly planted autumn plots before cold waves.',
    ],
  },
  cotton: {
    cropLabel: 'Cotton',
    baseYellowC: 8.0,
    baseRedC: 4.0,
    sensitiveStages: ['germination', 'flowering', 'fruiting'],
    sensitiveBonusC: 1.5,
    tolerantStages: ['maturity'],
    tolerantOffsetC: -1.0,
    sourceReference: 'FAO / ICAR warm-season crop chilling injury baseline.',
    steps: [
      'Pick mature open bolls ahead of cold foggy spells to preserve lint quality.',
      'Avoid excessive late-season moisture on heavy soils when night temperatures fall rapidly.',
    ],
  },
};

const DEFAULT_THRESHOLD: CropThresholdConfig = {
  cropLabel: 'General Crop',
  baseYellowC: 5.0,
  baseRedC: 2.0,
  sensitiveStages: ['flowering', 'fruiting', 'germination'],
  sensitiveBonusC: 1.0,
  tolerantStages: ['maturity'],
  tolerantOffsetC: 0,
  sourceReference: 'Conservative general radiation-frost guideline (specific crop thresholds not yet registered in local engine).',
  steps: [
    'Use light afternoon/evening irrigation ahead of calm, clear cold nights to raise soil thermal storage.',
    'Cover sensitive young plants or nursery trays with dry mulch or breathable cloth overnight.',
    'Verify crop-specific thresholds with your nearest Krishi Vigyan Kendra (KVK).',
  ],
};

function resolveThreshold(cropName: string, stage: CropGrowthStage): { ref: FrostThresholdRef; steps: string[] } {
  const normalized = cropName.trim().toLowerCase();
  const matchedKey = Object.keys(CROP_THRESHOLDS).find((k) => normalized.includes(k));
  const cfg = matchedKey ? CROP_THRESHOLDS[matchedKey] : DEFAULT_THRESHOLD;

  let adjustment = 0;
  let stageNote = 'Standard growth-stage baseline applied.';
  if (cfg.sensitiveStages.includes(stage)) {
    adjustment = cfg.sensitiveBonusC;
    stageNote = `Heightened sensitivity during ${stage.replace('_', ' ')} stage (+${adjustment.toFixed(1)}°C threshold buffer).`;
  } else if (cfg.tolerantStages.includes(stage)) {
    adjustment = cfg.tolerantOffsetC;
    stageNote = `Relatively higher tolerance during ${stage.replace('_', ' ')} stage (${adjustment.toFixed(1)}°C offset).`;
  }

  return {
    ref: {
      cropKey: matchedKey || 'general',
      cropLabel: matchedKey ? cfg.cropLabel : cropName,
      yellowThresholdC: Number((cfg.baseYellowC + adjustment).toFixed(1)),
      redThresholdC: Number((cfg.baseRedC + adjustment).toFixed(1)),
      stageMultiplierNote: stageNote,
      sourceReference: cfg.sourceReference,
    },
    steps: cfg.steps,
  };
}

export function computeFrostAssessment(params: {
  userId: string;
  farm: Farm;
  crop: Crop;
  growthStage?: CropGrowthStage;
  forecast: WeatherForecast;
}): FrostReport {
  const stage = params.growthStage || params.crop.growthStage;
  const { ref, steps } = resolveThreshold(params.crop.name, stage);

  const next48 = params.forecast.hourly
    .slice(0, 48)
    .filter((h) => h.temperatureC !== null);

  const timeline: FrostHourlyRiskPoint[] = next48.map((h) => {
    const temp = h.temperatureC as number;
    const dew = h.dewPointC;
    const wind = h.windSpeedKmh;
    const cloud = h.cloudCoverPct;
    const rh = h.relativeHumidityPct;

    const calmWind = wind !== null && wind <= 8; // <= ~2.2 m/s
    const clearSky = cloud !== null && cloud <= 30;
    const radiationFrostFactor = calmWind && clearSky && (dew !== null ? dew <= ref.yellowThresholdC + 1.5 : temp <= ref.yellowThresholdC + 1.5);

    // Radiative cooling can depress leaf/canopy temperature ~1–2°C below 2m screen air temperature
    const effectiveCanopyTemp = radiationFrostFactor ? temp - 1.5 : temp;

    let risk: FrostRiskLevel = 'GREEN';
    if (effectiveCanopyTemp <= ref.redThresholdC) {
      risk = 'RED';
    } else if (effectiveCanopyTemp <= ref.yellowThresholdC) {
      risk = 'YELLOW';
    }

    return {
      time: h.time,
      temperatureC: temp,
      dewPointC: dew,
      windSpeedKmh: wind,
      cloudCoverPct: cloud,
      humidityPct: rh,
      risk,
      radiationFrostFactor,
    };
  });

  const redHours = timeline.filter((t) => t.risk === 'RED');
  const yellowHours = timeline.filter((t) => t.risk === 'YELLOW');
  const dangerHours = [...redHours, ...yellowHours].sort((a, b) => a.time.localeCompare(b.time));

  const riskLevel: FrostRiskLevel =
    redHours.length > 0 ? 'RED' : yellowHours.length > 0 ? 'YELLOW' : 'GREEN';

  let lowestPoint: FrostHourlyRiskPoint | null = null;
  for (const pt of timeline) {
    if (!lowestPoint || pt.temperatureC < lowestPoint.temperatureC) {
      lowestPoint = pt;
    }
  }

  const coldSample = timeline
    .slice()
    .sort((a, b) => a.temperatureC - b.temperatureC)
    .slice(0, Math.min(6, timeline.length));

  const avg = (vals: Array<number | null>): number | null => {
    const valid = vals.filter((v): v is number => v !== null);
    if (valid.length === 0) return null;
    return Number((valid.reduce((s, v) => s + v, 0) / valid.length).toFixed(1));
  };

  const avgWind = avg(coldSample.map((c) => c.windSpeedKmh));
  const avgCloud = avg(coldSample.map((c) => c.cloudCoverPct));
  const avgHumidity = avg(coldSample.map((c) => c.humidityPct));
  const minDew = timeline
    .map((t) => t.dewPointC)
    .filter((v): v is number => v !== null)
    .reduce<number | null>((acc, v) => (acc === null || v < acc ? v : acc), null);

  const dewPointDepression =
    lowestPoint && lowestPoint.dewPointC !== null
      ? Number((lowestPoint.temperatureC - lowestPoint.dewPointC).toFixed(1))
      : null;

  const reasons: string[] = [];
  if (lowestPoint) {
    reasons.push(
      `Minimum 2m forecast temperature is ${lowestPoint.temperatureC.toFixed(1)}°C at ${lowestPoint.time.replace('T', ' ')}.`
    );
  }
  if (riskLevel === 'RED') {
    reasons.push(
      `${redHours.length} hour(s) cross the high-risk threshold (${ref.redThresholdC}°C) for ${ref.cropLabel} at ${stage.replace('_', ' ')} stage.`
    );
  } else if (riskLevel === 'YELLOW') {
    reasons.push(
      `${yellowHours.length} hour(s) fall within the attention threshold (${ref.yellowThresholdC}°C) for ${ref.cropLabel} at ${stage.replace('_', ' ')} stage.`
    );
  } else {
    reasons.push(
      `All next 48 forecast hours stay above the ${ref.yellowThresholdC}°C attention threshold for ${ref.cropLabel}.`
    );
  }

  const radiationHoursCount = timeline.filter((t) => t.radiationFrostFactor).length;
  if (radiationHoursCount > 0) {
    reasons.push(
      `Calm winds and clear skies create radiative cooling potential during ${radiationHoursCount} hour(s), which can make leaf surfaces 1–2°C colder than screen air temperature.`
    );
  }
  if (dewPointDepression !== null && dewPointDepression <= 2.5 && lowestPoint && lowestPoint.temperatureC <= 6) {
    reasons.push(
      `Narrow dew-point depression (${dewPointDepression}°C) indicates high condensation/hoarfrost potential during cold hours.`
    );
  }

  const limitations = [
    'Open-Meteo forecasts represent gridded 2m screen air temperatures, not in-field canopy sensors. Low-lying hollows can be 1–3°C colder.',
    'Cultivar cold tolerance, soil moisture, and irrigation history modify real field outcomes.',
    'This assessment is deterministic agronomic decision support, not a guaranteed outcome prediction.',
  ];

  return {
    id: createId('frost'),
    userId: params.userId,
    farmId: params.farm.id,
    cropId: params.crop.id,
    farmName: params.farm.name,
    cropName: params.crop.name,
    growthStage: stage,
    latitude: params.farm.latitude,
    longitude: params.farm.longitude,
    riskLevel,
    minForecastTempC: lowestPoint ? lowestPoint.temperatureC : null,
    minDewPointC: minDew,
    lowestTempTime: lowestPoint ? lowestPoint.time : null,
    dangerWindowStart: dangerHours.length > 0 ? dangerHours[0].time : null,
    dangerWindowEnd: dangerHours.length > 0 ? dangerHours[dangerHours.length - 1].time : null,
    dangerHoursCount: dangerHours.length,
    reasons,
    observations: {
      lowestTempC: lowestPoint ? lowestPoint.temperatureC : null,
      avgWindDuringColdKmh: avgWind,
      avgCloudDuringColdPct: avgCloud,
      avgHumidityDuringColdPct: avgHumidity,
      dewPointDepressionC: dewPointDepression,
    },
    thresholdRef: ref,
    recommendedSteps: steps,
    limitations,
    hourlyTimeline: timeline,
    assessedAt: new Date().toISOString(),
  };
}
