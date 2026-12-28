import fs from 'fs';
import path from 'path';
import { DatabaseSchema, SafeUser, StoredUser } from '../types/index';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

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

function ensureStoreFile(): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path configuration.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
  }
}

let memoryDb: DatabaseSchema | null = null;

export function readDb(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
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
    return memoryDb;
  } catch {
    memoryDb = { ...EMPTY_DB };
    return memoryDb;
  }
}

export function writeDb(db: DatabaseSchema): void {
  ensureStoreFile();
  memoryDb = db;
  const tmpPath = path.resolve(DATA_DIR, `store.${Date.now()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path.');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}
