import { getGeminiClient } from '../config/env';
import { DiseaseReport, LanguageCode } from '../types/index';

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

export async function explainDiseaseReport(
  report: DiseaseReport,
  language: LanguageCode
): Promise<string> {
  if (report.status === 'unsupported') {
    throw new ExplainerError(
      'NOT_EXPLAINABLE',
      'Unsupported crop reports do not have a verified ML prediction to explain.',
      400
    );
  }

  const ai = getGeminiClient();
  if (!ai) {
    throw new ExplainerError(
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is not configured on the server. Add it in server secrets to translate and explain verified ML predictions.',
      503
    );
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
    return text;
  } catch (err) {
    if (err instanceof ExplainerError) throw err;
    throw new ExplainerError(
      'EXPLAINER_FAILED',
      'Unable to generate an explanation right now. Please try again later.',
      502
    );
  }
}
