export type LanguageCode = 'en' | 'hi' | 'mr';

export type CropGrowthStage =
  | 'sowing'
  | 'germination'
  | 'vegetative'
  | 'flowering'
  | 'fruiting'
  | 'grain_filling'
  | 'maturity';

export type FrostRiskLevel = 'GREEN' | 'YELLOW' | 'RED';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  language: LanguageCode;
  state: string;
  district: string;
  village: string;
  latitude: number | null;
  longitude: number | null;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredUser extends SafeUser {
  passwordHash: string;
}

export interface Farm {
  id: string;
  userId: string;
  name: string;
  state: string;
  district: string;
  village: string;
  latitude: number;
  longitude: number;
  sizeAcres: number | null;
  soilType: string;
  irrigationType: string;
  createdAt: string;
  updatedAt: string;
}

export interface Crop {
  id: string;
  userId: string;
  farmId: string;
  name: string;
  variety: string;
  sowingDate: string;
  growthStage: CropGrowthStage;
  areaAcres: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type DiseasePredictionStatus =
  | 'confident'
  | 'uncertain'
  | 'unsupported_crop'
  | 'model_not_loaded';

export interface ClassProbabilityItem {
  label: string;
  crop: string;
  display_name: string;
  probability: number;
}

export interface DiseaseAnalysisResponse {
  success: boolean;
  crop: string;
  supported_crop?: string;
  prediction: string;
  confidence: number;
  supported: boolean;
  prediction_status?: DiseasePredictionStatus;
  model_version: string;
  crop_matches?: boolean;
  uncertainty_message?: string | null;
  possible_symptoms: string[];
  recommended_next_steps: string[];
  requires_expert_review: boolean;
  top_probabilities?: ClassProbabilityItem[];
  second_best_prediction?: ClassProbabilityItem | null;
  reference_source?: string | null;
}

export interface MlServiceHealthSummary {
  configured: boolean;
  reachable: boolean;
  modelLoaded: boolean;
  status: 'not_configured' | 'ready' | 'model_not_loaded' | 'unreachable';
  modelVersion: string;
  supportedCrops: string[];
  cropClassCounts?: Record<string, number>;
  imageSize?: number;
  hasBuiltinPreprocessing?: boolean | null;
  confidenceThreshold: number;
  message: string;
}

export interface DiseaseReport {
  id: string;
  userId: string;
  farmId: string | null;
  cropId: string | null;
  cropName: string;
  imageFilename: string;
  imageMimeType: string;
  imageSizeBytes: number;
  imageDataPreview?: string;
  userDescription: string;
  status: 'completed' | 'needs_review' | 'unsupported';
  result: DiseaseAnalysisResponse;
  createdAt: string;
}

export type WeatherSource = 'open-meteo' | 'met-norway';

export interface WeatherCurrent {
  latitude: number;
  longitude: number;
  timezone: string;
  observedAt: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPct: number | null;
  dewPointC: number | null;
  precipitationMm: number | null;
  rainMm: number | null;
  cloudCoverPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
  soilTemperature0cmC: number | null;
  soilTemperature6cmC: number | null;
  isDay: boolean;
  source: WeatherSource;
  fetchedAt: string;
}

export interface WeatherHourlyPoint {
  time: string;
  temperatureC: number | null;
  relativeHumidityPct: number | null;
  dewPointC: number | null;
  precipitationMm: number | null;
  precipitationProbabilityPct: number | null;
  windSpeedKmh: number | null;
  cloudCoverPct: number | null;
  soilTemperature0cmC: number | null;
  soilTemperature6cmC: number | null;
  weatherCode: number | null;
}

export interface WeatherDailyPoint {
  date: string;
  tempMinC: number | null;
  tempMaxC: number | null;
  precipitationSumMm: number | null;
  precipitationProbabilityMaxPct: number | null;
  windSpeedMaxKmh: number | null;
  weatherCode: number | null;
  sunrise: string | null;
  sunset: string | null;
}

export interface WeatherForecast {
  latitude: number;
  longitude: number;
  timezone: string;
  current: WeatherCurrent;
  hourly: WeatherHourlyPoint[];
  daily: WeatherDailyPoint[];
  alerts: DerivedWeatherAlert[];
  source: WeatherSource;
  fetchedAt: string;
  cached: boolean;
  stale?: boolean;
  staleReason?: string | null;
}

export interface DerivedWeatherAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  windowStart: string | null;
  windowEnd: string | null;
}

export interface FrostThresholdRef {
  cropKey: string;
  cropLabel: string;
  yellowThresholdC: number;
  redThresholdC: number;
  stageMultiplierNote: string;
  sourceReference: string;
}

export interface FrostHourlyRiskPoint {
  time: string;
  temperatureC: number;
  dewPointC: number | null;
  windSpeedKmh: number | null;
  cloudCoverPct: number | null;
  humidityPct: number | null;
  risk: FrostRiskLevel;
  radiationFrostFactor: boolean;
}

export interface FrostReport {
  id: string;
  userId: string;
  farmId: string;
  cropId: string;
  farmName: string;
  cropName: string;
  growthStage: CropGrowthStage;
  latitude: number;
  longitude: number;
  riskLevel: FrostRiskLevel;
  minForecastTempC: number | null;
  minDewPointC: number | null;
  lowestTempTime: string | null;
  dangerWindowStart: string | null;
  dangerWindowEnd: string | null;
  dangerHoursCount: number;
  reasons: string[];
  observations: {
    lowestTempC: number | null;
    avgWindDuringColdKmh: number | null;
    avgCloudDuringColdPct: number | null;
    avgHumidityDuringColdPct: number | null;
    dewPointDepressionC: number | null;
  };
  thresholdRef: FrostThresholdRef;
  recommendedSteps: string[];
  limitations: string[];
  hourlyTimeline: FrostHourlyRiskPoint[];
  assessedAt: string;
}

export interface AlertItem {
  id: string;
  userId: string;
  type: 'frost' | 'weather' | 'disease' | 'reminder';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  relatedId: string | null;
  isRead: boolean;
  deliveryChannel: 'in_app';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  language: LanguageCode;
  contextSummary: string | null;
  createdAt: string;
}

export interface ActionItem {
  id: string;
  userId: string;
  sourceType: 'frost' | 'disease' | 'crop_care';
  sourceId: string | null;
  title: string;
  whyItMatters: string;
  steps: string[];
  timing: string;
  severity: 'low' | 'medium' | 'high';
  sourceRef: string;
  completed: boolean;
  createdAt: string;
}

export interface LearningArticle {
  id: string;
  slug: string;
  category: 'disease' | 'frost' | 'weather' | 'crop_care' | 'soil';
  readTimeMin: number;
  sourceName: string;
  sourceUrl: string;
  publishedYear: number;
  title: Record<LanguageCode, string>;
  summary: Record<LanguageCode, string>;
  content: Record<LanguageCode, string[]>;
  keyTakeaways: Record<LanguageCode, string[]>;
  imageKey: 'crop_inspection' | 'frost_field' | 'aerial_farm' | 'agronomy_desk';
}

export interface DatabaseSchema {
  users: StoredUser[];
  farms: Farm[];
  crops: Crop[];
  diseaseReports: DiseaseReport[];
  frostReports: FrostReport[];
  alerts: AlertItem[];
  chatHistory: ChatMessage[];
  actionItems: ActionItem[];
}
