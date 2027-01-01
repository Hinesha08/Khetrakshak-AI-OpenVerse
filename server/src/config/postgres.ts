import fs from 'fs';
import path from 'path';
import { Pool, PoolClient, PoolConfig } from 'pg';
import {
  ActionItem,
  AlertItem,
  ChatMessage,
  Crop,
  DatabaseSchema,
  DiseaseReport,
  Farm,
  FrostReport,
  LanguageCode,
  StoredUser,
} from '../types/index';

export interface PgQueryResult<T = Record<string, any>> {
  rows: T[];
  rowCount?: number | null;
}

export interface PgClientLike {
  query<T = Record<string, any>>(text: string, values?: unknown[]): Promise<PgQueryResult<T>>;
  release: () => void;
}

export interface PgPoolLike {
  query<T = Record<string, any>>(text: string, values?: unknown[]): Promise<PgQueryResult<T>>;
  connect(): Promise<PgClientLike>;
  end(): Promise<void>;
}

export function isUniqueViolation(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      (err as { code?: unknown }).code === '23505'
  );
}

function shouldUseSsl(connectionString: string, sslOverride: string): PoolConfig['ssl'] {
  if (sslOverride === 'false' || sslOverride === 'disable' || sslOverride === '0') {
    return false;
  }
  if (sslOverride === 'verify' || sslOverride === 'strict') {
    return { rejectUnauthorized: true };
  }
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
  } catch {
    // Default to SSL for remote connection strings (Supabase/Neon/Render)
  }
  return { rejectUnauthorized: false };
}

export function createPgPool(connectionString: string, sslOverride = ''): Pool {
  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString, sslOverride),
    max: 5, // Friendly to Render Free + Supabase/Neon connection pools
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  });
  pool.on('error', (err) => {
    console.error('[Postgres] Unexpected idle client error:', err.message);
  });
  return pool;
}

export async function ensureSchema(executor: Pick<PgPoolLike, 'query'>): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), 'server', 'sql', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await executor.query(sql);
}

function toIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

function toNumOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function mapUserRow(r: Record<string, any>): StoredUser {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    passwordHash: String(r.password_hash),
    language: (r.language === 'hi' || r.language === 'mr' ? r.language : 'en') as LanguageCode,
    state: String(r.state || ''),
    district: String(r.district || ''),
    village: String(r.village || ''),
    latitude: toNumOrNull(r.latitude),
    longitude: toNumOrNull(r.longitude),
    onboardingCompleted: Boolean(r.onboarding_completed),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

function mapFarmRow(r: Record<string, any>): Farm {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name),
    state: String(r.state),
    district: String(r.district),
    village: String(r.village || ''),
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    sizeAcres: toNumOrNull(r.size_acres),
    soilType: String(r.soil_type || 'Loam'),
    irrigationType: String(r.irrigation_type || 'Drip'),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

function mapCropRow(r: Record<string, any>): Crop {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    farmId: String(r.farm_id),
    name: String(r.name),
    variety: String(r.variety || ''),
    sowingDate: String(r.sowing_date),
    growthStage: r.growth_stage as Crop['growthStage'],
    areaAcres: toNumOrNull(r.area_acres),
    notes: String(r.notes || ''),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

function mapDiseaseRow(r: Record<string, any>): DiseaseReport {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    farmId: r.farm_id ? String(r.farm_id) : null,
    cropId: r.crop_id ? String(r.crop_id) : null,
    cropName: String(r.crop_name),
    imageFilename: String(r.image_filename),
    imageMimeType: String(r.image_mime_type),
    imageSizeBytes: Number(r.image_size_bytes),
    userDescription: String(r.user_description || ''),
    status: r.status as DiseaseReport['status'],
    result:
      typeof r.result_json === 'string' ? JSON.parse(r.result_json) : r.result_json,
    createdAt: toIso(r.created_at),
  };
}

function mapFrostRow(r: Record<string, any>): FrostReport {
  const payload = typeof r.report_json === 'string' ? JSON.parse(r.report_json) : r.report_json;
  return payload as FrostReport;
}

function mapAlertRow(r: Record<string, any>): AlertItem {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    type: r.type as AlertItem['type'],
    severity: r.severity as AlertItem['severity'],
    title: String(r.title),
    message: String(r.message),
    relatedId: r.related_id ? String(r.related_id) : null,
    isRead: Boolean(r.is_read),
    deliveryChannel: 'in_app',
    createdAt: toIso(r.created_at),
  };
}

function mapChatRow(r: Record<string, any>): ChatMessage {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    role: r.role as ChatMessage['role'],
    content: String(r.content),
    language: (r.language === 'hi' || r.language === 'mr' ? r.language : 'en') as LanguageCode,
    contextSummary: r.context_summary ? String(r.context_summary) : null,
    createdAt: toIso(r.created_at),
  };
}

function mapActionRow(r: Record<string, any>): ActionItem {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    sourceType: r.source_type as ActionItem['sourceType'],
    sourceId: r.source_id ? String(r.source_id) : null,
    title: String(r.title),
    whyItMatters: String(r.why_it_matters),
    steps: typeof r.steps_json === 'string' ? JSON.parse(r.steps_json) : r.steps_json,
    timing: String(r.timing),
    severity: r.severity as ActionItem['severity'],
    sourceRef: String(r.source_ref),
    completed: Boolean(r.completed),
    createdAt: toIso(r.created_at),
  };
}

export async function loadDbFromPostgres(pool: Pick<PgPoolLike, 'query'>): Promise<DatabaseSchema> {
  const [users, farms, crops, disease, frost, alerts, chats, actions] = await Promise.all([
    pool.query('SELECT * FROM users ORDER BY created_at ASC'),
    pool.query('SELECT * FROM farms ORDER BY created_at ASC'),
    pool.query('SELECT * FROM crops ORDER BY created_at ASC'),
    pool.query('SELECT * FROM disease_reports ORDER BY created_at DESC'),
    pool.query('SELECT * FROM frost_reports ORDER BY assessed_at DESC'),
    pool.query('SELECT * FROM alerts ORDER BY created_at DESC'),
    pool.query('SELECT * FROM chat_messages ORDER BY created_at ASC'),
    pool.query('SELECT * FROM action_items ORDER BY created_at DESC'),
  ]);

  return {
    users: users.rows.map(mapUserRow),
    farms: farms.rows.map(mapFarmRow),
    crops: crops.rows.map(mapCropRow),
    diseaseReports: disease.rows.map(mapDiseaseRow),
    frostReports: frost.rows.map(mapFrostRow),
    alerts: alerts.rows.map(mapAlertRow),
    chatHistory: chats.rows.map(mapChatRow),
    actionItems: actions.rows.map(mapActionRow),
  };
}

async function upsertUser(client: PgClientLike, u: StoredUser, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        password_hash = EXCLUDED.password_hash,
        language = EXCLUDED.language,
        state = EXCLUDED.state,
        district = EXCLUDED.district,
        village = EXCLUDED.village,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        onboarding_completed = EXCLUDED.onboarding_completed,
        updated_at = EXCLUDED.updated_at`
    : 'ON CONFLICT DO NOTHING';
  const res = await client.query(
    `INSERT INTO users (id, name, email, password_hash, language, state, district, village, latitude, longitude, onboarding_completed, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ${conflictClause}`,
    [
      u.id,
      u.name,
      u.email.trim().toLowerCase(),
      u.passwordHash,
      u.language,
      u.state,
      u.district,
      u.village,
      u.latitude,
      u.longitude,
      u.onboardingCompleted,
      u.createdAt,
      u.updatedAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertFarm(client: PgClientLike, f: Farm, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        state = EXCLUDED.state,
        district = EXCLUDED.district,
        village = EXCLUDED.village,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        size_acres = EXCLUDED.size_acres,
        soil_type = EXCLUDED.soil_type,
        irrigation_type = EXCLUDED.irrigation_type,
        updated_at = EXCLUDED.updated_at`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO farms (id, user_id, name, state, district, village, latitude, longitude, size_acres, soil_type, irrigation_type, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ${conflictClause}`,
    [
      f.id,
      f.userId,
      f.name,
      f.state,
      f.district,
      f.village,
      f.latitude,
      f.longitude,
      f.sizeAcres,
      f.soilType,
      f.irrigationType,
      f.createdAt,
      f.updatedAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertCrop(client: PgClientLike, c: Crop, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET
        farm_id = EXCLUDED.farm_id,
        name = EXCLUDED.name,
        variety = EXCLUDED.variety,
        sowing_date = EXCLUDED.sowing_date,
        growth_stage = EXCLUDED.growth_stage,
        area_acres = EXCLUDED.area_acres,
        notes = EXCLUDED.notes,
        updated_at = EXCLUDED.updated_at`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO crops (id, user_id, farm_id, name, variety, sowing_date, growth_stage, area_acres, notes, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ${conflictClause}`,
    [
      c.id,
      c.userId,
      c.farmId,
      c.name,
      c.variety,
      c.sowingDate,
      c.growthStage,
      c.areaAcres,
      c.notes,
      c.createdAt,
      c.updatedAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertDiseaseReport(client: PgClientLike, r: DiseaseReport, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        user_description = EXCLUDED.user_description,
        result_json = EXCLUDED.result_json`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO disease_reports (id, user_id, farm_id, crop_id, crop_name, image_filename, image_mime_type, image_size_bytes, user_description, status, result_json, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12) ${conflictClause}`,
    [
      r.id,
      r.userId,
      r.farmId,
      r.cropId,
      r.cropName,
      r.imageFilename,
      r.imageMimeType,
      r.imageSizeBytes,
      r.userDescription,
      r.status,
      JSON.stringify(r.result),
      r.createdAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertFrostReport(client: PgClientLike, r: FrostReport, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET
        risk_level = EXCLUDED.risk_level,
        min_forecast_temp_c = EXCLUDED.min_forecast_temp_c,
        report_json = EXCLUDED.report_json`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO frost_reports (id, user_id, farm_id, crop_id, farm_name, crop_name, growth_stage, latitude, longitude, risk_level, min_forecast_temp_c, report_json, assessed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13) ${conflictClause}`,
    [
      r.id,
      r.userId,
      r.farmId,
      r.cropId,
      r.farmName,
      r.cropName,
      r.growthStage,
      r.latitude,
      r.longitude,
      r.riskLevel,
      r.minForecastTempC,
      JSON.stringify(r),
      r.assessedAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertAlert(client: PgClientLike, a: AlertItem, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET is_read = EXCLUDED.is_read`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO alerts (id, user_id, type, severity, title, message, related_id, is_read, delivery_channel, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ${conflictClause}`,
    [
      a.id,
      a.userId,
      a.type,
      a.severity,
      a.title,
      a.message,
      a.relatedId,
      a.isRead,
      a.deliveryChannel,
      a.createdAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertChat(client: PgClientLike, m: ChatMessage, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, context_summary = EXCLUDED.context_summary`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO chat_messages (id, user_id, role, content, language, context_summary, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ${conflictClause}`,
    [m.id, m.userId, m.role, m.content, m.language, m.contextSummary, m.createdAt]
  );
  return (res.rowCount ?? 0) > 0;
}

async function upsertAction(client: PgClientLike, a: ActionItem, doUpdate: boolean): Promise<boolean> {
  const conflictClause = doUpdate
    ? `ON CONFLICT (id) DO UPDATE SET completed = EXCLUDED.completed`
    : 'ON CONFLICT (id) DO NOTHING';
  const res = await client.query(
    `INSERT INTO action_items (id, user_id, source_type, source_id, title, why_it_matters, steps_json, timing, severity, source_ref, completed, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12) ${conflictClause}`,
    [
      a.id,
      a.userId,
      a.sourceType,
      a.sourceId,
      a.title,
      a.whyItMatters,
      JSON.stringify(a.steps),
      a.timing,
      a.severity,
      a.sourceRef,
      a.completed,
      a.createdAt,
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

export interface MigrationCounts {
  users: number;
  farms: number;
  crops: number;
  diseaseReports: number;
  frostReports: number;
  alerts: number;
  chatHistory: number;
  actionItems: number;
}

/**
 * Safely imports records from an existing JSON store into PostgreSQL using
 * ON CONFLICT DO NOTHING so existing database rows are never overwritten or deleted.
 */
export async function importJsonIntoPostgres(
  pool: PgPoolLike,
  jsonDb: DatabaseSchema
): Promise<MigrationCounts> {
  const counts: MigrationCounts = {
    users: 0,
    farms: 0,
    crops: 0,
    diseaseReports: 0,
    frostReports: 0,
    alerts: 0,
    chatHistory: 0,
    actionItems: 0,
  };
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingUsersRes = await client.query('SELECT id FROM users');
    const validUserIds = new Set(existingUsersRes.rows.map((r) => String(r.id)));
    for (const u of jsonDb.users) {
      if (await upsertUser(client, u, false)) {
        counts.users += 1;
        validUserIds.add(u.id);
      }
    }

    const existingFarmsRes = await client.query('SELECT id FROM farms');
    const validFarmIds = new Set(existingFarmsRes.rows.map((r) => String(r.id)));
    for (const f of jsonDb.farms) {
      if (!validUserIds.has(f.userId)) continue;
      if (await upsertFarm(client, f, false)) {
        counts.farms += 1;
        validFarmIds.add(f.id);
      }
    }

    for (const c of jsonDb.crops) {
      if (!validUserIds.has(c.userId) || !validFarmIds.has(c.farmId)) continue;
      if (await upsertCrop(client, c, false)) counts.crops += 1;
    }

    for (const r of jsonDb.diseaseReports) {
      if (!validUserIds.has(r.userId)) continue;
      if (await upsertDiseaseReport(client, r, false)) counts.diseaseReports += 1;
    }

    for (const r of jsonDb.frostReports) {
      if (!validUserIds.has(r.userId)) continue;
      if (await upsertFrostReport(client, r, false)) counts.frostReports += 1;
    }

    for (const a of jsonDb.alerts) {
      if (!validUserIds.has(a.userId)) continue;
      if (await upsertAlert(client, a, false)) counts.alerts += 1;
    }

    for (const m of jsonDb.chatHistory) {
      if (!validUserIds.has(m.userId)) continue;
      if (await upsertChat(client, m, false)) counts.chatHistory += 1;
    }

    for (const a of jsonDb.actionItems) {
      if (!validUserIds.has(a.userId)) continue;
      if (await upsertAction(client, a, false)) counts.actionItems += 1;
    }

    await client.query('COMMIT');
    return counts;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function diffCollection<T extends { id: string }>(
  prev: Map<string, string>,
  next: T[]
): { changed: T[]; removedIds: string[] } {
  const nextIds = new Set<string>();
  const changed: T[] = [];
  for (const item of next) {
    nextIds.add(item.id);
    const serialized = JSON.stringify(item);
    if (prev.get(item.id) !== serialized) {
      changed.push(item);
    }
  }
  const removedIds: string[] = [];
  for (const id of prev.keys()) {
    if (!nextIds.has(id)) removedIds.push(id);
  }
  return { changed, removedIds };
}

export type DbSnapshot = {
  [K in keyof DatabaseSchema]: Map<string, string>;
};

export function createSnapshot(db: DatabaseSchema): DbSnapshot {
  const toMap = <T extends { id: string }>(arr: T[]) => {
    const map = new Map<string, string>();
    for (const item of arr) {
      map.set(item.id, JSON.stringify(item));
    }
    return map;
  };
  return {
    users: toMap(db.users),
    farms: toMap(db.farms),
    crops: toMap(db.crops),
    diseaseReports: toMap(db.diseaseReports),
    frostReports: toMap(db.frostReports),
    alerts: toMap(db.alerts),
    chatHistory: toMap(db.chatHistory),
    actionItems: toMap(db.actionItems),
  };
}

export async function syncDbDiffToPostgres(
  pool: PgPoolLike,
  prev: DbSnapshot,
  next: DatabaseSchema
): Promise<DbSnapshot> {
  const usersDiff = diffCollection(prev.users, next.users);
  const farmsDiff = diffCollection(prev.farms, next.farms);
  const cropsDiff = diffCollection(prev.crops, next.crops);
  const diseaseDiff = diffCollection(prev.diseaseReports, next.diseaseReports);
  const frostDiff = diffCollection(prev.frostReports, next.frostReports);
  const alertsDiff = diffCollection(prev.alerts, next.alerts);
  const chatsDiff = diffCollection(prev.chatHistory, next.chatHistory);
  const actionsDiff = diffCollection(prev.actionItems, next.actionItems);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const u of usersDiff.changed) await upsertUser(client, u, true);
    for (const f of farmsDiff.changed) await upsertFarm(client, f, true);
    for (const c of cropsDiff.changed) await upsertCrop(client, c, true);
    for (const r of diseaseDiff.changed) await upsertDiseaseReport(client, r, true);
    for (const r of frostDiff.changed) await upsertFrostReport(client, r, true);
    for (const a of alertsDiff.changed) await upsertAlert(client, a, true);
    for (const m of chatsDiff.changed) await upsertChat(client, m, true);
    for (const a of actionsDiff.changed) await upsertAction(client, a, true);

    // Delete in child-first order only for explicitly removed IDs
    const deleteIds = async (table: string, ids: string[]) => {
      for (const id of ids) {
        await client.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
      }
    };
    await deleteIds('crops', cropsDiff.removedIds);
    await deleteIds('farms', farmsDiff.removedIds);
    await deleteIds('disease_reports', diseaseDiff.removedIds);
    await deleteIds('frost_reports', frostDiff.removedIds);
    await deleteIds('alerts', alertsDiff.removedIds);
    await deleteIds('chat_messages', chatsDiff.removedIds);
    await deleteIds('action_items', actionsDiff.removedIds);
    await deleteIds('users', usersDiff.removedIds);

    await client.query('COMMIT');
    return createSnapshot(next);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function loadOrCreatePersistedSessionSecret(
  pool: Pick<PgPoolLike, 'query'>,
  candidateSecret: string
): Promise<string> {
  await pool.query(
    `INSERT INTO app_metadata (key, value, updated_at)
     VALUES ('session_secret', $1, NOW())
     ON CONFLICT (key) DO NOTHING`,
    [candidateSecret]
  );
  const res = await pool.query<{ value: string }>(
    `SELECT value FROM app_metadata WHERE key = 'session_secret'`
  );
  return res.rows[0]?.value || candidateSecret;
}

export type _UnusedPoolClient = PoolClient;
