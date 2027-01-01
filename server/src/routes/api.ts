import { Router, Response, NextFunction } from 'express';
import multer from 'multer';
import { env } from '../config/env';
import {
  getStorageMode,
  isPostgresEnabled,
  isUniqueViolation,
  readDb,
  refreshDbFromPostgres,
  toSafeUser,
  writeDbAsync,
} from '../config/store';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { AssistantError, generateAssistantReply } from '../services/assistantService';
import { explainDiseaseReport, ExplainerError } from '../services/diseaseExplainer';
import { LEARNING_ARTICLES } from '../services/data/learningContent';
import { COMMON_CROPS, INDIA_LOCATIONS } from '../services/data/locations';
import { computeFrostAssessment } from '../services/frostEngine';
import { checkMlServiceHealth, MlServiceError, runDiseaseInference } from '../services/mlClient';
import { fetchWeatherForecast, fetchWeatherHistory } from '../services/weatherService';
import {
  ActionItem,
  AlertItem,
  Crop,
  DiseaseReport,
  Farm,
  StoredUser,
} from '../types/index';
import {
  createId,
  detectImageMimeByMagicBytes,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '../utils/security';
import {
  assistantChatSchema,
  coordsQuerySchema,
  cropSchema,
  diseaseExplainSchema,
  farmSchema,
  frostAssessSchema,
  loginSchema,
  normalizeSupportedMlCrop,
  recoverSchema,
  signupSchema,
  SUPPORTED_ML_CROPS,
  updateProfileSchema,
} from '../validators/schemas';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(mime) && mime !== '' && mime !== 'application/octet-stream') {
      cb(new Error('INVALID_FILE_TYPE: Only JPG, JPEG, PNG, and WebP allowed.'));
      return;
    }
    cb(null, true);
  },
});

const asyncHandler =
  (fn: (req: AuthenticatedRequest, res: Response) => Promise<void>) =>
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

export const apiRouter = Router();

// --- Public health, reference & integration status ---
apiRouter.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'khetrakshak-api',
    mlConfigured: Boolean(env.mlInferenceUrl),
    geminiConfigured: Boolean(env.geminiApiKey),
    storageMode: getStorageMode(),
  });
});

apiRouter.get('/locations', (_req, res) => {
  res.json({ success: true, states: INDIA_LOCATIONS, commonCrops: COMMON_CROPS });
});

apiRouter.get('/integrations/status', (_req, res) => {
  res.json({
    success: true,
    integrations: {
      weather: { configured: true, provider: 'Open-Meteo' },
      gemini: { configured: Boolean(env.geminiApiKey), model: 'gemini-helium' },
      mlInference: {
        configured: Boolean(env.mlInferenceUrl),
        contract: 'POST /predict',
        supportedCrops: [...SUPPORTED_ML_CROPS],
      },
      sms: { configured: env.smsGatewayConfigured },
      storageMode: getStorageMode(),
    },
  });
});

// --- Auth ---
apiRouter.post(
  '/auth/signup',
  asyncHandler(async (req, res) => {
    const data = signupSchema.parse(req.body);
    const db = readDb();
    const existing = db.users.find((u) => u.email.trim().toLowerCase() === data.email);
    if (existing) {
      res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      return;
    }
    const now = new Date().toISOString();
    const user: StoredUser = {
      id: createId('usr'),
      name: data.name,
      email: data.email,
      passwordHash: hashPassword(data.password),
      language: data.language,
      state: '',
      district: '',
      village: '',
      latitude: null,
      longitude: null,
      onboardingCompleted: false,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    try {
      await writeDbAsync(db);
    } catch (err) {
      if (isUniqueViolation(err)) {
        res.status(409).json({ success: false, error: 'An account with this email already exists.' });
        return;
      }
      throw err;
    }
    const token = signSessionToken(user.id);
    res.status(201).json({ success: true, token, user: toSafeUser(user) });
  })
);

apiRouter.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    let db = readDb();
    let user = db.users.find((u) => u.email.trim().toLowerCase() === data.email);
    if (!user && isPostgresEnabled()) {
      db = await refreshDbFromPostgres();
      user = db.users.find((u) => u.email.trim().toLowerCase() === data.email);
    }
    if (!user || !verifyPassword(data.password, user.passwordHash)) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken(user.id);
    res.json({ success: true, token, user: toSafeUser(user) });
  })
);

apiRouter.post(
  '/auth/recover',
  asyncHandler(async (req, res) => {
    recoverSchema.parse(req.body);
    res.json({
      success: true,
      message:
        'Local workspace mode does not send outbound recovery emails. If Firebase Auth or an SMTP provider is connected in deployment, password reset links will be sent automatically.',
    });
  })
);

apiRouter.post('/auth/logout', (_req, res) => {
  res.json({ success: true });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, user: req.user });
});

// --- Farmer Profile ---
apiRouter.get('/farmer/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, profile: req.user });
});

apiRouter.put(
  '/farmer/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = updateProfileSchema.parse(req.body);
    const db = readDb();
    const idx = db.users.findIndex((u) => u.id === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Profile not found.' });
      return;
    }
    const current = db.users[idx];
    db.users[idx] = {
      ...current,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await writeDbAsync(db);
    res.json({ success: true, profile: toSafeUser(db.users[idx]) });
  })
);

// --- Farms ---
apiRouter.get('/farms', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const farms = db.farms.filter((f) => f.userId === req.user!.id);
  res.json({ success: true, farms });
});

apiRouter.post(
  '/farms',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = farmSchema.parse(req.body);
    const db = readDb();
    const now = new Date().toISOString();
    const farm: Farm = {
      id: createId('farm'),
      userId: req.user!.id,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    db.farms.push(farm);
    await writeDbAsync(db);
    res.status(201).json({ success: true, farm });
  })
);

apiRouter.put(
  '/farms/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = farmSchema.parse(req.body);
    const db = readDb();
    const idx = db.farms.findIndex((f) => f.id === req.params.id && f.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Farm not found.' });
      return;
    }
    db.farms[idx] = {
      ...db.farms[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await writeDbAsync(db);
    res.json({ success: true, farm: db.farms[idx] });
  })
);

apiRouter.delete(
  '/farms/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = readDb();
    const idx = db.farms.findIndex((f) => f.id === req.params.id && f.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Farm not found.' });
      return;
    }
    const [removed] = db.farms.splice(idx, 1);
    db.crops = db.crops.filter((c) => !(c.farmId === removed.id && c.userId === req.user!.id));
    await writeDbAsync(db);
    res.json({ success: true, deletedId: removed.id });
  })
);

// --- Crops ---
apiRouter.get('/crops', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const crops = db.crops.filter((c) => c.userId === req.user!.id);
  res.json({ success: true, crops });
});

apiRouter.post(
  '/crops',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = cropSchema.parse(req.body);
    const db = readDb();
    const farm = db.farms.find((f) => f.id === data.farmId && f.userId === req.user!.id);
    if (!farm) {
      res.status(404).json({ success: false, error: 'Selected farm not found.' });
      return;
    }
    const now = new Date().toISOString();
    const crop: Crop = {
      id: createId('crop'),
      userId: req.user!.id,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    db.crops.push(crop);
    await writeDbAsync(db);
    res.status(201).json({ success: true, crop });
  })
);

apiRouter.put(
  '/crops/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = cropSchema.parse(req.body);
    const db = readDb();
    const idx = db.crops.findIndex((c) => c.id === req.params.id && c.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Crop not found.' });
      return;
    }
    const farm = db.farms.find((f) => f.id === data.farmId && f.userId === req.user!.id);
    if (!farm) {
      res.status(404).json({ success: false, error: 'Selected farm not found.' });
      return;
    }
    db.crops[idx] = {
      ...db.crops[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await writeDbAsync(db);
    res.json({ success: true, crop: db.crops[idx] });
  })
);

// --- Weather (Open-Meteo live data) ---
apiRouter.get(
  '/weather/current',
  asyncHandler(async (req, res) => {
    const { lat, lon, timezone } = coordsQuerySchema.parse(req.query);
    try {
      const forecast = await fetchWeatherForecast(lat, lon, timezone);
      res.json({
        success: true,
        current: forecast.current,
        alerts: forecast.alerts,
        cached: forecast.cached,
        stale: Boolean(forecast.stale),
        staleReason: forecast.staleReason || null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live weather data.';
      const isRateLimited = /HTTP 429/.test(message);
      res.status(isRateLimited ? 429 : 502).json({
        success: false,
        code: isRateLimited ? 'WEATHER_RATE_LIMITED' : 'WEATHER_UPSTREAM_ERROR',
        error: message,
      });
    }
  })
);

apiRouter.get(
  '/weather/forecast',
  asyncHandler(async (req, res) => {
    const { lat, lon, timezone } = coordsQuerySchema.parse(req.query);
    try {
      const forecast = await fetchWeatherForecast(lat, lon, timezone);
      res.json({ success: true, forecast });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live weather forecast.';
      const isRateLimited = /HTTP 429/.test(message);
      res.status(isRateLimited ? 429 : 502).json({
        success: false,
        code: isRateLimited ? 'WEATHER_RATE_LIMITED' : 'WEATHER_UPSTREAM_ERROR',
        error: message,
      });
    }
  })
);

apiRouter.get(
  '/weather/history',
  asyncHandler(async (req, res) => {
    const { lat, lon, timezone } = coordsQuerySchema.parse(req.query);
    const days = Number(req.query.days || 7);
    try {
      const history = await fetchWeatherHistory(lat, lon, Number.isFinite(days) ? days : 7, timezone);
      res.json({ success: true, history });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch historical weather data.';
      const isRateLimited = /HTTP 429/.test(message);
      res.status(isRateLimited ? 429 : 502).json({
        success: false,
        code: isRateLimited ? 'WEATHER_RATE_LIMITED' : 'WEATHER_UPSTREAM_ERROR',
        error: message,
      });
    }
  })
);

// --- Frost Risk Assessment Engine ---
apiRouter.post(
  '/frost/assess',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = frostAssessSchema.parse(req.body);
    const db = readDb();
    const farm = db.farms.find((f) => f.id === data.farmId && f.userId === req.user!.id);
    if (!farm) {
      res.status(404).json({ success: false, error: 'Farm not found.' });
      return;
    }
    const crop = db.crops.find((c) => c.id === data.cropId && c.userId === req.user!.id);
    if (!crop) {
      res.status(404).json({ success: false, error: 'Crop not found.' });
      return;
    }

    let forecast;
    try {
      forecast = await fetchWeatherForecast(farm.latitude, farm.longitude, 'Asia/Kolkata');
    } catch (err) {
      res.status(502).json({
        success: false,
        error: err instanceof Error ? err.message : 'Weather service unavailable for frost assessment.',
      });
      return;
    }

    const report = computeFrostAssessment({
      userId: req.user!.id,
      farm,
      crop,
      growthStage: data.growthStage,
      forecast,
    });

    db.frostReports.unshift(report);
    db.frostReports = db.frostReports.slice(0, 100);

    // Generate alert & action items when YELLOW or RED
    if (report.riskLevel === 'YELLOW' || report.riskLevel === 'RED') {
      const alert: AlertItem = {
        id: createId('alt'),
        userId: req.user!.id,
        type: 'frost',
        severity: report.riskLevel === 'RED' ? 'critical' : 'warning',
        title: `${report.riskLevel === 'RED' ? 'High' : 'Elevated'} Frost Risk: ${report.cropName}`,
        message: `${report.farmName} drops to ${report.minForecastTempC?.toFixed(1) ?? 'N/A'}°C (${report.dangerHoursCount} window hour(s)).`,
        relatedId: report.id,
        isRead: false,
        deliveryChannel: 'in_app',
        createdAt: new Date().toISOString(),
      };
      db.alerts.unshift(alert);

      const action: ActionItem = {
        id: createId('act'),
        userId: req.user!.id,
        sourceType: 'frost',
        sourceId: report.id,
        title: `Frost protection plan for ${report.cropName} (${report.farmName})`,
        whyItMatters: report.reasons[0] || 'Forecast temperatures reach crop sensitivity thresholds.',
        steps: report.recommendedSteps,
        timing: report.dangerWindowStart
          ? `Before ${report.dangerWindowStart.replace('T', ' ')}`
          : 'Before sunset today',
        severity: report.riskLevel === 'RED' ? 'high' : 'medium',
        sourceRef: report.thresholdRef.sourceReference,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      db.actionItems.unshift(action);
    }

    await writeDbAsync(db);
    res.status(201).json({ success: true, report });
  })
);

apiRouter.get('/frost/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const reports = db.frostReports.filter((r) => r.userId === req.user!.id);
  res.json({ success: true, reports });
});

// --- Crop Disease Analysis (external FastAPI MobileNetV2 ML service) ---
apiRouter.get(
  '/disease/health',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const health = await checkMlServiceHealth();
    res.json({ success: true, health });
  })
);

apiRouter.post(
  '/disease/analyze',
  requireAuth,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        success: false,
        code: 'MISSING_IMAGE',
        error: 'Please provide a crop photograph (JPG, PNG, or WebP).',
      });
      return;
    }

    const detectedMime = detectImageMimeByMagicBytes(file.buffer);
    if (!detectedMime) {
      res.status(400).json({
        success: false,
        code: 'INVALID_IMAGE',
        error: 'Uploaded file does not match a valid JPG, PNG, or WebP image signature.',
      });
      return;
    }

    const rawCrop =
      (typeof req.body?.crop === 'string' && req.body.crop.trim()) ||
      (typeof req.body?.cropName === 'string' && req.body.cropName.trim()) ||
      '';
    const canonicalCrop = normalizeSupportedMlCrop(rawCrop);
    if (!canonicalCrop) {
      res.status(400).json({
        success: false,
        code: 'UNSUPPORTED_CROP',
        error: `Unsupported crop '${rawCrop || 'Unspecified'}'. Initial ML model development supports: ${SUPPORTED_ML_CROPS.join(', ')}.`,
        supportedCrops: [...SUPPORTED_ML_CROPS],
      });
      return;
    }

    const cropId = typeof req.body?.cropId === 'string' && req.body.cropId.trim() ? req.body.cropId.trim() : null;
    const farmId = typeof req.body?.farmId === 'string' && req.body.farmId.trim() ? req.body.farmId.trim() : null;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 500) : '';

    // Enforce ownership if linked farm or crop record IDs were provided
    const db = readDb();
    if (farmId && !db.farms.some((f) => f.id === farmId && f.userId === req.user!.id)) {
      res.status(404).json({ success: false, error: 'Selected farm not found.' });
      return;
    }
    if (cropId && !db.crops.some((c) => c.id === cropId && c.userId === req.user!.id)) {
      res.status(404).json({ success: false, error: 'Selected crop record not found.' });
      return;
    }

    try {
      const mlResult = await runDiseaseInference({
        imageBuffer: file.buffer,
        filename: file.originalname || 'crop-scan.jpg',
        mimeType: detectedMime,
        crop: canonicalCrop,
      });

      const status: DiseaseReport['status'] =
        !mlResult.supported || mlResult.prediction_status === 'unsupported_crop'
          ? 'unsupported'
          : mlResult.prediction_status === 'uncertain' ||
              mlResult.requires_expert_review ||
              mlResult.confidence < env.mlConfidenceThreshold
            ? 'needs_review'
            : 'completed';

      const report: DiseaseReport = {
        id: createId('dis'),
        userId: req.user!.id,
        farmId,
        cropId,
        cropName: mlResult.crop || canonicalCrop,
        imageFilename: file.originalname || 'crop-scan.jpg',
        imageMimeType: detectedMime,
        imageSizeBytes: file.size,
        userDescription: description,
        status,
        result: mlResult,
        createdAt: new Date().toISOString(),
      };
      db.diseaseReports.unshift(report);
      db.diseaseReports = db.diseaseReports.slice(0, 200);

      if (mlResult.recommended_next_steps.length > 0 && status === 'completed') {
        db.actionItems.unshift({
          id: createId('act'),
          userId: req.user!.id,
          sourceType: 'disease',
          sourceId: report.id,
          title: `Follow-up for ${mlResult.crop}: ${mlResult.prediction}`,
          whyItMatters: `ML model (${mlResult.model_version}) flagged potential signs of ${mlResult.prediction}. Verify in the field with an expert.`,
          steps: mlResult.recommended_next_steps,
          timing: 'Within 24–48 hours',
          severity: 'medium',
          sourceRef: mlResult.reference_source || `ML Inference Service (${mlResult.model_version})`,
          completed: false,
          createdAt: new Date().toISOString(),
        });
      }

      await writeDbAsync(db);
      res.status(201).json({ success: true, report });
    } catch (err) {
      if (err instanceof MlServiceError) {
        res.status(err.statusCode).json({
          success: false,
          code: err.code,
          error: err.message,
          supportedCrops: [...SUPPORTED_ML_CROPS],
        });
        return;
      }
      throw err;
    }
  })
);

apiRouter.post(
  '/disease/explain',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = diseaseExplainSchema.parse(req.body);
    const db = readDb();
    const report = db.diseaseReports.find(
      (r) => r.id === data.reportId && r.userId === req.user!.id
    );
    if (!report) {
      res.status(404).json({ success: false, error: 'Disease scan report not found.' });
      return;
    }

    try {
      const { explanation, provider, fallbackReason } = await explainDiseaseReport(
        report,
        data.language
      );
      res.json({
        success: true,
        reportId: report.id,
        language: data.language,
        explanation,
        provider,
        ...(fallbackReason ? { fallbackReason } : {}),
        disclaimer:
          provider === 'fallback'
            ? 'Structured summary generated from the saved ML report because live Gemini AI is unavailable. Does not replace or override the classifier or a qualified agronomist.'
            : 'Plain-language explanation of the saved ML scan report only. Does not replace or override the classifier or a qualified agronomist.',
      });
    } catch (err) {
      if (err instanceof ExplainerError) {
        res.status(err.statusCode).json({
          success: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      throw err;
    }
  })
);

apiRouter.get('/disease/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const reports = db.diseaseReports.filter((r) => r.userId === req.user!.id);
  res.json({ success: true, reports });
});

// --- Action Planner ---
apiRouter.get('/actions', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const actions = db.actionItems.filter((a) => a.userId === req.user!.id);
  res.json({ success: true, actions });
});

apiRouter.put(
  '/actions/:id/toggle',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = readDb();
    const idx = db.actionItems.findIndex((a) => a.id === req.params.id && a.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Action item not found.' });
      return;
    }
    db.actionItems[idx].completed = !db.actionItems[idx].completed;
    await writeDbAsync(db);
    res.json({ success: true, action: db.actionItems[idx] });
  })
);

// --- Gemini AI Farmer Assistant ---
apiRouter.get('/assistant/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const messages = db.chatHistory.filter((m) => m.userId === req.user!.id).slice(-50);
  res.json({ success: true, messages });
});

apiRouter.post(
  '/assistant/chat',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = assistantChatSchema.parse(req.body);
    const db = readDb();
    const language = data.language || req.user!.language || 'en';

    const farm = data.farmId
      ? db.farms.find((f) => f.id === data.farmId && f.userId === req.user!.id) || null
      : db.farms.find((f) => f.userId === req.user!.id) || null;

    const crop = data.cropId
      ? db.crops.find((c) => c.id === data.cropId && c.userId === req.user!.id) || null
      : farm
        ? db.crops.find((c) => c.farmId === farm.id && c.userId === req.user!.id) || null
        : null;

    let weather = null;
    if (farm) {
      try {
        weather = await fetchWeatherForecast(farm.latitude, farm.longitude, 'Asia/Kolkata');
      } catch {
        weather = null;
      }
    }

    const latestFrost =
      crop && farm
        ? db.frostReports.find(
            (r) => r.userId === req.user!.id && r.farmId === farm.id && r.cropId === crop.id
          ) || null
        : db.frostReports.find((r) => r.userId === req.user!.id) || null;

    const userHistory = db.chatHistory
      .filter((m) => m.userId === req.user!.id)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const { reply, contextSummary, provider, fallbackReason } = await generateAssistantReply({
        message: data.message,
        language,
        farm,
        crop,
        weather,
        latestFrost,
        history: userHistory,
      });

      const now = new Date().toISOString();
      const userMsg = {
        id: createId('msg'),
        userId: req.user!.id,
        role: 'user' as const,
        content: data.message,
        language,
        contextSummary: null,
        createdAt: now,
      };
      const assistantMsg = {
        id: createId('msg'),
        userId: req.user!.id,
        role: 'assistant' as const,
        content: reply,
        language,
        contextSummary,
        createdAt: new Date().toISOString(),
      };
      db.chatHistory.push(userMsg, assistantMsg);
      db.chatHistory = db.chatHistory.slice(-200);
      await writeDbAsync(db);

      res.json({
        success: true,
        provider,
        ...(fallbackReason ? { fallbackReason } : {}),
        userMessage: userMsg,
        assistantMessage: assistantMsg,
      });
    } catch (err) {
      if (err instanceof AssistantError) {
        res.status(err.statusCode).json({
          success: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      throw err;
    }
  })
);

// --- Alerts ---
apiRouter.get('/alerts', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const alerts = db.alerts.filter((a) => a.userId === req.user!.id);
  res.json({
    success: true,
    alerts,
    smsDeliveryAvailable: env.smsGatewayConfigured,
  });
});

apiRouter.put(
  '/alerts/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = readDb();
    const idx = db.alerts.findIndex((a) => a.id === req.params.id && a.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: 'Alert not found.' });
      return;
    }
    db.alerts[idx].isRead = true;
    await writeDbAsync(db);
    res.json({ success: true, alert: db.alerts[idx] });
  })
);

// --- Kisan Pathshala Learning ---
apiRouter.get('/learning', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  let items = LEARNING_ARTICLES;
  if (category && category !== 'all') {
    items = items.filter((a) => a.category === category);
  }
  if (search) {
    items = items.filter(
      (a) =>
        a.title.en.toLowerCase().includes(search) ||
        a.title.hi.toLowerCase().includes(search) ||
        a.title.mr.toLowerCase().includes(search) ||
        a.summary.en.toLowerCase().includes(search) ||
        a.sourceName.toLowerCase().includes(search)
    );
  }
  res.json({ success: true, articles: items });
});

apiRouter.get('/learning/:id', (req, res) => {
  const article = LEARNING_ARTICLES.find((a) => a.id === req.params.id || a.slug === req.params.id);
  if (!article) {
    res.status(404).json({ success: false, error: 'Article not found.' });
    return;
  }
  res.json({ success: true, article });
});
