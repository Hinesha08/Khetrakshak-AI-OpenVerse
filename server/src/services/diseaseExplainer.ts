import { getGeminiClient } from '../config/env';
import { DiseaseReport, LanguageCode } from '../types/index';
import { classifyGeminiError, GeminiFailureReason } from './assistantService';

const LANG_LABEL: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  mr: 'Marathi (Devanagari script)',
};

export class ExplainerError extends Error {
  code: 'GEMINI_NOT_CONFIGURED' | 'NOT_EXPLAINABLE' | 'EXPLAINER_FAILED';
  statusCode: number;

  constructor(
    code: 'GEMINI_NOT_CONFIGURED' | 'NOT_EXPLAINABLE' | 'EXPLAINER_FAILED',
    message: string,
    statusCode = 503
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface ExplainReportResult {
  explanation: string;
  provider: 'gemini' | 'fallback';
  fallbackReason?: GeminiFailureReason;
}

function buildFallbackReportExplanation(
  report: DiseaseReport,
  language: LanguageCode,
  shortLabel: string
): string {
  const isUncertain =
    report.status === 'needs_review' ||
    report.result.prediction_status === 'uncertain' ||
    report.result.requires_expert_review;
  const pct = (report.result.confidence * 100).toFixed(1);
  const lines: string[] = [];

  if (language === 'hi') {
    lines.push(
      `[सहेजी गई ML रिपोर्ट का सारांश — लाइव Gemini AI अभी उपलब्ध नहीं है: ${shortLabel}]`,
      `• फसल: ${report.result.crop} | मॉडल: ${report.result.model_version}`,
      isUncertain
        ? `• स्थिति: अनिश्चित (${pct}%) — मॉडल इस छवि की भरोसेमंद पहचान नहीं कर सका। कृपया दिन की प्राकृतिक रोशनी में एक पत्ती की साफ़ फोटो दोबारा लें या स्थानीय KVK से जांच कराएं।`
        : `• ML परिणाम: ${report.result.prediction} (${pct}% कॉन्फ़िडेंस)। यह केवल निर्णय-सहायता है, अंतिम निदान नहीं।`
    );
    if (report.result.possible_symptoms.length > 0) {
      lines.push(`• संभावित लक्षण: ${report.result.possible_symptoms.join(' ')}`);
    }
    if (report.result.recommended_next_steps.length > 0) {
      lines.push(`• अगले कदम: ${report.result.recommended_next_steps.join(' ')}`);
    }
    return lines.join('\n');
  }

  if (language === 'mr') {
    lines.push(
      `[जतन केलेल्या ML अहवालाचा सारांश — थेट Gemini AI सध्या उपलब्ध नाही: ${shortLabel}]`,
      `• पीक: ${report.result.crop} | मॉडेल: ${report.result.model_version}`,
      isUncertain
        ? `• स्थिती: अनिश्चित (${pct}%) — मॉडेलला या प्रतिमेची खात्रीशीर ओळख करता आली नाही. कृपया नैसर्गिक प्रकाशात एका पानाचा स्पष्ट फोटो पुन्हा घ्या किंवा स्थानिक KVK शी संपर्क साधा.`
        : `• ML निष्कर्ष: ${report.result.prediction} (${pct}% खात्री). हा केवळ सल्ला आहे, अंतिम निदान नाही.`
    );
    if (report.result.possible_symptoms.length > 0) {
      lines.push(`• संभाव्य लक्षणे: ${report.result.possible_symptoms.join(' ')}`);
    }
    if (report.result.recommended_next_steps.length > 0) {
      lines.push(`• पुढील पावले: ${report.result.recommended_next_steps.join(' ')}`);
    }
    return lines.join('\n');
  }

  lines.push(
    `[Saved ML Report Summary — Live Gemini AI is currently unavailable: ${shortLabel}]`,
    `• Crop: ${report.result.crop} | Model: ${report.result.model_version}`,
    isUncertain
      ? `• Status: Uncertain (${pct}%) — The model could not reliably identify this condition. Please retake a clear, single-leaf photo in soft daylight or consult your local Krishi Vigyan Kendra (KVK).`
      : `• ML Result: ${report.result.prediction} (${pct}% confidence). Treat this as advisory support and confirm with a qualified agronomist or KVK.`
  );
  if (report.result.possible_symptoms.length > 0) {
    lines.push(`• Possible symptoms: ${report.result.possible_symptoms.join(' ')}`);
  }
  if (report.result.recommended_next_steps.length > 0) {
    lines.push(`• Recommended next steps: ${report.result.recommended_next_steps.join(' ')}`);
  }
  if (report.result.reference_source) {
    lines.push(`• Source: ${report.result.reference_source}`);
  }
  return lines.join('\n');
}

export async function explainDiseaseReport(
  report: DiseaseReport,
  language: LanguageCode,
  options?: {
    aiClientOverride?: {
      interactions: {
        create: (input: Record<string, unknown>) => Promise<{ output_text?: string }>;
      };
    } | null;
  }
): Promise<ExplainReportResult> {
  if (report.status === 'unsupported') {
    throw new ExplainerError(
      'NOT_EXPLAINABLE',
      'Unsupported crop reports do not have a verified ML prediction to explain.',
      400
    );
  }

  const ai =
    options?.aiClientOverride !== undefined ? options.aiClientOverride : getGeminiClient();
  if (!ai) {
    console.warn('[Gemini] Disease explainer fallback used: GEMINI_API_KEY is not configured.');
    return {
      explanation: buildFallbackReportExplanation(
        report,
        language,
        'GEMINI_API_KEY is not configured on the server'
      ),
      provider: 'fallback',
      fallbackReason: 'GEMINI_NOT_CONFIGURED',
    };
  }

  const isUncertain =
    report.status === 'needs_review' ||
    report.result.prediction_status === 'uncertain' ||
    report.result.requires_expert_review;

  const systemInstruction = `You are a farmer-friendly agricultural educator for Khetrakshak AI.
Your ONLY job is to explain an existing machine-learning scan report in clear, simple ${LANG_LABEL[language]}.

STRICT SAFETY RULES:
1. NEVER change, override, or invent a disease diagnosis. Only explain what the saved ML report states.
2. If the report is marked uncertain/needs review, clearly advise the farmer that the model could not reliably identify the condition and recommend retaking a clearer photo or consulting their local Krishi Vigyan Kendra (KVK). Do NOT guess a disease name.
3. Do NOT prescribe chemical pesticide/fungicide brand names or dosage numbers.
4. Keep the explanation concise (under 180 words), practical, and easy to read on a phone.`;

  const reportContext = JSON.stringify({
    crop: report.result.crop,
    prediction: report.result.prediction,
    prediction_status: report.result.prediction_status || (isUncertain ? 'uncertain' : 'confident'),
    confidence_percent: Number((report.result.confidence * 100).toFixed(1)),
    model_version: report.result.model_version,
    uncertainty_message: report.result.uncertainty_message || null,
    possible_symptoms: report.result.possible_symptoms,
    recommended_next_steps: report.result.recommended_next_steps,
    reference_source: report.result.reference_source || null,
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Please explain this saved crop scan report to a farmer in ${LANG_LABEL[language]}:\n${reportContext}`,
      store: false,
    });

    const text = interaction.output_text?.trim();

    if (!text) {
      throw new ExplainerError('EXPLAINER_FAILED', 'Assistant returned an empty explanation.', 502);
    }
    return {
      explanation: text,
      provider: 'gemini',
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    console.warn(`[Gemini] Disease explainer fallback used: code=${classified.code} status=${classified.statusCode}.`);
    return {
      explanation: buildFallbackReportExplanation(report, language, classified.shortLabel),
      provider: 'fallback',
      fallbackReason: classified.code,
    };
  }
}
