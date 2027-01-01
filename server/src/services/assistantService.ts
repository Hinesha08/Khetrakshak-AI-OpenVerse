import { getGeminiClient } from '../config/env';
import { LEARNING_ARTICLES } from './data/learningContent';
import { Crop, Farm, FrostReport, LanguageCode, WeatherForecast } from '../types/index';

export type GeminiFailureReason =
  | 'GEMINI_NOT_CONFIGURED'
  | 'GEMINI_FREE_TIER_UNAVAILABLE'
  | 'GEMINI_QUOTA_EXCEEDED'
  | 'GEMINI_AUTH_ERROR'
  | 'GEMINI_UPSTREAM_ERROR';

export class AssistantError extends Error {
  code: GeminiFailureReason;
  statusCode: number;
  constructor(code: GeminiFailureReason, message: string, statusCode = 503) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function classifyGeminiError(err: unknown): {
  code: GeminiFailureReason;
  statusCode: number;
  shortLabel: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();
  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : typeof (err as { statusCode?: unknown })?.statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : null;

  if (/free tier is not available|project.*not eligible|billing/i.test(rawMessage)) {
    return {
      code: 'GEMINI_FREE_TIER_UNAVAILABLE',
      statusCode: 403,
      shortLabel: 'Gemini API free tier unavailable for this project (HTTP 403)',
    };
  }
  if (status === 403 || /\b403\b|permission[_\s-]?denied|forbidden/.test(lower)) {
    return {
      code: 'GEMINI_AUTH_ERROR',
      statusCode: 403,
      shortLabel: 'Gemini API access denied (HTTP 403)',
    };
  }
  if (status === 401 || /\b401\b|api[_\s-]?key.*invalid|unauthenticated/.test(lower)) {
    return {
      code: 'GEMINI_AUTH_ERROR',
      statusCode: 401,
      shortLabel: 'Gemini API key rejected (HTTP 401)',
    };
  }
  if (status === 429 || /\b429\b|quota|rate[_\s-]?limit|resource_exhausted/.test(lower)) {
    return {
      code: 'GEMINI_QUOTA_EXCEEDED',
      statusCode: 429,
      shortLabel: 'Gemini API quota or rate limit reached (HTTP 429)',
    };
  }
  return {
    code: 'GEMINI_UPSTREAM_ERROR',
    statusCode: 502,
    shortLabel: 'Gemini API temporarily unavailable',
  };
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

function matchLearningArticles(message: string) {
  const q = message.toLowerCase();
  const matches: typeof LEARNING_ARTICLES = [];
  const wantsFrost = /frost|cold|freeze|dew|पाला|ठंड|दव|दहिवर|थंडी/.test(q);
  const wantsDisease = /blight|spot|fung|rust|scab|disease|leaf|symptom|yellow|curl|virus|रोग|झुलसा|धब्ब|पत्ती|करपा|ठिपके|पान/.test(q);
  const wantsWeather = /weather|rain|wind|spray|irrigat|water|मौसम|बारिश|सिंचाई|हवा|छिड़काव|पाऊस|वारा|फवारणी/.test(q);
  const wantsSoil = /soil|mulch|temp|root|मिट्टी|मल्च|जड़|माती|आच्छादन|मूळ/.test(q);

  for (const article of LEARNING_ARTICLES) {
    if (
      (wantsFrost && article.category === 'frost') ||
      (wantsDisease && article.category === 'disease') ||
      (wantsWeather && article.category === 'weather') ||
      (wantsSoil && article.category === 'soil')
    ) {
      matches.push(article);
    }
  }
  return matches.slice(0, 2);
}

function buildVerifiedFallbackReply(params: {
  message: string;
  language: LanguageCode;
  farm: Farm | null;
  crop: Crop | null;
  weather: WeatherForecast | null;
  latestFrost: FrostReport | null;
  shortLabel: string;
}): string {
  const { language, farm, crop, weather, latestFrost, message, shortLabel } = params;
  const lines: string[] = [];
  const matched = matchLearningArticles(message);

  if (language === 'hi') {
    lines.push(
      `[सीमित सलाह मोड — लाइव Gemini AI अभी उपलब्ध नहीं है: ${shortLabel}]`,
      `यह उत्तर किसी जेनरेटिव AI से नहीं, बल्कि आपके खेत के सत्यापित बैकएंड डेटा और Kisan Pathshala गाइड से तैयार किया गया है:`
    );
    if (farm || crop) {
      lines.push(
        `\n• संदर्भ: ${[
          farm ? `${farm.name} (${farm.district}, ${farm.state})` : null,
          crop ? `${crop.name} (${crop.growthStage})` : null,
        ]
          .filter(Boolean)
          .join(' · ')}`
      );
    }
    if (weather) {
      const c = weather.current;
      const src = weather.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo';
      const staleNote = weather.stale ? ' (कैश/पुराना डेटा)' : weather.cached ? ' (कैश)' : '';
      lines.push(
        `• मौसम (${src}${staleNote}, ${c.observedAt}): तापमान ${c.temperatureC ?? 'N/A'}°C, नमी ${c.relativeHumidityPct ?? 'N/A'}%, ओस बिंदु ${c.dewPointC ?? 'N/A'}°C, हवा ${c.windSpeedKmh ?? 'N/A'} km/h, बारिश ${c.rainMm ?? 'N/A'} mm।`
      );
    } else {
      lines.push('• लाइव मौसम डेटा अभी उपलब्ध नहीं है — कृपया अपना खेत चुनें या Weather पेज जांचें।');
    }
    if (latestFrost) {
      lines.push(
        `• पाला जोखिम स्तर (निर्धारित इंजन): ${latestFrost.riskLevel} | न्यूनतम पूर्वानुमान: ${latestFrost.minForecastTempC ?? 'N/A'}°C | जोखिम घंटे: ${latestFrost.dangerHoursCount}।`
      );
      if (latestFrost.recommendedSteps.length > 0) {
        lines.push(`  - मुख्य कदम: ${latestFrost.recommendedSteps[0]}`);
      }
    }
    if (matched.length > 0) {
      lines.push('\nसंबंधित Kisan Pathshala मार्गदर्शन:');
      for (const art of matched) {
        lines.push(`• ${art.title.hi} (${art.sourceName})`);
        for (const tip of art.keyTakeaways.hi.slice(0, 2)) {
          lines.push(`  - ${tip}`);
        }
      }
    } else {
      lines.push(
        '\nअगले कदम:',
        '• पत्तियों के लक्षण देखने के लिए Crop Scanner का उपयोग करें (टमाटर, आलू, सेब)।',
        '• पाले की जांच के लिए Frost Protection Centre खोलें।',
        '• किसी भी दवा या गंभीर लक्षण की पुष्टि नजदीकी कृषि विज्ञान केंद्र (KVK) से करें।'
      );
    }
    return lines.join('\n');
  }

  if (language === 'mr') {
    lines.push(
      `[मर्यादित सल्ला मोड — थेट Gemini AI सध्या उपलब्ध नाही: ${shortLabel}]`,
      `हे उत्तर जेनरेटिव्ह AI कडून नसून तुमच्या शेतातील सत्यापित बॅकएंड डेटा आणि Kisan Pathshala मार्गदर्शकातून तयार केले आहे:`
    );
    if (farm || crop) {
      lines.push(
        `\n• संदर्भ: ${[
          farm ? `${farm.name} (${farm.district}, ${farm.state})` : null,
          crop ? `${crop.name} (${crop.growthStage})` : null,
        ]
          .filter(Boolean)
          .join(' · ')}`
      );
    }
    if (weather) {
      const c = weather.current;
      const src = weather.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo';
      const staleNote = weather.stale ? ' (जुना कॅश डेटा)' : weather.cached ? ' (कॅश)' : '';
      lines.push(
        `• हवामान (${src}${staleNote}, ${c.observedAt}): तापमान ${c.temperatureC ?? 'N/A'}°C, आर्द्रता ${c.relativeHumidityPct ?? 'N/A'}%, दवबिंदू ${c.dewPointC ?? 'N/A'}°C, वारा ${c.windSpeedKmh ?? 'N/A'} km/h, पाऊस ${c.rainMm ?? 'N/A'} mm.`
      );
    } else {
      lines.push('• थेट हवामान डेटा सध्या उपलब्ध नाही — कृपया शेत निवडा किंवा Weather पृष्ठ तपासा.');
    }
    if (latestFrost) {
      lines.push(
        `• थंडी/दहिवर धोका स्तर: ${latestFrost.riskLevel} | किमान तापमान अंदाज: ${latestFrost.minForecastTempC ?? 'N/A'}°C | धोक्याचे तास: ${latestFrost.dangerHoursCount}.`
      );
      if (latestFrost.recommendedSteps.length > 0) {
        lines.push(`  - मुख्य उपाय: ${latestFrost.recommendedSteps[0]}`);
      }
    }
    if (matched.length > 0) {
      lines.push('\nसंबंधित Kisan Pathshala मार्गदर्शन:');
      for (const art of matched) {
        lines.push(`• ${art.title.mr} (${art.sourceName})`);
        for (const tip of art.keyTakeaways.mr.slice(0, 2)) {
          lines.push(`  - ${tip}`);
        }
      }
    } else {
      lines.push(
        '\nपुढील पावले:',
        '• पानांवरील लक्षणे तपासण्यासाठी Crop Scanner वापरा (टोमॅटो, बटाटा, सफरचंद).',
        '• दहिवर तपासणीसाठी Frost Protection Centre उघडा.',
        '• कोणतीही फवारणी किंवा गंभीर लक्षणांसाठी जवळच्या कृषी विज्ञान केंद्राशी (KVK) संपर्क साधा.'
      );
    }
    return lines.join('\n');
  }

  // English default
  lines.push(
    `[Limited Advisory Mode — Live Gemini AI is currently unavailable: ${shortLabel}]`,
    `This response is NOT from a live generative AI model. It summarizes your verified backend records and Kisan Pathshala guidance:`
  );
  if (farm || crop) {
    lines.push(
      `\n• Context: ${[
        farm ? `${farm.name} (${farm.district}, ${farm.state})` : null,
        crop ? `${crop.name} (${crop.growthStage})` : null,
      ]
        .filter(Boolean)
        .join(' · ')}`
    );
  }
  if (weather) {
    const c = weather.current;
    const src = weather.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo';
    const staleNote = weather.stale ? ' (stale cache)' : weather.cached ? ' (cached)' : '';
    lines.push(
      `• Weather (${src}${staleNote}, ${c.observedAt}): Temp ${c.temperatureC ?? 'N/A'}°C, Humidity ${c.relativeHumidityPct ?? 'N/A'}%, Dew point ${c.dewPointC ?? 'N/A'}°C, Wind ${c.windSpeedKmh ?? 'N/A'} km/h, Rain ${c.rainMm ?? 'N/A'} mm.`
    );
  } else {
    lines.push('• Live weather data was not available for this reply. Select a farm or open the Weather page.');
  }
  if (latestFrost) {
    lines.push(
      `• Frost Risk (deterministic engine): ${latestFrost.riskLevel} | Min forecast: ${latestFrost.minForecastTempC ?? 'N/A'}°C | Risk hours: ${latestFrost.dangerHoursCount}.`
    );
    if (latestFrost.recommendedSteps.length > 0) {
      lines.push(`  - Priority step: ${latestFrost.recommendedSteps[0]}`);
    }
  }
  if (matched.length > 0) {
    lines.push('\nRelevant Kisan Pathshala guidance:');
    for (const art of matched) {
      lines.push(`• ${art.title.en} (${art.sourceName})`);
      for (const tip of art.keyTakeaways.en.slice(0, 2)) {
        lines.push(`  - ${tip}`);
      }
    }
  } else {
    lines.push(
      '\nPractical next steps:',
      '• Use the Crop Scanner for Potato, Tomato, or Apple leaf photos.',
      '• Run a crop-stage check in the Frost Protection Centre.',
      '• Consult your nearest Krishi Vigyan Kendra (KVK) before applying any chemical treatment.'
    );
  }
  return lines.join('\n');
}

export interface AssistantReplyResult {
  reply: string;
  contextSummary: string | null;
  provider: 'gemini' | 'fallback';
  fallbackReason?: GeminiFailureReason;
}

export async function generateAssistantReply(params: {
  message: string;
  language: LanguageCode;
  farm: Farm | null;
  crop: Crop | null;
  weather: WeatherForecast | null;
  latestFrost: FrostReport | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  /** Optional injection strictly for unit testing primary Gemini behavior. */
  aiClientOverride?: {
    interactions: {
      create: (input: Record<string, unknown>) => Promise<{ output_text?: string }>;
    };
  } | null;
}): Promise<AssistantReplyResult> {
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
    const src = params.weather.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo';
    parts.push(
      `Live ${src} Weather (${c.observedAt}, ${c.timezone}): Temp ${c.temperatureC ?? 'N/A'}°C, Humidity ${c.relativeHumidityPct ?? 'N/A'}%, Dew point ${c.dewPointC ?? 'N/A'}°C, Wind ${c.windSpeedKmh ?? 'N/A'} km/h, Cloud cover ${c.cloudCoverPct ?? 'N/A'}%, Rain ${c.rainMm ?? 'N/A'} mm, Soil Temp 0cm ${c.soilTemperature0cmC ?? 'N/A'}°C.`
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

  const ai = params.aiClientOverride !== undefined ? params.aiClientOverride : getGeminiClient();
  if (!ai) {
    console.warn('[Gemini] Assistant fallback used: GEMINI_API_KEY is not configured.');
    const fallbackTags = [...summaryTags, 'Fallback (GEMINI_API_KEY missing)'];
    return {
      reply: buildVerifiedFallbackReply({
        message: params.message,
        language: params.language,
        farm: params.farm,
        crop: params.crop,
        weather: params.weather,
        latestFrost: params.latestFrost,
        shortLabel: 'GEMINI_API_KEY is not configured on the server',
      }),
      contextSummary: fallbackTags.join(' · '),
      provider: 'fallback',
      fallbackReason: 'GEMINI_NOT_CONFIGURED',
    };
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
      provider: 'gemini',
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    console.warn(`[Gemini] Assistant fallback used: code=${classified.code} status=${classified.statusCode}.`);
    const fallbackTags = [...summaryTags, `Fallback (${classified.code})`];
    return {
      reply: buildVerifiedFallbackReply({
        message: params.message,
        language: params.language,
        farm: params.farm,
        crop: params.crop,
        weather: params.weather,
        latestFrost: params.latestFrost,
        shortLabel: classified.shortLabel,
      }),
      contextSummary: fallbackTags.join(' · '),
      provider: 'fallback',
      fallbackReason: classified.code,
    };
  }
}
