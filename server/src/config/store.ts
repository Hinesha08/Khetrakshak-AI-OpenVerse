import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseSchema, SafeUser, StoredUser } from '../types/index';

export function getDataDir(): string {
  const configured = (process.env.DATA_DIR || '').trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'server', 'data');
}

export function isCustomDataDirConfigured(): boolean {
  return Boolean((process.env.DATA_DIR || '').trim());
}

if (process.env.NODE_ENV === 'production' && !isCustomDataDirConfigured()) {
  console.warn(
    `[Store] DATA_DIR env var is not set; persisting accounts to ${getStorePath()}. On ephemeral hosts like Render without a Persistent Disk, redeploys/restarts will reset user accounts.`
  );
}

export function getStorePath(): string {
  const dir = getDataDir();
  return path.resolve(dir, 'store.json');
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

let memoryDb: DatabaseSchema | null = null;
let loadedFromPath: string | null = null;

export function resetStoreCacheForTests(): void {
  memoryDb = null;
  loadedFromPath = null;
}

export function readDb(): DatabaseSchema {
  const storePath = getStorePath();
  if (memoryDb && loadedFromPath === storePath) return memoryDb;
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    memoryDb = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      farms: Array.isArray(parsed.farms) ? parsed.farms : [],
      crops: Array.isArray(parsed.crops) ? parsed.crops : [],
      diseaseReports: Array.isArray(parsed.diseaseReports) ? parsed.diseaseReports : [],
      frostReports: Array.isArray(parsed.frostReports) ? parsed.frostReports : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
    };
    loadedFromPath = storePath;
    return memoryDb;
  } catch (err) {
    console.error(
      `[Store] Failed reading ${storePath}:`,
      err instanceof Error ? err.message : 'Unknown error'
    );
    memoryDb = { ...EMPTY_DB };
    loadedFromPath = storePath;
    return memoryDb;
  }
}

export function writeDb(db: DatabaseSchema): void {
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

export function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}
