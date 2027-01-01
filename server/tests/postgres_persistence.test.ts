import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { importJsonIntoPostgres, PgClientLike, PgPoolLike, PgQueryResult } from '../src/config/postgres';
import {
  closeStorage,
  getStorageMode,
  initStorage,
  resetStoreCacheForTests,
  setPostgresPoolForTests,
} from '../src/config/store';
import { DatabaseSchema } from '../src/types/index';

type Row = Record<string, any>;

/**
 * In-memory PostgreSQL adapter supporting the exact parameterized SQL statements,
 * transactions (BEGIN/COMMIT/ROLLBACK), unique email index, and ON CONFLICT rules
 * used by server/src/config/postgres.ts.
 */
function createFakePgPool() {
  const tables: Record<string, Map<string, Row>> = {
    users: new Map(),
    farms: new Map(),
    crops: new Map(),
    disease_reports: new Map(),
    frost_reports: new Map(),
    alerts: new Map(),
    chat_messages: new Map(),
    action_items: new Map(),
    app_metadata: new Map(),
  };
  let schemaExecuted = false;
  let failNextInsert = false;
  let rollbackCount = 0;

  const cloneTables = () => {
    const copy: Record<string, Map<string, Row>> = {};
    for (const [k, m] of Object.entries(tables)) {
      copy[k] = new Map(Array.from(m.entries()).map(([id, r]) => [id, { ...r }]));
    }
    return copy;
  };
  const restoreTables = (snap: Record<string, Map<string, Row>>) => {
    for (const [k, m] of Object.entries(snap)) {
      tables[k] = m;
    }
  };

  let txBackup: Record<string, Map<string, Row>> | null = null;

  const execQuery = async (text: string, values: unknown[] = []): Promise<PgQueryResult> => {
    const sql = text.trim();
    const upper = sql.toUpperCase();

    if (upper === 'BEGIN') {
      txBackup = cloneTables();
      return { rows: [], rowCount: 0 };
    }
    if (upper === 'COMMIT') {
      txBackup = null;
      return { rows: [], rowCount: 0 };
    }
    if (upper === 'ROLLBACK') {
      if (txBackup) restoreTables(txBackup);
      txBackup = null;
      rollbackCount += 1;
      return { rows: [], rowCount: 0 };
    }
    if (upper.includes('CREATE TABLE IF NOT EXISTS USERS')) {
      schemaExecuted = true;
      return { rows: [], rowCount: 0 };
    }
    if (upper.startsWith('SELECT * FROM ')) {
      const m = sql.match(/^SELECT \* FROM (\w+)/i);
      const tbl = m ? m[1] : '';
      return { rows: Array.from(tables[tbl]?.values() || []).map((r) => ({ ...r })) };
    }
    if (upper.startsWith('SELECT ID FROM ')) {
      const m = sql.match(/^SELECT id FROM (\w+)/i);
      const tbl = m ? m[1] : '';
      return { rows: Array.from(tables[tbl]?.keys() || []).map((id) => ({ id })) };
    }
    if (upper.includes("FROM APP_METADATA WHERE KEY = 'SESSION_SECRET'")) {
      const row = tables.app_metadata.get('session_secret');
      return { rows: row ? [{ value: row.value }] : [] };
    }
    if (upper.startsWith('INSERT INTO APP_METADATA')) {
      const [val] = values;
      if (!tables.app_metadata.has('session_secret')) {
        tables.app_metadata.set('session_secret', { key: 'session_secret', value: val });
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }
    if (upper.startsWith('DELETE FROM ')) {
      const m = sql.match(/^DELETE FROM (\w+) WHERE id = \$1/i);
      if (m) {
        const deleted = tables[m[1]]?.delete(String(values[0])) ? 1 : 0;
        return { rows: [], rowCount: deleted };
      }
    }
    if (upper.startsWith('INSERT INTO USERS')) {
      if (failNextInsert) {
        failNextInsert = false;
        throw new Error('simulated DB write error');
      }
      const [id, name, email, password_hash, language, state, district, village, latitude, longitude, onboarding_completed, created_at, updated_at] = values;
      const idStr = String(id);
      const normEmail = String(email).trim().toLowerCase();
      const doUpdate = upper.includes('DO UPDATE');
      const existingEmailOwner = Array.from(tables.users.values()).find(
        (u) => String(u.email).trim().toLowerCase() === normEmail && u.id !== idStr
      );
      if (existingEmailOwner) {
        if (!doUpdate) return { rows: [], rowCount: 0 };
        const err = Object.assign(new Error('duplicate key value violates unique constraint'), {
          code: '23505',
        });
        throw err;
      }
      if (tables.users.has(idStr) && !doUpdate) return { rows: [], rowCount: 0 };
      tables.users.set(idStr, { id: idStr, name, email: normEmail, password_hash, language, state, district, village, latitude, longitude, onboarding_completed, created_at, updated_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO FARMS')) {
      const [id, user_id, name, state, district, village, latitude, longitude, size_acres, soil_type, irrigation_type, created_at, updated_at] = values;
      const idStr = String(id);
      if (tables.farms.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.farms.set(idStr, { id: idStr, user_id, name, state, district, village, latitude, longitude, size_acres, soil_type, irrigation_type, created_at, updated_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO CROPS')) {
      const [id, user_id, farm_id, name, variety, sowing_date, growth_stage, area_acres, notes, created_at, updated_at] = values;
      const idStr = String(id);
      if (tables.crops.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.crops.set(idStr, { id: idStr, user_id, farm_id, name, variety, sowing_date, growth_stage, area_acres, notes, created_at, updated_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO DISEASE_REPORTS')) {
      const [id, user_id, farm_id, crop_id, crop_name, image_filename, image_mime_type, image_size_bytes, user_description, status, result_json, created_at] = values;
      const idStr = String(id);
      if (tables.disease_reports.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.disease_reports.set(idStr, { id: idStr, user_id, farm_id, crop_id, crop_name, image_filename, image_mime_type, image_size_bytes, user_description, status, result_json, created_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO FROST_REPORTS')) {
      const [id, user_id, farm_id, crop_id, farm_name, crop_name, growth_stage, latitude, longitude, risk_level, min_forecast_temp_c, report_json, assessed_at] = values;
      const idStr = String(id);
      if (tables.frost_reports.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.frost_reports.set(idStr, { id: idStr, user_id, farm_id, crop_id, farm_name, crop_name, growth_stage, latitude, longitude, risk_level, min_forecast_temp_c, report_json, assessed_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO ALERTS')) {
      const [id, user_id, type, severity, title, message, related_id, is_read, delivery_channel, created_at] = values;
      const idStr = String(id);
      if (tables.alerts.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.alerts.set(idStr, { id: idStr, user_id, type, severity, title, message, related_id, is_read, delivery_channel, created_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO CHAT_MESSAGES')) {
      const [id, user_id, role, content, language, context_summary, created_at] = values;
      const idStr = String(id);
      if (tables.chat_messages.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.chat_messages.set(idStr, { id: idStr, user_id, role, content, language, context_summary, created_at });
      return { rows: [], rowCount: 1 };
    }
    if (upper.startsWith('INSERT INTO ACTION_ITEMS')) {
      const [id, user_id, source_type, source_id, title, why_it_matters, steps_json, timing, severity, source_ref, completed, created_at] = values;
      const idStr = String(id);
      if (tables.action_items.has(idStr) && !upper.includes('DO UPDATE')) return { rows: [], rowCount: 0 };
      tables.action_items.set(idStr, { id: idStr, user_id, source_type, source_id, title, why_it_matters, steps_json, timing, severity, source_ref, completed, created_at });
      return { rows: [], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  };

  const client: PgClientLike = {
    query: async <T = Row>(text: string, values?: unknown[]) =>
      (await execQuery(text, values)) as PgQueryResult<T>,
    release: () => {},
  };

  const pool: PgPoolLike = {
    query: async <T = Row>(text: string, values?: unknown[]) =>
      (await execQuery(text, values)) as PgQueryResult<T>,
    connect: async () => client,
    end: async () => {},
  };

  return {
    pool,
    tables,
    wasSchemaExecuted: () => schemaExecuted,
    setFailNextInsert: (v: boolean) => {
      failNextInsert = v;
    },
    getRollbackCount: () => rollbackCount,
  };
}

let tempDataDir = '';
const origDataDir = process.env.DATA_DIR;
const origDatabaseUrl = env.databaseUrl;
const fakePg = createFakePgPool();
let appServer: http.Server;
let baseUrl = '';

before(async () => {
  tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'khetrakshak-pg-test-'));
  process.env.DATA_DIR = tempDataDir;
  env.databaseUrl = 'postgresql://test:secret@db.example.com:5432/khetrakshak';

  // Seed a legacy store.json before initStorage() to verify safe non-destructive migration
  const legacyDb: DatabaseSchema = {
    users: [
      {
        id: 'usr_legacy',
        name: 'Legacy Farmer',
        email: 'legacy@example.com',
        passwordHash: '00112233445566778899aabbccddeeff:deadbeef',
        language: 'mr',
        state: 'Maharashtra',
        district: 'Pune',
        village: '',
        latitude: 18.52,
        longitude: 73.85,
        onboardingCompleted: true,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    farms: [
      {
        id: 'farm_legacy',
        userId: 'usr_legacy',
        name: 'Legacy Plot',
        state: 'Maharashtra',
        district: 'Pune',
        village: '',
        latitude: 18.52,
        longitude: 73.85,
        sizeAcres: 3,
        soilType: 'Loam',
        irrigationType: 'Drip',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    crops: [],
    diseaseReports: [],
    frostReports: [],
    alerts: [],
    chatHistory: [],
    actionItems: [],
  };
  fs.writeFileSync(path.join(tempDataDir, 'store.json'), JSON.stringify(legacyDb, null, 2), 'utf8');

  setPostgresPoolForTests(fakePg.pool);
  const mode = await initStorage();
  assert.equal(mode, 'postgresql');

  const app = createApp();
  appServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => appServer.once('listening', resolve));
  const addr = appServer.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => appServer.close(() => resolve()));
  await closeStorage();
  setPostgresPoolForTests(null);
  env.databaseUrl = origDatabaseUrl;
  if (origDataDir === undefined) {
    delete process.env.DATA_DIR;
  } else {
    process.env.DATA_DIR = origDataDir;
  }
  if (tempDataDir && fs.existsSync(tempDataDir)) {
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
});

describe('PostgreSQL Persistence, Migration & Account Isolation', () => {
  let siddhiToken = '';
  let siddhiUserId = '';
  let siddhiFarmId = '';

  it('initializes schema, imports legacy store.json safely, and never leaks DATABASE_URL', async () => {
    assert.equal(fakePg.wasSchemaExecuted(), true);
    assert.equal(getStorageMode(), 'postgresql');
    assert.equal(fakePg.tables.users.has('usr_legacy'), true);
    assert.equal(fakePg.tables.farms.has('farm_legacy'), true);

    const healthText = await (await fetch(`${baseUrl}/api/health`)).text();
    assert.equal(healthText.includes('secret'), false);
    assert.equal(healthText.includes('postgresql://'), false);
    assert.equal(JSON.parse(healthText).storageMode, 'postgresql');

    const status = (await (await fetch(`${baseUrl}/api/integrations/status`)).json()) as {
      integrations: { storageMode: string };
    };
    assert.equal(status.integrations.storageMode, 'postgresql');
  });

  it('re-running JSON import is idempotent and never overwrites existing rows', async () => {
    const counts = await importJsonIntoPostgres(fakePg.pool, {
      users: [
        {
          id: 'usr_legacy',
          name: 'SHOULD NOT OVERWRITE',
          email: 'legacy@example.com',
          passwordHash: 'bad',
          language: 'en',
          state: '',
          district: '',
          village: '',
          latitude: null,
          longitude: null,
          onboardingCompleted: false,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      farms: [],
      crops: [],
      diseaseReports: [],
      frostReports: [],
      alerts: [],
      chatHistory: [],
      actionItems: [],
    });
    assert.equal(counts.users, 0);
    assert.equal(fakePg.tables.users.get('usr_legacy')?.name, 'Legacy Farmer');
  });

  it('persists Siddhi signup, rejects duplicate email with 409, and saves farm & crop', async () => {
    const signup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddhi',
        email: 'siddhi-pg@example.com',
        password: 'StrongPassword123!',
        language: 'en',
      }),
    });
    assert.equal(signup.status, 201);
    const sData = (await signup.json()) as { token: string; user: { id: string } };
    siddhiToken = sData.token;
    siddhiUserId = sData.user.id;
    assert.equal(fakePg.tables.users.has(siddhiUserId), true);

    const dup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddhi Duplicate',
        email: '  SIDDHI-PG@EXAMPLE.COM  ',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(dup.status, 409);

    const farmRes = await fetch(`${baseUrl}/api/farms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${siddhiToken}` },
      body: JSON.stringify({
        name: 'Siddhi North Plot',
        state: 'Maharashtra',
        district: 'Nashik',
        latitude: 19.9975,
        longitude: 73.7898,
      }),
    });
    assert.equal(farmRes.status, 201);
    siddhiFarmId = ((await farmRes.json()) as { farm: { id: string } }).farm.id;
    assert.equal(fakePg.tables.farms.has(siddhiFarmId), true);

    const cropRes = await fetch(`${baseUrl}/api/crops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${siddhiToken}` },
      body: JSON.stringify({
        farmId: siddhiFarmId,
        name: 'Potato',
        sowingDate: '2026-11-15',
        growthStage: 'flowering',
      }),
    });
    assert.equal(cropRes.status, 201);
    assert.equal(fakePg.tables.crops.size, 1);
  });

  it('recovers users, sessions, farms, and crops after full memory wipe (Render restart)', async () => {
    resetStoreCacheForTests();
    await initStorage();

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${siddhiToken}` },
    });
    assert.equal(meRes.status, 200);
    const me = (await meRes.json()) as { user: { id: string; name: string } };
    assert.equal(me.user.id, siddhiUserId);
    assert.equal(me.user.name, 'Siddhi');

    const farms = (await (
      await fetch(`${baseUrl}/api/farms`, { headers: { Authorization: `Bearer ${siddhiToken}` } })
    ).json()) as { farms: Array<{ id: string }> };
    assert.equal(farms.farms.length, 1);
    assert.equal(farms.farms[0].id, siddhiFarmId);

    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Siddhi-PG@Example.com', password: 'StrongPassword123!' }),
    });
    assert.equal(login.status, 200);
  });

  it('isolates data between accounts and rolls back failed transactions cleanly', async () => {
    const other = (await (
      await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Other Farmer',
          email: 'other-pg@example.com',
          password: 'OtherPassword123!',
        }),
      })
    ).json()) as { token: string };

    const otherFarms = (await (
      await fetch(`${baseUrl}/api/farms`, { headers: { Authorization: `Bearer ${other.token}` } })
    ).json()) as { farms: unknown[] };
    assert.deepEqual(otherFarms.farms, []);

    const delAttempt = await fetch(`${baseUrl}/api/farms/${siddhiFarmId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${other.token}` },
    });
    assert.equal(delAttempt.status, 404);

    // Simulate failed DB write inside transaction
    const usersBefore = fakePg.tables.users.size;
    fakePg.setFailNextInsert(true);
    const failSignup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rollback User',
        email: 'rollback@example.com',
        password: 'Password123!',
      }),
    });
    assert.equal(failSignup.status, 500);
    assert.equal(fakePg.getRollbackCount(), 1);
    assert.equal(fakePg.tables.users.size, usersBefore);
  });
});
