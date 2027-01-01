/**
 * One-time safe import script: copies existing server/data/store.json records
 * into PostgreSQL (DATABASE_URL) using ON CONFLICT DO NOTHING.
 * Never deletes, modifies, or resets existing JSON or PostgreSQL data.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." npx tsx server/scripts/migrate_json_to_pg.ts
 */
import fs from 'fs';
import path from 'path';
import { env } from '../src/config/env';
import { createPgPool, ensureSchema, importJsonIntoPostgres } from '../src/config/postgres';
import { DatabaseSchema } from '../src/types/index';

async function main() {
  if (!env.databaseUrl) {
    console.error('ERROR: DATABASE_URL environment variable is required.');
    process.exit(1);
  }

  const dataDir = (process.env.DATA_DIR || '').trim()
    ? path.resolve((process.env.DATA_DIR || '').trim())
    : path.resolve(process.cwd(), 'server', 'data');
  const storePath = path.resolve(dataDir, 'store.json');

  if (!fs.existsSync(storePath)) {
    console.log(`No store.json found at ${storePath}; nothing to import.`);
    return;
  }

  const raw = fs.readFileSync(storePath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
  const jsonDb: DatabaseSchema = {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    farms: Array.isArray(parsed.farms) ? parsed.farms : [],
    crops: Array.isArray(parsed.crops) ? parsed.crops : [],
    diseaseReports: Array.isArray(parsed.diseaseReports) ? parsed.diseaseReports : [],
    frostReports: Array.isArray(parsed.frostReports) ? parsed.frostReports : [],
    alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
    actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
  };

  const pool = createPgPool(env.databaseUrl, env.databaseSsl);
  try {
    await ensureSchema(pool);
    const counts = await importJsonIntoPostgres(pool, jsonDb);
    console.log('Migration complete (ON CONFLICT DO NOTHING, existing rows preserved):', counts);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
