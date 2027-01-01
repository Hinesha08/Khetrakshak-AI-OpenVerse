import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseSchema, SafeUser, StoredUser } from '../types/index';
import { env, setSessionSecret } from './env';
import {
  createPgPool,
  createSnapshot,
  DbSnapshot,
  ensureSchema,
  importJsonIntoPostgres,
  isUniqueViolation,
  loadDbFromPostgres,
  loadOrCreatePersistedSessionSecret,
  PgPoolLike,
  syncDbDiffToPostgres,
} from './postgres';

export { isUniqueViolation };

export function getDataDir(): string {
  const configured = (process.env.DATA_DIR || '').trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'server', 'data');
}

export function getStorePath(): string {
  const dir = getDataDir();
  return path.resolve(dir, 'store.json');
}

export function isCustomDataDirConfigured(): boolean {
  return Boolean((process.env.DATA_DIR || '').trim());
}

const EMPTY_DB: DatabaseSchema = {
  users: [],
  farms: [],
  crops: [],
  diseaseReports: [],
  frostReports: [],
  alerts: [],
  chatHistory: [],
  actionItems: [],
};

function cloneEmptyDb(): DatabaseSchema {
  return {
    users: [],
    farms: [],
    crops: [],
    diseaseReports: [],
    frostReports: [],
    alerts: [],
    chatHistory: [],
    actionItems: [],
  };
}

function ensureStoreFile(): { dataDir: string; storePath: string } {
  const dataDir = getDataDir();
  const storePath = getStorePath();
  if (!storePath.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid store path configuration.');
  }
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(storePath)) {
    fs.writeFileSync(storePath, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
  }
  return { dataDir, storePath };
}

function readJsonFileRaw(storePath: string): DatabaseSchema | null {
  if (!fs.existsSync(storePath)) return null;
  try {
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      farms: Array.isArray(parsed.farms) ? parsed.farms : [],
      crops: Array.isArray(parsed.crops) ? parsed.crops : [],
      diseaseReports: Array.isArray(parsed.diseaseReports) ? parsed.diseaseReports : [],
      frostReports: Array.isArray(parsed.frostReports) ? parsed.frostReports : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
    };
  } catch (err) {
    console.error(
      `[Store] Failed reading ${storePath}:`,
      err instanceof Error ? err.message : 'Unknown error'
    );
    return null;
  }
}

let pgPool: PgPoolLike | null = null;
let pgSnapshot: DbSnapshot = createSnapshot(cloneEmptyDb());
let memoryDb: DatabaseSchema | null = null;
let loadedFromPath: string | null = null;
let writeChain: Promise<void> = Promise.resolve();

export function isPostgresEnabled(): boolean {
  return pgPool !== null;
}

export function getStorageMode(): 'postgresql' | 'local_workspace' {
  return isPostgresEnabled() ? 'postgresql' : 'local_workspace';
}

export function setPostgresPoolForTests(pool: PgPoolLike | null): void {
  pgPool = pool;
  memoryDb = null;
  loadedFromPath = null;
  pgSnapshot = createSnapshot(cloneEmptyDb());
  writeChain = Promise.resolve();
}

export function resetStoreCacheForTests(): void {
  memoryDb = null;
  loadedFromPath = null;
  pgSnapshot = createSnapshot(cloneEmptyDb());
  writeChain = Promise.resolve();
}

export async function initStorage(): Promise<'postgresql' | 'local_workspace'> {
  const connectionString = env.databaseUrl;
  if (!connectionString && !pgPool) {
    if (process.env.NODE_ENV === 'production' && !isCustomDataDirConfigured()) {
      console.warn(
        `[Store] Neither DATABASE_URL nor DATA_DIR is set; persisting accounts to ${getStorePath()}. On Render Free (ephemeral disk), redeploys/restarts will reset user accounts.`
      );
    }
    return 'local_workspace';
  }

  if (!pgPool) {
    pgPool = createPgPool(connectionString, env.databaseSsl);
  }

  await ensureSchema(pgPool);

  // If an explicit SESSION_SECRET env var isn't set, persist/reuse one in Postgres so
  // login sessions remain valid across Render Free restarts and redeploys.
  if (!(process.env.SESSION_SECRET || '').trim()) {
    const persistedSecret = await loadOrCreatePersistedSessionSecret(pgPool, env.sessionSecret);
    setSessionSecret(persistedSecret);
  }

  // Safely import any pre-existing local store.json records (non-destructive, ON CONFLICT DO NOTHING).
  const jsonBackup = readJsonFileRaw(getStorePath());
  if (jsonBackup && jsonBackup.users.length > 0) {
    const imported = await importJsonIntoPostgres(pgPool, jsonBackup);
    const totalImported = Object.values(imported).reduce((s, n) => s + n, 0);
    if (totalImported > 0) {
      console.log('[Store] Imported existing store.json records into PostgreSQL:', imported);
    }
  }

  const hydrated = await loadDbFromPostgres(pgPool);
  memoryDb = hydrated;
  loadedFromPath = 'postgresql';
  pgSnapshot = createSnapshot(hydrated);
  console.log(
    `[Store] PostgreSQL storage ready (users=${hydrated.users.length}, farms=${hydrated.farms.length}, crops=${hydrated.crops.length}, diseaseReports=${hydrated.diseaseReports.length}).`
  );
  return 'postgresql';
}

export async function refreshDbFromPostgres(): Promise<DatabaseSchema> {
  if (!pgPool) return readDb();
  const hydrated = await loadDbFromPostgres(pgPool);
  memoryDb = hydrated;
  loadedFromPath = 'postgresql';
  pgSnapshot = createSnapshot(hydrated);
  return hydrated;
}

export async function closeStorage(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
}

export function readDb(): DatabaseSchema {
  if (pgPool) {
    if (!memoryDb) {
      memoryDb = cloneEmptyDb();
      loadedFromPath = 'postgresql';
    }
    return memoryDb;
  }
  const storePath = getStorePath();
  if (memoryDb && loadedFromPath === storePath) return memoryDb;
  ensureStoreFile();
  const loaded = readJsonFileRaw(storePath);
  memoryDb = loaded || cloneEmptyDb();
  loadedFromPath = storePath;
  return memoryDb;
}

function writeJsonFileAtomic(db: DatabaseSchema): void {
  const { dataDir, storePath } = ensureStoreFile();
  memoryDb = db;
  loadedFromPath = storePath;
  const tmpPath = path.resolve(
    dataDir,
    `store.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  if (!tmpPath.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid temp store path.');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, storePath);
}

export function writeDb(db: DatabaseSchema): void {
  memoryDb = db;
  if (pgPool) {
    const activePool = pgPool;
    writeChain = writeChain
      .then(async () => {
        pgSnapshot = await syncDbDiffToPostgres(activePool, pgSnapshot, db);
      })
      .catch((err) => {
        console.error(
          '[Store] PostgreSQL background write failed:',
          err instanceof Error ? err.message : 'Unknown error'
        );
      });
    return;
  }
  writeJsonFileAtomic(db);
}

export async function writeDbAsync(db: DatabaseSchema): Promise<void> {
  memoryDb = db;
  if (pgPool) {
    const activePool = pgPool;
    let thrown: unknown = null;
    writeChain = writeChain.then(async () => {
      try {
        pgSnapshot = await syncDbDiffToPostgres(activePool, pgSnapshot, db);
      } catch (err) {
        thrown = err;
        // Re-hydrate from DB on failed transaction so memoryDb never drifts from Postgres.
        try {
          const fresh = await loadDbFromPostgres(activePool);
          memoryDb = fresh;
          pgSnapshot = createSnapshot(fresh);
        } catch {
          // ignore secondary refresh error
        }
      }
    });
    await writeChain;
    if (thrown) {
      throw thrown;
    }
    return;
  }
  writeJsonFileAtomic(db);
}

export function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}
