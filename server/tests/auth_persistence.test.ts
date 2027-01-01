import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { resetStoreCacheForTests } from '../src/config/store';
import { ApiError, isAuthUnauthorizedError } from '../../src/lib/api';

let tempDataDir = '';
const origDataDir = process.env.DATA_DIR;
let appServer: http.Server;
let baseUrl = '';

before(async () => {
  tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'khetrakshak-auth-test-'));
  process.env.DATA_DIR = tempDataDir;
  resetStoreCacheForTests();

  const app = createApp();
  appServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => appServer.once('listening', resolve));
  const addr = appServer.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => appServer.close(() => resolve()));
  if (origDataDir === undefined) {
    delete process.env.DATA_DIR;
  } else {
    process.env.DATA_DIR = origDataDir;
  }
  resetStoreCacheForTests();
  if (tempDataDir && fs.existsSync(tempDataDir)) {
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
});

describe('Authentication Persistence, Session Restore & Isolation', () => {
  let siddhiToken = '';
  let siddhiUserId = '';
  let siddhiFarmId = '';

  it('signs up Siddhi, persists record to disk, and blocks duplicate accounts (case-insensitive)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddhi',
        email: 'siddhi@example.com',
        password: 'StrongPassword123!',
        language: 'en',
      }),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      token: string;
      user: { id: string; name: string; email: string; passwordHash?: string };
    };
    assert.ok(body.token);
    assert.equal(body.user.name, 'Siddhi');
    assert.equal(body.user.email, 'siddhi@example.com');
    assert.equal(body.user.passwordHash, undefined);
    siddhiToken = body.token;
    siddhiUserId = body.user.id;

    // Duplicate signup (different casing) must fail with 409
    const dup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddhi Duplicate',
        email: 'Siddhi@Example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(dup.status, 409);

    // Confirm persisted on disk
    const storeFile = path.join(tempDataDir, 'store.json');
    assert.equal(fs.existsSync(storeFile), true);
    const saved = JSON.parse(fs.readFileSync(storeFile, 'utf8')) as { users: Array<{ id: string }> };
    assert.equal(saved.users.length, 1);
    assert.equal(saved.users[0].id, siddhiUserId);
  });

  it('saves profile and farm against Siddhi user ID', async () => {
    const profRes = await fetch(`${baseUrl}/api/farmer/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${siddhiToken}`,
      },
      body: JSON.stringify({
        state: 'Maharashtra',
        district: 'Nashik',
        onboardingCompleted: true,
      }),
    });
    assert.equal(profRes.status, 200);

    const farmRes = await fetch(`${baseUrl}/api/farms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${siddhiToken}`,
      },
      body: JSON.stringify({
        name: 'Siddhi Main Field',
        state: 'Maharashtra',
        district: 'Nashik',
        latitude: 19.9975,
        longitude: 73.7898,
      }),
    });
    assert.equal(farmRes.status, 201);
    const farmBody = (await farmRes.json()) as { farm: { id: string; userId: string } };
    assert.equal(farmBody.farm.userId, siddhiUserId);
    siddhiFarmId = farmBody.farm.id;
  });

  it('survives logout, invalid password attempt, and re-login cleanly', async () => {
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(logoutRes.status, 200);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'siddhi@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(badLogin.status, 401);
    const badBody = (await badLogin.json()) as { error: string };
    assert.equal(badBody.error, 'Invalid email or password.');

    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'Siddhi@Example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(goodLogin.status, 200);
    const goodBody = (await goodLogin.json()) as {
      token: string;
      user: { id: string; onboardingCompleted: boolean; name: string };
    };
    assert.equal(goodBody.user.id, siddhiUserId);
    assert.equal(goodBody.user.name, 'Siddhi');
    assert.equal(goodBody.user.onboardingCompleted, true);
    siddhiToken = goodBody.token;
  });

  it('restores valid session and data after simulated server restart (memory cache cleared)', async () => {
    resetStoreCacheForTests();

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${siddhiToken}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as { user: { id: string; name: string; onboardingCompleted: boolean } };
    assert.equal(meBody.user.id, siddhiUserId);
    assert.equal(meBody.user.name, 'Siddhi');
    assert.equal(meBody.user.onboardingCompleted, true);

    const farmsRes = await fetch(`${baseUrl}/api/farms`, {
      headers: { Authorization: `Bearer ${siddhiToken}` },
    });
    assert.equal(farmsRes.status, 200);
    const farmsBody = (await farmsRes.json()) as { farms: Array<{ id: string }> };
    assert.equal(farmsBody.farms.length, 1);
    assert.equal(farmsBody.farms[0].id, siddhiFarmId);
  });

  it('isolates profile and farm records between different accounts', async () => {
    const otherRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Other Farmer',
        email: 'other@example.com',
        password: 'OtherPassword123!',
      }),
    });
    assert.equal(otherRes.status, 201);
    const otherBody = (await otherRes.json()) as { token: string; user: { id: string } };
    assert.notEqual(otherBody.user.id, siddhiUserId);

    const otherFarms = await fetch(`${baseUrl}/api/farms`, {
      headers: { Authorization: `Bearer ${otherBody.token}` },
    });
    assert.equal(otherFarms.status, 200);
    const otherFarmsBody = (await otherFarms.json()) as { farms: unknown[] };
    assert.deepEqual(otherFarmsBody.farms, []);

    const delAttempt = await fetch(`${baseUrl}/api/farms/${siddhiFarmId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${otherBody.token}` },
    });
    assert.equal(delAttempt.status, 404);
  });

  it('normalizes whitespace/case on login & duplicate signup and clears tokens only on 401', async () => {
    const dupWithSpaces = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddhi Space Dup',
        email: '  SIDDHI@EXAMPLE.COM  ',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(dupWithSpaces.status, 409);

    const loginWithSpaces = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: '  SIDDHI@EXAMPLE.COM  ',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginWithSpaces.status, 200);
    const body = (await loginWithSpaces.json()) as { user: { id: string } };
    assert.equal(body.user.id, siddhiUserId);

    assert.equal(isAuthUnauthorizedError(new ApiError('Unauthorized', 401)), true);
    assert.equal(isAuthUnauthorizedError(new ApiError('Bad Gateway', 502)), false);
    assert.equal(isAuthUnauthorizedError(new ApiError('Service Unavailable', 503)), false);
    assert.equal(isAuthUnauthorizedError(new TypeError('Failed to fetch')), false);
  });
});
