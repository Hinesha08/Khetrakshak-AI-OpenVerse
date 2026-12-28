import { getGeminiClient } from '../config/env';
import { Crop, Farm, FrostReport, LanguageCode, WeatherForecast } from '../types/index';

export class AssistantError extends Error {
  code: 'GEMINI_NOT_CONFIGURED' | 'GEMINI_UPSTREAM_ERROR';
  statusCode: number;
  constructor(code: 'GEMINI_NOT_CONFIGURED' | 'GEMINI_UPSTREAM_ERROR', message: string, statusCode = 503) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

const LANGUAGE_NAME: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी, Devanagari script)',
  mr: 'Marathi (मराठी, Devanagari script)',
};

function buildSystemInstruction(language: LanguageCode, contextBlock: string): string {
  return [
    `You are Khetrakshak AI, a practical, respectful agricultural assistant for Indian farmers.`,
    `Respond clearly in ${LANGUAGE_NAME[language]} using simple, farmer-friendly language.`,
    `Safety & scientific integrity rules (strictly mandatory):`,
    `- Never invent weather values, rainfall numbers, temperatures, or frost forecasts. Use ONLY the verified live context provided below; if missing, explicitly state that live data was not provided and ask for the farmer's location/crop.`,
    `- Never override or contradict any deterministic frost risk classification (GREEN / YELLOW / RED) computed by the backend engine.`,
    `- Never claim certainty about a plant disease diagnosis; frame visual symptoms as possibilities requiring expert/KVK verification.`,
    `- Never prescribe unsupported chemical pesticide doses or restricted compounds. Prefer integrated pest management (IPM), sanitation, cultural steps, and Krishi Vigyan Kendra (KVK) consultation.`,
    `- Never fabricate citations or fake statistics.`,
    `- Keep answers well-structured, concise, and actionable (around 120–240 words unless detailed steps are requested).`,
    ``,
    `Verified Backend Context (read-only):`,
    contextBlock,
  ].join('\n');
}

export async function generateAssistantReply(params: {
  message: string;
  language: LanguageCode;
  farm: Farm | null;
  crop: Crop | null;
  weather: WeatherForecast | null;
  latestFrost: FrostReport | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{ reply: string; contextSummary: string | null }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new AssistantError(
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable the AI Farmer Assistant.',
      503
    );
  }

  const parts: string[] = [];
  const summaryTags: string[] = [];

  if (params.farm) {
    parts.push(
      `Farm: ${params.farm.name}, ${params.farm.district}, ${params.farm.state} (lat ${params.farm.latitude}, lon ${params.farm.longitude}), soil: ${params.farm.soilType}, irrigation: ${params.farm.irrigationType}.`
    );
    summaryTags.push(`${params.farm.district}, ${params.farm.state}`);
  } else {
    parts.push('Farm: Not selected.');
  }

  if (params.crop) {
    parts.push(
      `Selected Crop: ${params.crop.name}${params.crop.variety ? ` (${params.crop.variety})` : ''}, stage: ${params.crop.growthStage}, sown: ${params.crop.sowingDate}.`
    );
    summaryTags.push(`${params.crop.name} (${params.crop.growthStage})`);
  } else {
    parts.push('Selected Crop: Not specified.');
  }

  if (params.weather) {
    const c = params.weather.current;
    parts.push(
      `Live Open-Meteo Weather (${c.observedAt}, ${c.timezone}): Temp ${c.temperatureC ?? 'N/A'}°C, Humidity ${c.relativeHumidityPct ?? 'N/A'}%, Dew point ${c.dewPointC ?? 'N/A'}°C, Wind ${c.windSpeedKmh ?? 'N/A'} km/h, Cloud cover ${c.cloudCoverPct ?? 'N/A'}%, Rain ${c.rainMm ?? 'N/A'} mm, Soil Temp 0cm ${c.soilTemperature0cmC ?? 'N/A'}°C.`
    );
    summaryTags.push(`Weather ${c.temperatureC ?? 'N/A'}°C`);
  } else {
    parts.push('Live Weather: Unavailable.');
  }

  if (params.latestFrost) {
    parts.push(
      `Latest Deterministic Frost Assessment (${params.latestFrost.assessedAt}): Risk Level = ${params.latestFrost.riskLevel} (do not override), Min Forecast Temp = ${params.latestFrost.minForecastTempC ?? 'N/A'}°C, Danger Hours = ${params.latestFrost.dangerHoursCount}, Thresholds: Yellow <= ${params.latestFrost.thresholdRef.yellowThresholdC}°C, Red <= ${params.latestFrost.thresholdRef.redThresholdC}°C.`
    );
    summaryTags.push(`Frost: ${params.latestFrost.riskLevel}`);
  }

  const systemInstruction = buildSystemInstruction(params.language, parts.join('\n'));
  const recentHistory = params.history.slice(-6);
  const transcriptPrefix = recentHistory.length
    ? `Recent conversation:\n${recentHistory.map((m) => `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${m.content}`).join('\n')}\n\nFarmer question: `
    : '';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `${transcriptPrefix}${params.message}`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new AssistantError('GEMINI_UPSTREAM_ERROR', 'Gemini returned an empty response. Please try again.', 502);
    }

    return {
      reply: text,
      contextSummary: summaryTags.length > 0 ? summaryTags.join(' · ') : null,
    };
  } catch (err) {
    if (err instanceof AssistantError) throw err;
    const msg = err instanceof Error ? err.message : 'Upstream request failed';
    throw new AssistantError(
      'GEMINI_UPSTREAM_ERROR',
      `Could not complete AI assistant request: ${msg}`,
      502
    );
  }
}
