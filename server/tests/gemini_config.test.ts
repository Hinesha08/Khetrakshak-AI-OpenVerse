import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env, getGeminiClient } from '../src/config/env';
import { classifyGeminiError, generateAssistantReply } from '../src/services/assistantService';
import { explainDiseaseReport } from '../src/services/diseaseExplainer';
import { DiseaseReport, Farm, FrostReport, WeatherForecast } from '../src/types/index';

const origGeminiKey = env.geminiApiKey;
let appServer: http.Server;
let baseUrl = '';

const SAMPLE_FARM: Farm = {
  id: 'farm_1',
  userId: 'usr_1',
  name: 'Main Field',
  state: 'Maharashtra',
  district: 'Nashik',
  village: 'Pimpalgaon',
  latitude: 19.9975,
  longitude: 73.7898,
  sizeAcres: 4,
  soilType: 'Loam',
  irrigationType: 'Drip',
  createdAt: '2026-12-31T00:00:00.000Z',
  updatedAt: '2026-12-31T00:00:00.000Z',
};

const SAMPLE_WEATHER: WeatherForecast = {
  latitude: 19.9975,
  longitude: 73.7898,
  timezone: 'Asia/Kolkata',
  current: {
    latitude: 19.9975,
    longitude: 73.7898,
    timezone: 'Asia/Kolkata',
    observedAt: '2027-01-01T14:00',
    temperatureC: 26.4,
    apparentTemperatureC: null,
    relativeHumidityPct: 54,
    dewPointC: 16.3,
    precipitationMm: 0,
    rainMm: 0,
    cloudCoverPct: 12,
    windSpeedKmh: 9,
    windDirectionDeg: 270,
    weatherCode: null,
    soilTemperature0cmC: null,
    soilTemperature6cmC: null,
    isDay: true,
    source: 'met-norway',
    fetchedAt: '2027-01-01T08:30:00.000Z',
  },
  hourly: [],
  daily: [],
  alerts: [],
  source: 'met-norway',
  fetchedAt: '2027-01-01T08:30:00.000Z',
  cached: false,
  stale: false,
  staleReason: null,
};

const SAMPLE_FROST: FrostReport = {
  id: 'frost_1',
  userId: 'usr_1',
  farmId: 'farm_1',
  cropId: 'crop_1',
  farmName: 'Main Field',
  cropName: 'Potato',
  growthStage: 'flowering',
  latitude: 19.9975,
  longitude: 73.7898,
  riskLevel: 'YELLOW',
  minForecastTempC: 5.2,
  minDewPointC: 3.1,
  lowestTempTime: '2027-01-02T05:00',
  dangerWindowStart: '2027-01-02T04:00',
  dangerWindowEnd: '2027-01-02T06:00',
  dangerHoursCount: 3,
  reasons: ['Temperature nears chilling threshold.'],
  observations: {
    lowestTempC: 5.2,
    avgWindDuringColdKmh: 6,
    avgCloudDuringColdPct: 10,
    avgHumidityDuringColdPct: 75,
    dewPointDepressionC: 2.1,
  },
  thresholdRef: {
    cropKey: 'potato',
    cropLabel: 'Potato',
    yellowThresholdC: 6,
    redThresholdC: 3,
    stageMultiplierNote: 'Sensitive stage',
    sourceReference: 'ICAR-CPRI',
  },
  recommendedSteps: ['Apply light evening furrow irrigation.'],
  limitations: [],
  hourlyTimeline: [],
  assessedAt: '2027-01-01T08:00:00.000Z',
};

const SAMPLE_REPORT: DiseaseReport = {
  id: 'dis_test',
  userId: 'usr_test',
  farmId: null,
  cropId: null,
  cropName: 'Potato',
  imageFilename: 'leaf.jpg',
  imageMimeType: 'image/jpeg',
  imageSizeBytes: 1024,
  userDescription: '',
  status: 'completed',
  result: {
    success: true,
    crop: 'Potato',
    prediction: 'Early Blight (Alternaria solani)',
    confidence: 0.9,
    supported: true,
    prediction_status: 'confident',
    model_version: 'mobilenetv2-pv-v1.0.0',
    possible_symptoms: ['Concentric dark rings on lower leaves.'],
    recommended_next_steps: ['Consult local KVK before spraying.'],
    requires_expert_review: false,
  },
  createdAt: new Date().toISOString(),
};

before(async () => {
  const app = createApp();
  appServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => appServer.once('listening', resolve));
  const addr = appServer.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  env.geminiApiKey = origGeminiKey;
  await new Promise<void>((resolve) => appServer.close(() => resolve()));
});

describe('Gemini API key configuration & honest fallback handling', () => {
  it('reports unconfigured cleanly when GEMINI_API_KEY is missing', async () => {
    env.geminiApiKey = '';
    assert.equal(getGeminiClient(), null);

    const health = (await (await fetch(`${baseUrl}/api/health`)).json()) as {
      geminiConfigured: boolean;
    };
    assert.equal(health.geminiConfigured, false);

    const status = (await (await fetch(`${baseUrl}/api/integrations/status`)).json()) as {
      integrations: { gemini: { configured: boolean; model: string } };
    };
    assert.equal(status.integrations.gemini.configured, false);
    assert.equal(status.integrations.gemini.model, 'gemini-helium');
  });

  it('classifies Gemini 403 free-tier, 429 quota, and 401 auth errors accurately', () => {
    const freeTier = classifyGeminiError(
      new Error('403 The Gemini API free tier is not available for this project.')
    );
    assert.equal(freeTier.code, 'GEMINI_FREE_TIER_UNAVAILABLE');
    assert.equal(freeTier.statusCode, 403);

    const quota = classifyGeminiError(Object.assign(new Error('Quota exceeded'), { status: 429 }));
    assert.equal(quota.code, 'GEMINI_QUOTA_EXCEEDED');
    assert.equal(quota.statusCode, 429);

    const invalid = classifyGeminiError(
      Object.assign(new Error('API key not valid'), { status: 401 })
    );
    assert.equal(invalid.code, 'GEMINI_AUTH_ERROR');
  });

  it('uses primary Gemini response when available', async () => {
    const res = await generateAssistantReply({
      message: 'Should I irrigate?',
      language: 'en',
      farm: SAMPLE_FARM,
      crop: null,
      weather: SAMPLE_WEATHER,
      latestFrost: SAMPLE_FROST,
      history: [],
      aiClientOverride: {
        interactions: {
          create: async () => ({ output_text: 'Primary Gemini answer based on 26.4°C.' }),
        },
      },
    });
    assert.equal(res.provider, 'gemini');
    assert.equal(res.fallbackReason, undefined);
    assert.equal(res.reply, 'Primary Gemini answer based on 26.4°C.');
  });

  it('falls back honestly on missing key and Gemini 403 without inventing weather or hiding fallback status', async () => {
    env.geminiApiKey = '';
    const missingRes = await generateAssistantReply({
      message: 'Is there frost risk?',
      language: 'en',
      farm: SAMPLE_FARM,
      crop: null,
      weather: SAMPLE_WEATHER,
      latestFrost: SAMPLE_FROST,
      history: [],
    });
    assert.equal(missingRes.provider, 'fallback');
    assert.equal(missingRes.fallbackReason, 'GEMINI_NOT_CONFIGURED');
    assert.match(missingRes.reply, /NOT from a live generative AI model/);
    assert.match(missingRes.reply, /26\.4°C/);
    assert.match(missingRes.reply, /MET Norway/);
    assert.match(missingRes.reply, /YELLOW/);

    const err403Res = await generateAssistantReply({
      message: 'पाले का खतरा है क्या?',
      language: 'hi',
      farm: SAMPLE_FARM,
      crop: null,
      weather: SAMPLE_WEATHER,
      latestFrost: SAMPLE_FROST,
      history: [],
      aiClientOverride: {
        interactions: {
          create: async () => {
            throw new Error('403 The Gemini API free tier is not available for this project.');
          },
        },
      },
    });
    assert.equal(err403Res.provider, 'fallback');
    assert.equal(err403Res.fallbackReason, 'GEMINI_FREE_TIER_UNAVAILABLE');
    assert.match(err403Res.reply, /सीमित सलाह मोड/);
    assert.match(err403Res.contextSummary || '', /GEMINI_FREE_TIER_UNAVAILABLE/);
  });

  it('explains saved disease reports via honest fallback on Gemini 403 and preserves 400 on unsupported crops', async () => {
    const exp = await explainDiseaseReport(SAMPLE_REPORT, 'mr', {
      aiClientOverride: {
        interactions: {
          create: async () => {
            throw new Error('403 The Gemini API free tier is not available for this project.');
          },
        },
      },
    });
    assert.equal(exp.provider, 'fallback');
    assert.equal(exp.fallbackReason, 'GEMINI_FREE_TIER_UNAVAILABLE');
    assert.match(exp.explanation, /Early Blight/);
    assert.match(exp.explanation, /90\.0%/);

    await assert.rejects(
      () => explainDiseaseReport({ ...SAMPLE_REPORT, status: 'unsupported' }, 'en'),
      (err: any) => err.code === 'NOT_EXPLAINABLE' && err.statusCode === 400
    );
  });

  it('detects configured GEMINI_API_KEY without ever exposing its value', async () => {
    const fakeKey = 'test-dummy-non-secret-key-value';
    env.geminiApiKey = fakeKey;

    assert.notEqual(getGeminiClient(), null);

    const healthText = await (await fetch(`${baseUrl}/api/health`)).text();
    assert.equal(healthText.includes(fakeKey), false);
    assert.equal(JSON.parse(healthText).geminiConfigured, true);

    const statusText = await (await fetch(`${baseUrl}/api/integrations/status`)).text();
    assert.equal(statusText.includes(fakeKey), false);
    assert.equal(JSON.parse(statusText).integrations.gemini.configured, true);
  });
});
