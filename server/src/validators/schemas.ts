import { z } from 'zod';

export const languageSchema = z.enum(['en', 'hi', 'mr']);

export const growthStageSchema = z.enum([
  'sowing',
  'germination',
  'vegetative',
  'flowering',
  'fruiting',
  'grain_filling',
  'maturity',
]);

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160).transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(128),
  language: languageSchema.optional().default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160).transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const recoverSchema = z.object({
  email: z.string().trim().email().max(160),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  language: languageSchema.optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  village: z.string().trim().max(120).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
});

export const farmSchema = z.object({
  name: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  village: z.string().trim().max(120).optional().default(''),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  sizeAcres: z.number().positive().max(10000).nullable().optional().default(null),
  soilType: z.string().trim().max(60).optional().default('Loam'),
  irrigationType: z.string().trim().max(60).optional().default('Drip'),
});

export const cropSchema = z.object({
  farmId: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(80),
  variety: z.string().trim().max(80).optional().default(''),
  sowingDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  growthStage: growthStageSchema,
  areaAcres: z.number().positive().max(10000).nullable().optional().default(null),
  notes: z.string().trim().max(500).optional().default(''),
});

export const frostAssessSchema = z.object({
  farmId: z.string().trim().min(1).max(80),
  cropId: z.string().trim().min(1).max(80),
  growthStage: growthStageSchema.optional(),
});

export const assistantChatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  language: languageSchema.optional(),
  farmId: z.string().trim().max(80).nullable().optional(),
  cropId: z.string().trim().max(80).nullable().optional(),
});

export const SUPPORTED_ML_CROPS = ['Tomato', 'Potato', 'Apple'] as const;

export function normalizeSupportedMlCrop(raw: string | undefined | null): (typeof SUPPORTED_ML_CROPS)[number] | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  return SUPPORTED_ML_CROPS.find((c) => c.toLowerCase() === cleaned) || null;
}

export const classProbabilitySchema = z.object({
  label: z.string().min(1).max(160),
  crop: z.string().min(1).max(80),
  display_name: z.string().min(1).max(160),
  probability: z.number().min(0).max(1),
});

export const mlResponseSchema = z.object({
  success: z.boolean(),
  crop: z.string().min(1).max(120),
  supported_crop: z.string().max(120).optional(),
  prediction: z.string().min(1).max(160),
  confidence: z.number().min(0).max(1),
  supported: z.boolean(),
  prediction_status: z
    .enum(['confident', 'uncertain', 'unsupported_crop', 'model_not_loaded'])
    .optional(),
  model_version: z.string().min(1).max(100),
  crop_matches: z.boolean().optional(),
  uncertainty_message: z.string().max(500).nullable().optional(),
  possible_symptoms: z.array(z.string()).default([]),
  recommended_next_steps: z.array(z.string()).default([]),
  requires_expert_review: z.boolean().default(false),
  top_probabilities: z.array(classProbabilitySchema).max(10).optional(),
  second_best_prediction: classProbabilitySchema.nullable().optional(),
  reference_source: z.string().max(240).nullable().optional(),
});

export const mlHealthSchema = z.object({
  status: z.enum(['ready', 'model_not_loaded']),
  model_loaded: z.boolean(),
  model_version: z.string().max(100),
  supported_crops: z.array(z.string()).default([]),
  crop_class_counts: z.record(z.string(), z.number().int().nonnegative()).optional(),
  image_size: z.number().int().positive().max(2048).optional(),
  has_builtin_preprocessing: z.boolean().nullable().optional(),
  confidence_threshold: z.number().min(0).max(1).optional(),
  crop_mass_threshold: z.number().min(0).max(1).optional(),
  message: z.string().max(400).optional(),
});

export const diseaseExplainSchema = z.object({
  reportId: z.string().trim().min(1).max(80),
  language: languageSchema.default('en'),
});

export const coordsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  timezone: z.string().trim().max(64).optional().default('Asia/Kolkata'),
});
