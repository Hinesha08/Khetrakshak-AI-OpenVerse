import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

function clampNumber(raw: string | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!raw || !Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  mlInferenceUrl: (process.env.ML_INFERENCE_URL || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(predict|health)$/i, ''),
  mlInferenceApiKey: (process.env.ML_INFERENCE_API_KEY || '').trim(),
  mlInferenceTimeoutMs: clampNumber(process.env.ML_INFERENCE_TIMEOUT_MS, 45000, 1000, 60000),
  mlConfidenceThreshold: clampNumber(process.env.ML_CONFIDENCE_THRESHOLD, 0.65, 0, 1),
  openMeteoBaseUrl: (process.env.OPEN_METEO_BASE_URL || 'https://api.open-meteo.com/v1').trim().replace(/\/+$/, ''),
  sessionSecret: (process.env.SESSION_SECRET || '').trim() || runtimeFallbackSecret,
  smsGatewayConfigured: Boolean(process.env.SMS_API_KEY && process.env.SMS_SENDER_ID),
};

let sharedAiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  if (!env.geminiApiKey) {
    return null;
  }
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAiClient;
}
