import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';
import { env } from '../src/config/env';
import { clearWeatherCachesForTests, fetchWeatherForecast } from '../src/services/weatherService';

function buildOpenMeteoPayload(tempC: number) {
  return {
    latitude: 19.9975,
    longitude: 73.7898,
    timezone: 'Asia/Kolkata',
    current: {
      time: '2026-12-31T08:00',
      temperature_2m: tempC,
      relative_humidity_2m: 62,
      apparent_temperature: tempC,
      is_day: 1,
      precipitation: 0,
      rain: 0,
      weather_code: 0,
      cloud_cover: 10,
      wind_speed_10m: 8,
      wind_direction_10m: 180,
      dew_point_2m: tempC - 6,
    },
    hourly: {
      time: ['2026-12-31T08:00', '2026-12-31T09:00'],
      temperature_2m: [tempC, tempC + 1],
      relative_humidity_2m: [62, 58],
      dew_point_2m: [tempC - 6, tempC - 6],
      precipitation_probability: [0, 0],
      precipitation: [0, 0],
      weather_code: [0, 0],
      cloud_cover: [10, 10],
      wind_speed_10m: [8, 9],
      soil_temperature_0cm: [tempC - 1, tempC],
      soil_temperature_6cm: [tempC - 2, tempC - 1],
    },
    daily: {
      time: ['2026-12-31'],
      weather_code: [0],
      temperature_2m_max: [tempC + 8],
      temperature_2m_min: [tempC - 6],
      sunrise: ['2026-12-31T07:05'],
      sunset: ['2026-12-31T18:05'],
      precipitation_sum: [0],
      precipitation_probability_max: [0],
      wind_speed_10m_max: [12],
    },
  };
}

let mockServer: http.Server;
let mockUrl = '';
const origOpenMeteoBaseUrl = env.openMeteoBaseUrl;
let requestCount = 0;
let responseMode: 'ok' | '429' | 'slow_ok' = 'ok';
let responseTempC = 22.5;
let retryAfterHeader: string | null = '60';

before(async () => {
  mockServer = http.createServer((req, res) => {
    if (req.url?.startsWith('/forecast')) {
      requestCount += 1;
      const respond = () => {
        if (responseMode === '429') {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (retryAfterHeader) {
            headers['Retry-After'] = retryAfterHeader;
          }
          res.writeHead(429, headers);
          res.end(JSON.stringify({ error: true, reason: 'Hourly API request limit exceeded' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(buildOpenMeteoPayload(responseTempC)));
      };
      if (responseMode === 'slow_ok') {
        setTimeout(respond, 120);
        return;
      }
      respond();
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
  const addr = mockServer.address() as { port: number };
  mockUrl = `http://127.0.0.1:${addr.port}`;
  env.openMeteoBaseUrl = mockUrl;
});

after(async () => {
  env.openMeteoBaseUrl = origOpenMeteoBaseUrl;
  clearWeatherCachesForTests();
  await new Promise<void>((resolve) => mockServer.close(() => resolve()));
});

beforeEach(() => {
  clearWeatherCachesForTests();
  requestCount = 0;
  responseMode = 'ok';
  responseTempC = 22.5;
  retryAfterHeader = '60';
});

describe('weatherService caching, deduplication, and 429 cooldown', () => {
  it('caches fresh forecast responses and avoids repeat upstream calls', async () => {
    const first = await fetchWeatherForecast(19.9975, 73.7898);
    assert.equal(first.cached, false);
    assert.equal(first.current.temperatureC, 22.5);
    assert.equal(requestCount, 1);

    const second = await fetchWeatherForecast(19.9975, 73.7898);
    assert.equal(second.cached, true);
    assert.equal(second.current.temperatureC, 22.5);
    assert.equal(requestCount, 1);
  });

  it('deduplicates concurrent in-flight requests for the same coordinates', async () => {
    responseMode = 'slow_ok';
    const results = await Promise.all([
      fetchWeatherForecast(19.9975, 73.7898),
      fetchWeatherForecast(19.9975, 73.7898),
      fetchWeatherForecast(19.9975, 73.7898),
      fetchWeatherForecast(19.9975, 73.7898),
    ]);
    assert.equal(requestCount, 1);
    for (const r of results) {
      assert.equal(r.current.temperatureC, 22.5);
    }
  });

  it('enters cooldown and throws honest 429 error when cache is empty', async () => {
    responseMode = '429';
    await assert.rejects(
      () => fetchWeatherForecast(19.9975, 73.7898),
      /WEATHER_UPSTREAM_ERROR: Open-Meteo returned HTTP 429/
    );
    assert.equal(requestCount, 1);

    // Second call during cooldown must not hammer Open-Meteo again
    await assert.rejects(
      () => fetchWeatherForecast(19.9975, 73.7898),
      /WEATHER_UPSTREAM_ERROR: Open-Meteo returned HTTP 429/
    );
    assert.equal(requestCount, 1);
  });

  it('serves real stale cached data when upstream returns 429 after fresh TTL expires', async () => {
    const origNow = Date.now;
    let fakeNow = origNow();
    Date.now = () => fakeNow;
    try {
      const fresh = await fetchWeatherForecast(19.9975, 73.7898);
      assert.equal(fresh.cached, false);
      assert.equal(fresh.current.temperatureC, 22.5);
      assert.equal(requestCount, 1);

      // Advance past 30-min fresh TTL but stay within 6-hr stale window
      fakeNow += 31 * 60 * 1000;
      responseMode = '429';
      const fallback = await fetchWeatherForecast(19.9975, 73.7898);
      assert.equal(fallback.cached, true);
      assert.equal(fallback.current.temperatureC, 22.5);
      assert.equal(requestCount, 2);

      // Subsequent call during cooldown serves stale cache without hitting upstream
      const duringCooldown = await fetchWeatherForecast(19.9975, 73.7898);
      assert.equal(duringCooldown.cached, true);
      assert.equal(duringCooldown.current.temperatureC, 22.5);
      assert.equal(requestCount, 2);
    } finally {
      Date.now = origNow;
    }
  });
});
