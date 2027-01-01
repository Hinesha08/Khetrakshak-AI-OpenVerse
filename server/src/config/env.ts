import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

function resolveSessionSecret(): string {
  const fromEnv = (process.env.SESSION_SECRET || '').trim();
  if (fromEnv) return fromEnv;

  const configuredDir = (process.env.DATA_DIR || '').trim();
  const dataDir = configuredDir
    ? path.resolve(configuredDir)
    : path.resolve(process.cwd(), 'server', 'data');
  const secretPath = path.resolve(dataDir, '.session-secret');

  try {
    if (secretPath.startsWith(dataDir + path.sep)) {
      if (fs.existsSync(secretPath)) {
        const persisted = fs.readFileSync(secretPath, 'utf8').trim();
        if (persisted.length >= 32) return persisted;
      }
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const generated = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(secretPath, generated, { encoding: 'utf8', mode: 0o600 });
      return generated;
    }
  } catch {
    // Non-fatal fallback for read-only environments.
  }

  return crypto.randomBytes(32).toString('hex');
}

const sessionSecret = resolveSessionSecret();
if (process.env.NODE_ENV === 'production' && !(process.env.SESSION_SECRET || '').trim()) {
  console.warn(
    '[Auth] SESSION_SECRET env var is not set; using persisted DATA_DIR secret file. Set SESSION_SECRET in Render for stable sessions across redeploys.'
  );
}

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
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  databaseSsl: (process.env.DATABASE_SSL || '').trim().toLowerCase(),
  sessionSecret,
  smsGatewayConfigured: Boolean(process.env.SMS_API_KEY && process.env.SMS_SENDER_ID),
};

export function setSessionSecret(nextSecret: string): void {
  if (nextSecret && nextSecret.trim().length >= 32) {
    env.sessionSecret = nextSecret.trim();
  }
}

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
