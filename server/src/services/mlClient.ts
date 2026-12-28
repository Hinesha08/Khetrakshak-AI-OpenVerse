import { env } from '../config/env';
import { DiseaseAnalysisResponse, MlServiceHealthSummary } from '../types/index';
import { validateExternalInferenceUrl } from '../utils/security';
import { mlHealthSchema, mlResponseSchema, SUPPORTED_ML_CROPS } from '../validators/schemas';

export const UNCERTAINTY_MESSAGE =
  'Unable to reliably identify this crop condition. Please upload a clearer image or consult a qualified agricultural expert.';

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
      signal: AbortSignal.timeout(Math.min(env.mlInferenceTimeoutMs, 6000)),
    });
    if (!res.ok) {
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
  } catch {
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

  const form = new FormData();
  const blob = new Blob([new Uint8Array(params.imageBuffer)], { type: params.mimeType });
  form.append('file', blob, params.filename);
  form.append('crop', params.crop);
  form.append('crop_hint', params.crop);

  const headers: Record<string, string> = {};
  if (env.mlInferenceApiKey) {
    headers.Authorization = `Bearer ${env.mlInferenceApiKey}`;
  }

  let response: Response;
  try {
    response = await fetch(targetUrl.toString(), {
      method: 'POST',
      headers,
      body: form,
      signal: AbortSignal.timeout(env.mlInferenceTimeoutMs),
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message))
    ) {
      throw new MlServiceError(
        'ML_TIMEOUT',
        'The ML inference service timed out before returning a prediction. Please try again with a smaller or clearer image.',
        504
      );
    }
    throw new MlServiceError(
      'ML_UPSTREAM_ERROR',
      'Unable to reach the ML inference service right now. Please try again later.',
      502
    );
  }

  if (!response.ok) {
    let upstreamCode: string | undefined;
    let upstreamError: string | undefined;
    try {
      const errBody = (await response.json()) as { code?: unknown; error?: unknown };
      if (typeof errBody?.code === 'string') upstreamCode = errBody.code;
      if (typeof errBody?.error === 'string') upstreamError = errBody.error.slice(0, 260);
    } catch {
      // ignore non-JSON upstream error body
    }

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

    throw new MlServiceError(
      'ML_UPSTREAM_ERROR',
      `ML inference service returned HTTP ${response.status}.`,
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
