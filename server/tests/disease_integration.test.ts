import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env } from '../src/config/env';

const STORE_PATH = path.resolve(process.cwd(), 'server', 'data', 'store.json');

// Minimal valid 1x1 PNG buffer (passes magic-byte validation)
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082',
  'hex'
);

type MockBehavior =
  | { kind: 'confident'; crop: string; prediction: string; confidence: number }
  | { kind: 'low_confidence'; crop: string; confidence: number }
  | { kind: 'crop_mismatch'; crop: string; foreignCrop: string }
  | { kind: 'model_not_loaded' }
  | { kind: 'transient_502'; failuresBeforeSuccess: number; crop: string; prediction: string; confidence: number }
  | { kind: 'timeout'; delayMs: number }
  | { kind: 'invalid_json' };

let appServer: http.Server;
let appBaseUrl = '';
let mockMlServer: http.Server;
let mockMlUrl = '';
let predictAttemptsSeen = 0;
let mockBehavior: MockBehavior = {
  kind: 'confident',
  crop: 'Tomato',
  prediction: 'Early Blight (Alternaria solani)',
  confidence: 0.91,
};
let lastAuthHeaderSeen = '';
let originalStoreExisted = false;
let originalStoreContents = '';
const origEnvUrl = env.mlInferenceUrl;
const origEnvKey = env.mlInferenceApiKey;
const origEnvTimeout = env.mlInferenceTimeoutMs;
const origEnvThresh = env.mlConfidenceThreshold;

let userAToken = '';
let userBToken = '';
let userAFarmId = '';

async function createImageForm(crop: string, bytes: Buffer, filename = 'leaf.png', mime = 'image/png', extra?: Record<string, string>) {
  const form = new FormData();
  form.append('crop', crop);
  form.append('image', new Blob([new Uint8Array(bytes)], { type: mime }), filename);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      form.append(k, v);
    }
  }
  return form;
}

before(async () => {
  if (fs.existsSync(STORE_PATH)) {
    originalStoreExisted = true;
    originalStoreContents = fs.readFileSync(STORE_PATH, 'utf-8');
  }

  // Start lightweight mock ML HTTP upstream server
  mockMlServer = http.createServer((req, res) => {
    lastAuthHeaderSeen = req.headers.authorization || '';
    if (req.url === '/health' && req.method === 'GET') {
      if (mockBehavior.kind === 'model_not_loaded') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            status: 'model_not_loaded',
            model_loaded: false,
            model_version: 'unloaded',
            supported_crops: ['Tomato', 'Potato', 'Apple'],
            confidence_threshold: 0.65,
            message: 'Model file not found.',
          })
        );
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ready',
          model_loaded: true,
          model_version: 'mock-test-v1',
          supported_crops: ['Tomato', 'Potato', 'Apple'],
          crop_class_counts: { Apple: 4, Potato: 3, Tomato: 10 },
          image_size: 224,
          has_builtin_preprocessing: true,
          confidence_threshold: 0.65,
          crop_mass_threshold: 0.5,
          message: 'Ready for tests.',
        })
      );
      return;
    }

    if (req.url === '/predict' && req.method === 'POST') {
      predictAttemptsSeen += 1;
      // Drain incoming multipart body
      req.resume();
      req.on('end', () => {
        if (mockBehavior.kind === 'transient_502') {
          if (predictAttemptsSeen <= mockBehavior.failuresBeforeSuccess) {
            res.writeHead(502, { 'Content-Type': 'text/plain' });
            res.end('Bad Gateway');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: true,
              crop: mockBehavior.crop,
              supported_crop: mockBehavior.crop,
              prediction: mockBehavior.prediction,
              confidence: mockBehavior.confidence,
              supported: true,
              prediction_status: 'confident',
              model_version: 'mock-test-v1',
              crop_matches: true,
              possible_symptoms: ['Dark spots on leaves.'],
              recommended_next_steps: ['Confirm with local KVK.'],
              requires_expert_review: false,
            })
          );
          return;
        }
        if (mockBehavior.kind === 'timeout') {
          setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{}');
            }
          }, mockBehavior.delayMs);
          return;
        }
        if (mockBehavior.kind === 'model_not_loaded') {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: false,
              code: 'MODEL_NOT_LOADED',
              error: 'Trained disease detection model is not loaded yet.',
            })
          );
          return;
        }
        if (mockBehavior.kind === 'invalid_json') {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end('not json');
          return;
        }
        if (mockBehavior.kind === 'low_confidence') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: true,
              crop: mockBehavior.crop,
              supported_crop: mockBehavior.crop,
              prediction: 'Early Blight',
              confidence: mockBehavior.confidence,
              supported: true,
              prediction_status: 'confident', // Intentionally test Express backend safety gate!
              model_version: 'mock-test-v1',
              possible_symptoms: ['Some spot'],
              recommended_next_steps: [],
              requires_expert_review: false,
            })
          );
          return;
        }

        if (mockBehavior.kind === 'crop_mismatch') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: true,
              crop: mockBehavior.crop,
              supported_crop: mockBehavior.crop,
              prediction: 'Uncertain — Unable to Reliably Identify',
              confidence: 0.12,
              supported: true,
              prediction_status: 'uncertain',
              model_version: 'mock-test-v1',
              crop_matches: false,
              uncertainty_message:
                'Unable to reliably identify this crop condition. Please upload a clearer image or consult a qualified agricultural expert.',
              possible_symptoms: [],
              recommended_next_steps: ['Verify crop selection and retake photo.'],
              requires_expert_review: true,
              // Intentionally include a foreign-crop entry to verify Express scrubs it!
              second_best_prediction: {
                label: `${mockBehavior.foreignCrop}___Early_blight`,
                crop: mockBehavior.foreignCrop,
                display_name: 'Early Blight',
                probability: 0.91,
              },
              top_probabilities: [
                {
                  label: `${mockBehavior.foreignCrop}___Early_blight`,
                  crop: mockBehavior.foreignCrop,
                  display_name: 'Early Blight',
                  probability: 0.91,
                },
              ],
            })
          );
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            crop: mockBehavior.crop,
            supported_crop: mockBehavior.crop,
            prediction: mockBehavior.prediction,
            confidence: mockBehavior.confidence,
            supported: true,
            prediction_status: 'confident',
            model_version: 'mock-test-v1',
            crop_matches: true,
            possible_symptoms: ['Dark spots with concentric rings on lower leaves.'],
            recommended_next_steps: ['Inspect affected leaves and confirm with local KVK.'],
            requires_expert_review: false,
            second_best_prediction: {
              label: `${mockBehavior.crop}___healthy`,
              crop: mockBehavior.crop,
              display_name: 'Healthy',
              probability: Number((1 - mockBehavior.confidence).toFixed(4)),
            },
            top_probabilities: [
              {
                label: `${mockBehavior.crop}___Test`,
                crop: mockBehavior.crop,
                display_name: mockBehavior.prediction,
                probability: mockBehavior.confidence,
              },
              {
                label: `${mockBehavior.crop}___healthy`,
                crop: mockBehavior.crop,
                display_name: 'Healthy',
                probability: Number((1 - mockBehavior.confidence).toFixed(4)),
              },
            ],
            reference_source: 'Test Reference',
          })
        );
      });
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => mockMlServer.listen(0, '127.0.0.1', resolve));
  const mlAddr = mockMlServer.address() as { port: number };
  mockMlUrl = `http://127.0.0.1:${mlAddr.port}`;

  // Start real Express app on ephemeral port
  const app = createApp();
  appServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => appServer.once('listening', resolve));
  const appAddr = appServer.address() as { port: number };
  appBaseUrl = `http://127.0.0.1:${appAddr.port}`;

  // Register two users for auth + ownership tests
  const signupA = await fetch(`${appBaseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Farmer A',
      email: `test-a-${Date.now()}@example.com`,
      password: 'Password123!',
      language: 'en',
    }),
  });
  const dataA = (await signupA.json()) as { token: string };
  userAToken = dataA.token;

  const signupB = await fetch(`${appBaseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Farmer B',
      email: `test-b-${Date.now()}@example.com`,
      password: 'Password123!',
      language: 'en',
    }),
  });
  const dataB = (await signupB.json()) as { token: string };
  userBToken = dataB.token;

  const farmRes = await fetch(`${appBaseUrl}/api/farms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userAToken}`,
    },
    body: JSON.stringify({
      name: 'Test Plot Alpha',
      state: 'Maharashtra',
      district: 'Nashik',
      latitude: 19.9975,
      longitude: 73.7898,
    }),
  });
  const farmData = (await farmRes.json()) as { farm: { id: string } };
  userAFarmId = farmData.farm.id;
});

after(async () => {
  env.mlInferenceUrl = origEnvUrl;
  env.mlInferenceApiKey = origEnvKey;
  env.mlInferenceTimeoutMs = origEnvTimeout;
  env.mlConfidenceThreshold = origEnvThresh;

  await new Promise<void>((resolve) => appServer.close(() => resolve()));
  await new Promise<void>((resolve) => mockMlServer.close(() => resolve()));

  // Restore store.json so test users do not pollute the workspace
  if (originalStoreExisted) {
    fs.writeFileSync(STORE_PATH, originalStoreContents, 'utf-8');
  } else if (fs.existsSync(STORE_PATH)) {
    fs.unlinkSync(STORE_PATH);
  }
});

describe('Khetrakshak AI ML Disease Pipeline Integration', () => {
  it('requires authentication on /api/disease/analyze', async () => {
    const form = await createImageForm('Tomato', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, { method: 'POST', body: form });
    assert.equal(res.status, 401);
  });

  it('rejects unsupported crop before calling ML service', async () => {
    env.mlInferenceUrl = mockMlUrl;
    const form = await createImageForm('Mango', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'UNSUPPORTED_CROP');
  });

  it('rejects invalid non-image bytes', async () => {
    env.mlInferenceUrl = mockMlUrl;
    const form = await createImageForm('Tomato', Buffer.from('not an image file'));
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'INVALID_IMAGE');
  });

  it('rejects oversized image (>8 MB) with HTTP 413', async () => {
    env.mlInferenceUrl = mockMlUrl;
    const bigBuf = Buffer.alloc(8 * 1024 * 1024 + 128, 0x41);
    VALID_PNG.copy(bigBuf, 0, 0, 12);
    const form = await createImageForm('Potato', bigBuf);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 413);
  });

  it('enforces farm ownership on disease scan linkage', async () => {
    env.mlInferenceUrl = mockMlUrl;
    const form = await createImageForm('Tomato', VALID_PNG, 'leaf.png', 'image/png', {
      farmId: userAFarmId,
    });
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userBToken}` },
      body: form,
    });
    assert.equal(res.status, 404);
  });

  it('returns honest 503 when ML_INFERENCE_URL is not configured', async () => {
    env.mlInferenceUrl = '';
    const form = await createImageForm('Tomato', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'ML_SERVICE_NOT_CONFIGURED');
  });

  it('returns honest 503 MODEL_NOT_LOADED when ML service has no weights without retrying', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 5000;
    predictAttemptsSeen = 0;
    mockBehavior = { kind: 'model_not_loaded' };
    const form = await createImageForm('Tomato', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 503);
    assert.equal(predictAttemptsSeen, 1);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'MODEL_NOT_LOADED');
  });

  it('retries once on transient HTTP 502 and succeeds on second attempt', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 5000;
    predictAttemptsSeen = 0;
    mockBehavior = {
      kind: 'transient_502',
      failuresBeforeSuccess: 1,
      crop: 'Potato',
      prediction: 'Early Blight (Alternaria solani)',
      confidence: 0.9,
    };
    const form = await createImageForm('Potato', VALID_PNG, 'potato.png');
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 201);
    assert.equal(predictAttemptsSeen, 2);
    const body = (await res.json()) as { report: { result: { prediction: string } } };
    assert.equal(body.report.result.prediction, 'Early Blight (Alternaria solani)');
  });

  it('returns HTTP 502 with exact message after retry is exhausted on persistent 502', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 5000;
    predictAttemptsSeen = 0;
    mockBehavior = {
      kind: 'transient_502',
      failuresBeforeSuccess: 5,
      crop: 'Apple',
      prediction: 'Apple Scab',
      confidence: 0.9,
    };
    const form = await createImageForm('Apple', VALID_PNG, 'apple.png');
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 502);
    assert.equal(predictAttemptsSeen, 2);
    const body = (await res.json()) as { code: string; error: string };
    assert.equal(body.code, 'ML_UPSTREAM_ERROR');
    assert.equal(body.error, 'ML inference service returned HTTP 502.');
  });

  it('handles valid Tomato, Potato, and Apple scans and forwards Bearer token', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceApiKey = 'shared-ml-secret';
    env.mlConfidenceThreshold = 0.65;

    for (const sample of [
      { crop: 'Tomato', prediction: 'Early Blight (Alternaria solani)', confidence: 0.92 },
      { crop: 'Potato', prediction: 'Late Blight (Phytophthora infestans)', confidence: 0.88 },
      { crop: 'Apple', prediction: 'Apple Scab (Venturia inaequalis)', confidence: 0.90 },
    ]) {
      mockBehavior = { kind: 'confident', ...sample };
      const form = await createImageForm(sample.crop, VALID_PNG, `${sample.crop}.png`);
      const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${userAToken}` },
        body: form,
      });
      assert.equal(res.status, 201);
      assert.equal(lastAuthHeaderSeen, 'Bearer shared-ml-secret');
      const body = (await res.json()) as {
        report: { status: string; result: { crop: string; prediction: string; prediction_status: string } };
      };
      assert.equal(body.report.status, 'completed');
      assert.equal(body.report.result.crop, sample.crop);
      assert.equal(body.report.result.prediction, sample.prediction);
      assert.equal(body.report.result.prediction_status, 'confident');
    }
  });

  it('gates low-confidence prediction to uncertain with required message', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlConfidenceThreshold = 0.65;
    mockBehavior = { kind: 'low_confidence', crop: 'Tomato', confidence: 0.42 };
    const form = await createImageForm('Tomato', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      report: { status: string; result: { prediction_status: string; uncertainty_message: string; requires_expert_review: boolean } };
    };
    assert.equal(body.report.status, 'needs_review');
    assert.equal(body.report.result.prediction_status, 'uncertain');
    assert.equal(body.report.result.requires_expert_review, true);
    assert.match(body.report.result.uncertainty_message, /Unable to reliably identify this crop condition/);
  });

  it('returns HTTP 504 ML_TIMEOUT when upstream ML service exceeds timeout', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 150;
    mockBehavior = { kind: 'timeout', delayMs: 600 };
    const form = await createImageForm('Apple', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 504);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'ML_TIMEOUT');
  });

  it('returns 502 ML_INVALID_RESPONSE when ML service emits non-JSON', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 5000;
    mockBehavior = { kind: 'invalid_json' };
    const form = await createImageForm('Tomato', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 502);
    const body = (await res.json()) as { code: string };
    assert.equal(body.code, 'ML_INVALID_RESPONSE');
  });

  it('blocks cross-crop leakage on crop mismatch responses', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceTimeoutMs = 5000;
    mockBehavior = { kind: 'crop_mismatch', crop: 'Apple', foreignCrop: 'Tomato' };
    const form = await createImageForm('Apple', VALID_PNG);
    const res = await fetch(`${appBaseUrl}/api/disease/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: form,
    });
    assert.equal(res.status, 201);
    const raw = await res.text();
    assert.equal(raw.toLowerCase().includes('tomato'), false);
    const body = JSON.parse(raw) as {
      report: {
        status: string;
        result: {
          prediction_status: string;
          crop_matches: boolean;
          top_probabilities: unknown[];
          second_best_prediction: unknown;
        };
      };
    };
    assert.equal(body.report.status, 'needs_review');
    assert.equal(body.report.result.prediction_status, 'uncertain');
    assert.equal(body.report.result.crop_matches, false);
    assert.deepEqual(body.report.result.top_probabilities, []);
    assert.equal(body.report.result.second_best_prediction, null);
  });

  it('health endpoint reports readiness and class counts without leaking ML_INFERENCE_URL or key', async () => {
    env.mlInferenceUrl = mockMlUrl;
    env.mlInferenceApiKey = 'super-secret-do-not-leak';
    mockBehavior = { kind: 'confident', crop: 'Tomato', prediction: 'ok', confidence: 0.9 };
    const res = await fetch(`${appBaseUrl}/api/disease/health`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.equal(text.includes(mockMlUrl), false);
    assert.equal(text.includes('super-secret-do-not-leak'), false);
    const body = JSON.parse(text) as {
      health: {
        modelLoaded: boolean;
        status: string;
        cropClassCounts?: Record<string, number>;
        imageSize?: number;
        hasBuiltinPreprocessing?: boolean;
      };
    };
    assert.equal(body.health.modelLoaded, true);
    assert.equal(body.health.status, 'ready');
    assert.deepEqual(body.health.cropClassCounts, { Apple: 4, Potato: 3, Tomato: 10 });
    assert.equal(body.health.imageSize, 224);
    assert.equal(body.health.hasBuiltinPreprocessing, true);
  });

  it('explain endpoint enforces report ownership', async () => {
    const res = await fetch(`${appBaseUrl}/api/disease/explain`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({ reportId: 'dis_nonexistent', language: 'hi' }),
    });
    assert.equal(res.status, 404);
  });
});
