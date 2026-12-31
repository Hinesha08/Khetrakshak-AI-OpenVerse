import { env } from '../config/env';
import { DiseaseAnalysisResponse, MlServiceHealthSummary } from '../types/index';
import { validateExternalInferenceUrl } from '../utils/security';
import { mlHealthSchema, mlResponseSchema, SUPPORTED_ML_CROPS } from '../validators/schemas';

export const UNCERTAINTY_MESSAGE =
  'Unable to reliably identify this crop condition. Please upload a clearer image or consult a qualified agricultural expert.';

const MAX_INFERENCE_ATTEMPTS = 2; // 1 initial attempt + 1 bounded retry for transient gateway errors
const RETRY_BACKOFF_MS = 1200;
const MIN_RETRY_BUDGET_MS = RETRY_BACKOFF_MS + 1000;
const HEALTH_TIMEOUT_CEILING_MS = 15000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientGatewayStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export type MlErrorCode =
  | 'ML_SERVICE_NOT_CONFIGURED'
  | 'ML_INVALID_URL'
  | 'ML_TIMEOUT'
  | 'MODEL_NOT_LOADED'
  | 'ML_UPSTREAM_ERROR'
  | 'ML_INVALID_RESPONSE';

export class MlServiceError extends Error {
  code: MlErrorCode;
  statusCode: number;

  constructor(code: MlErrorCode, message: string, statusCode = 503) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export async function checkMlServiceHealth(): Promise<MlServiceHealthSummary> {
  if (!env.mlInferenceUrl) {
    return {
      configured: false,
      reachable: false,
      modelLoaded: false,
      status: 'not_configured',
      modelVersion: 'unloaded',
      supportedCrops: [...SUPPORTED_ML_CROPS],
      confidenceThreshold: env.mlConfidenceThreshold,
      message:
        'Automated disease detection is not configured yet. Connect the FastAPI ML inference service via ML_INFERENCE_URL.',
    };
  }

  const targetUrl = validateExternalInferenceUrl(`${env.mlInferenceUrl}/health`);
  if (!targetUrl) {
    return {
      configured: true,
      reachable: false,
      modelLoaded: false,
      status: 'unreachable',
      modelVersion: 'unloaded',
      supportedCrops: [...SUPPORTED_ML_CROPS],
      confidenceThreshold: env.mlConfidenceThreshold,
      message: 'ML inference endpoint URL is invalid.',
    };
  }

  const headers: Record<string, string> = {};
  if (env.mlInferenceApiKey) {
    headers.Authorization = `Bearer ${env.mlInferenceApiKey}`;
  }

  try {
    const res = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(Math.min(env.mlInferenceTimeoutMs, HEALTH_TIMEOUT_CEILING_MS)),
    });
    if (!res.ok) {
      console.warn(`[ML] Health check returned HTTP ${res.status} from ${targetUrl.host}.`);
      return {
        configured: true,
        reachable: false,
        modelLoaded: false,
        status: 'unreachable',
        modelVersion: 'unloaded',
        supportedCrops: [...SUPPORTED_ML_CROPS],
        confidenceThreshold: env.mlConfidenceThreshold,
        message: 'ML inference service is reachable but returned an unexpected health status.',
      };
    }

    const raw = await res.json();
    const parsed = mlHealthSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        configured: true,
        reachable: true,
        modelLoaded: false,
        status: 'unreachable',
        modelVersion: 'unknown',
        supportedCrops: [...SUPPORTED_ML_CROPS],
        confidenceThreshold: env.mlConfidenceThreshold,
        message: 'ML inference health response did not match the expected contract.',
      };
    }

    return {
      configured: true,
      reachable: true,
      modelLoaded: parsed.data.model_loaded,
      status: parsed.data.model_loaded ? 'ready' : 'model_not_loaded',
      modelVersion: parsed.data.model_version,
      supportedCrops:
        parsed.data.supported_crops.length > 0
          ? parsed.data.supported_crops
          : [...SUPPORTED_ML_CROPS],
      cropClassCounts: parsed.data.crop_class_counts,
      imageSize: parsed.data.image_size,
      hasBuiltinPreprocessing: parsed.data.has_builtin_preprocessing,
      confidenceThreshold: parsed.data.confidence_threshold ?? env.mlConfidenceThreshold,
      message:
        parsed.data.message ||
        (parsed.data.model_loaded
          ? 'Trained ML model is loaded and ready.'
          : 'ML service is running, but trained model weights are not loaded yet.'),
    };
  } catch (err) {
    const errName = err instanceof Error ? err.name : 'UnknownError';
    console.warn(`[ML] Health check failed (${errName}) for ${targetUrl.host}.`);
    return {
      configured: true,
      reachable: false,
      modelLoaded: false,
      status: 'unreachable',
      modelVersion: 'unloaded',
      supportedCrops: [...SUPPORTED_ML_CROPS],
      confidenceThreshold: env.mlConfidenceThreshold,
      message: 'Unable to reach the configured ML inference service right now.',
    };
  }
}

export async function runDiseaseInference(params: {
  imageBuffer: Buffer;
  filename: string;
  mimeType: string;
  crop: string;
}): Promise<DiseaseAnalysisResponse> {
  if (!env.mlInferenceUrl) {
    throw new MlServiceError(
      'ML_SERVICE_NOT_CONFIGURED',
      'The external MobileNetV2 disease classification service (ML_INFERENCE_URL) is not configured yet. Connect your separately deployed Python inference endpoint exposing POST /predict to enable image predictions.',
      503
    );
  }

  const targetUrl = validateExternalInferenceUrl(`${env.mlInferenceUrl}/predict`);
  if (!targetUrl) {
    throw new MlServiceError(
      'ML_INVALID_URL',
      'ML inference service endpoint is not configured with a valid HTTP/HTTPS URL.',
      500
    );
  }

  const headers: Record<string, string> = {};
  if (env.mlInferenceApiKey) {
    headers.Authorization = `Bearer ${env.mlInferenceApiKey}`;
  }

  const deadline = Date.now() + env.mlInferenceTimeoutMs;
  let response: Response | null = null;

  for (let attempt = 1; attempt <= MAX_INFERENCE_ATTEMPTS; attempt++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      throw new MlServiceError(
        'ML_TIMEOUT',
        'The ML inference service timed out before returning a prediction. Please try again with a smaller or clearer image.',
        504
      );
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(params.imageBuffer)], { type: params.mimeType });
    form.append('file', blob, params.filename);
    form.append('crop', params.crop);
    form.append('crop_hint', params.crop);

    const attemptStart = Date.now();
    try {
      response = await fetch(targetUrl.toString(), {
        method: 'POST',
        headers,
        body: form,
        signal: AbortSignal.timeout(remainingMs),
      });
    } catch (err) {
      const elapsedMs = Date.now() - attemptStart;
      if (
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message))
      ) {
        console.warn(
          `[ML] Predict timeout on attempt ${attempt}/${MAX_INFERENCE_ATTEMPTS} host=${targetUrl.host} elapsedMs=${elapsedMs}.`
        );
        throw new MlServiceError(
          'ML_TIMEOUT',
          'The ML inference service timed out before returning a prediction. Please try again with a smaller or clearer image.',
          504
        );
      }

      const errName = err instanceof Error ? err.name : 'UnknownError';
      console.warn(
        `[ML] Predict network error (${errName}) on attempt ${attempt}/${MAX_INFERENCE_ATTEMPTS} host=${targetUrl.host} elapsedMs=${elapsedMs}.`
      );
      if (attempt < MAX_INFERENCE_ATTEMPTS && deadline - Date.now() > MIN_RETRY_BUDGET_MS) {
        await sleep(RETRY_BACKOFF_MS);
        continue;
      }
      throw new MlServiceError(
        'ML_UPSTREAM_ERROR',
        'Unable to reach the ML inference service right now. Please try again later.',
        502
      );
    }

    if (response.ok) {
      break;
    }

    const elapsedMs = Date.now() - attemptStart;
    let upstreamCode: string | undefined;
    let upstreamError: string | undefined;
    try {
      const errBody = (await response.json()) as { code?: unknown; error?: unknown };
      if (typeof errBody?.code === 'string') upstreamCode = errBody.code;
      if (typeof errBody?.error === 'string') upstreamError = errBody.error.slice(0, 260);
    } catch {
      // ignore non-JSON upstream error body
    }

    console.warn(
      `[ML] Predict HTTP ${response.status} on attempt ${attempt}/${MAX_INFERENCE_ATTEMPTS} host=${targetUrl.host} code=${upstreamCode || 'none'} elapsedMs=${elapsedMs}.`
    );

    if (response.status === 503 && upstreamCode === 'MODEL_NOT_LOADED') {
      throw new MlServiceError(
        'MODEL_NOT_LOADED',
        upstreamError ||
          'The ML service is online, but trained model weights are not loaded yet.',
        503
      );
    }
    if (response.status === 400 || response.status === 413 || response.status === 415 || response.status === 422) {
      throw new MlServiceError(
        'ML_UPSTREAM_ERROR',
        upstreamError || 'The uploaded image or crop selection was rejected by the ML service.',
        response.status === 413 ? 413 : 400
      );
    }

    if (
      isTransientGatewayStatus(response.status) &&
      attempt < MAX_INFERENCE_ATTEMPTS &&
      deadline - Date.now() > MIN_RETRY_BUDGET_MS
    ) {
      await sleep(RETRY_BACKOFF_MS);
      continue;
    }

    throw new MlServiceError(
      'ML_UPSTREAM_ERROR',
      `ML inference service returned HTTP ${response.status}.`,
      502
    );
  }

  if (!response) {
    throw new MlServiceError(
      'ML_UPSTREAM_ERROR',
      'Unable to reach the ML inference service right now. Please try again later.',
      502
    );
  }

  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    throw new MlServiceError(
      'ML_INVALID_RESPONSE',
      'ML inference service returned non-JSON output.',
      502
    );
  }

  const parsed = mlResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new MlServiceError(
      'ML_INVALID_RESPONSE',
      'ML inference response did not match the required Khetrakshak API contract.',
      502
    );
  }

  const result = parsed.data;
  const cropMismatch = result.crop_matches === false;
  const belowThreshold = result.confidence < env.mlConfidenceThreshold;

  // Backend safety gate: never force a confident diagnosis if confidence is low or crop mismatched
  if (!result.supported) {
    return {
      ...result,
      prediction_status: 'unsupported_crop',
      requires_expert_review: true,
      uncertainty_message:
        result.uncertainty_message ||
        'This crop is not supported by the trained model. Supported crops: Tomato, Potato, Apple.',
    };
  }

  const selectedCropLower = params.crop.trim().toLowerCase();
  const filteredTopProbs = cropMismatch
    ? []
    : (result.top_probabilities || []).filter(
        (item) => item.crop.trim().toLowerCase() === selectedCropLower
      );
  const filteredSecondBest =
    cropMismatch ||
    !result.second_best_prediction ||
    result.second_best_prediction.crop.trim().toLowerCase() !== selectedCropLower
      ? null
      : result.second_best_prediction;

  if (result.prediction_status === 'uncertain' || belowThreshold || cropMismatch) {
    return {
      ...result,
      prediction:
        result.prediction_status === 'uncertain' && !cropMismatch
          ? result.prediction
          : 'Uncertain — Unable to Reliably Identify',
      prediction_status: 'uncertain',
      requires_expert_review: true,
      uncertainty_message: result.uncertainty_message || UNCERTAINTY_MESSAGE,
      top_probabilities: filteredTopProbs,
      second_best_prediction: filteredSecondBest,
      possible_symptoms:
        result.prediction_status === 'uncertain' && !cropMismatch ? result.possible_symptoms : [],
      recommended_next_steps:
        result.recommended_next_steps.length > 0
          ? result.recommended_next_steps
          : [
              'Retake a clear, sharp photo of a single affected leaf in soft natural daylight.',
              'Ensure the selected crop matches the leaf photographed (Tomato, Potato, or Apple).',
              'Consult a qualified agricultural expert or your nearest Krishi Vigyan Kendra (KVK).',
            ],
    };
  }

  return {
    ...result,
    supported_crop: result.supported_crop || result.crop,
    prediction_status: 'confident',
    uncertainty_message: null,
    top_probabilities: filteredTopProbs,
    second_best_prediction: filteredSecondBest,
  };
}
