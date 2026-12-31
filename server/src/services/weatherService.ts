import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import {
  DerivedWeatherAlert,
  WeatherCurrent,
  WeatherDailyPoint,
  WeatherForecast,
  WeatherHourlyPoint,
} from '../types/index';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  staleUntil: number;
}

export interface WeatherHistoryResult {
  latitude: number;
  longitude: number;
  timezone: string;
  daily: Array<{
    date: string;
    tempMinC: number | null;
    tempMaxC: number | null;
    precipitationSumMm: number | null;
  }>;
  source: 'open-meteo';
  fetchedAt: string;
}

const FORECAST_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes fresh
const FORECAST_STALE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours stale-if-error
const HISTORY_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours fresh
const HISTORY_STALE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours stale-if-error
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes base
const MIN_RATE_LIMIT_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_RATE_LIMIT_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes
const MAX_CACHE_ENTRIES = 200;

const WEATHER_DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const WEATHER_CACHE_PATH = path.resolve(WEATHER_DATA_DIR, 'weather-cache.json');

const forecastCache = new Map<string, CacheEntry<WeatherForecast>>();
const inFlightForecasts = new Map<string, Promise<WeatherForecast>>();
let forecastCooldownUntil = 0;
let consecutiveForecast429 = 0;

const historyCache = new Map<string, CacheEntry<WeatherHistoryResult>>();
const inFlightHistory = new Map<string, Promise<WeatherHistoryResult>>();
let historyCooldownUntil = 0;
let consecutiveHistory429 = 0;

const DEFAULT_MET_NORWAY_BASE_URL = 'https://api.met.no/weatherapi/locationforecast/2.0';
const MET_NORWAY_USER_AGENT = 'KhetrakshakAI/1.0 (https://github.com/Hinesha08/Khetrakshak-AI-OpenVerse)';
let metNorwayBaseUrl: string | null = DEFAULT_MET_NORWAY_BASE_URL;

export function setMetNorwayBaseUrlForTests(url: string | null): void {
  metNorwayBaseUrl = url ? url.replace(/\/+$/, '') : null;
}

function formatUtcToLocalIsoMinute(utcIso: string, timezone: string): string {
  const d = new Date(utcIso);
  if (!Number.isFinite(d.getTime())) return utcIso.slice(0, 16);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
    const hourRaw = get('hour');
    const hour = hourRaw === '24' ? '00' : hourRaw;
    return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
  } catch {
    return utcIso.slice(0, 16);
  }
}

function computeMagnusDewPointC(tempC: number | null, rhPct: number | null): number | null {
  if (tempC === null || rhPct === null || rhPct <= 0 || rhPct > 100) return null;
  const a = 17.625;
  const b = 243.04;
  const gamma = Math.log(rhPct / 100) + (a * tempC) / (b + tempC);
  const dp = (b * gamma) / (a - gamma);
  return Number.isFinite(dp) ? Number(dp.toFixed(1)) : null;
}

async function fetchMetNorwayForecast(
  lat: number,
  lon: number,
  timezone: string
): Promise<WeatherForecast> {
  if (!metNorwayBaseUrl) {
    throw new Error('WEATHER_FALLBACK_DISABLED');
  }
  const url = new URL(`${metNorwayBaseUrl}/compact`);
  url.searchParams.set('lat', lat.toFixed(4));
  url.searchParams.set('lon', lon.toFixed(4));

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10000),
    headers: {
      Accept: 'application/json',
      'User-Agent': MET_NORWAY_USER_AGENT,
    },
  });
  if (!response.ok) {
    throw new Error(`MET_NORWAY_HTTP_${response.status}`);
  }

  const json = (await response.json()) as Record<string, any>;
  const timeseries: any[] = Array.isArray(json?.properties?.timeseries)
    ? json.properties.timeseries
    : [];
  if (timeseries.length === 0) {
    throw new Error('MET_NORWAY_INVALID_PAYLOAD');
  }

  const fetchedAt = new Date().toISOString();
  const hourly: WeatherHourlyPoint[] = timeseries.slice(0, 72).map((entry) => {
    const details = entry?.data?.instant?.details || {};
    const tempC = asNullableNumber(details.air_temperature);
    const rhPct = asNullableNumber(details.relative_humidity);
    const windMs = asNullableNumber(details.wind_speed);
    const precip1h = asNullableNumber(entry?.data?.next_1_hours?.details?.precipitation_amount);
    const localTime = formatUtcToLocalIsoMinute(String(entry?.time || fetchedAt), timezone);
    return {
      time: localTime,
      temperatureC: tempC,
      relativeHumidityPct: rhPct,
      dewPointC: computeMagnusDewPointC(tempC, rhPct),
      precipitationMm: precip1h,
      precipitationProbabilityPct: null,
      windSpeedKmh: windMs !== null ? Number((windMs * 3.6).toFixed(1)) : null,
      cloudCoverPct: asNullableNumber(details.cloud_area_fraction),
      soilTemperature0cmC: null,
      soilTemperature6cmC: null,
      weatherCode: null,
    };
  });

  // Aggregate daily summary from real timeseries entries
  const dayBuckets = new Map<
    string,
    { temps: number[]; precip: number; hasPrecip: boolean; winds: number[] }
  >();
  for (const h of hourly) {
    const dateKey = h.time.slice(0, 10);
    let bucket = dayBuckets.get(dateKey);
    if (!bucket) {
      bucket = { temps: [], precip: 0, hasPrecip: false, winds: [] };
      dayBuckets.set(dateKey, bucket);
    }
    if (h.temperatureC !== null) bucket.temps.push(h.temperatureC);
    if (h.precipitationMm !== null) {
      bucket.precip += h.precipitationMm;
      bucket.hasPrecip = true;
    }
    if (h.windSpeedKmh !== null) bucket.winds.push(h.windSpeedKmh);
  }
  const daily: WeatherDailyPoint[] = Array.from(dayBuckets.entries())
    .slice(0, 7)
    .map(([date, b]) => ({
      date,
      tempMinC: b.temps.length ? Number(Math.min(...b.temps).toFixed(1)) : null,
      tempMaxC: b.temps.length ? Number(Math.max(...b.temps).toFixed(1)) : null,
      precipitationSumMm: b.hasPrecip ? Number(b.precip.toFixed(1)) : null,
      precipitationProbabilityMaxPct: null,
      windSpeedMaxKmh: b.winds.length ? Number(Math.max(...b.winds).toFixed(1)) : null,
      weatherCode: null,
      sunrise: null,
      sunset: null,
    }));

  const first = hourly[0];
  const firstDetails = timeseries[0]?.data?.instant?.details || {};
  const symbolCode = String(
    timeseries[0]?.data?.next_1_hours?.summary?.symbol_code ||
      timeseries[0]?.data?.next_6_hours?.summary?.symbol_code ||
      ''
  );
  const current: WeatherCurrent = {
    latitude: asNullableNumber(json?.geometry?.coordinates?.[1]) ?? lat,
    longitude: asNullableNumber(json?.geometry?.coordinates?.[0]) ?? lon,
    timezone,
    observedAt: first.time,
    temperatureC: first.temperatureC,
    apparentTemperatureC: null,
    relativeHumidityPct: first.relativeHumidityPct,
    dewPointC: first.dewPointC,
    precipitationMm: first.precipitationMm,
    rainMm: first.precipitationMm,
    cloudCoverPct: first.cloudCoverPct,
    windSpeedKmh: first.windSpeedKmh,
    windDirectionDeg: asNullableNumber(firstDetails.wind_from_direction),
    weatherCode: null,
    soilTemperature0cmC: null,
    soilTemperature6cmC: null,
    isDay: !symbolCode.includes('night'),
    source: 'met-norway',
    fetchedAt,
  };

  return {
    latitude: current.latitude,
    longitude: current.longitude,
    timezone,
    current,
    hourly,
    daily,
    alerts: deriveAlertsFromForecast(hourly, daily),
    source: 'met-norway',
    fetchedAt,
    cached: false,
    stale: false,
    staleReason: null,
  };
}

let diskPersistenceEnabled = true;
let diskCacheLoaded = false;

function loadDiskCacheOnce(): void {
  if (diskCacheLoaded || !diskPersistenceEnabled) return;
  diskCacheLoaded = true;
  try {
    if (!fs.existsSync(WEATHER_CACHE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(WEATHER_CACHE_PATH, 'utf8')) as {
      forecasts?: Record<string, CacheEntry<WeatherForecast>>;
      history?: Record<string, CacheEntry<WeatherHistoryResult>>;
    };
    const now = Date.now();
    if (raw.forecasts && typeof raw.forecasts === 'object') {
      for (const [k, entry] of Object.entries(raw.forecasts)) {
        if (entry && entry.data && typeof entry.staleUntil === 'number' && entry.staleUntil > now) {
          setBoundedCache(forecastCache, k, entry);
        }
      }
    }
    if (raw.history && typeof raw.history === 'object') {
      for (const [k, entry] of Object.entries(raw.history)) {
        if (entry && entry.data && typeof entry.staleUntil === 'number' && entry.staleUntil > now) {
          setBoundedCache(historyCache, k, entry);
        }
      }
    }
  } catch {
    // Ignore corrupted cache file; never fabricate fallback weather data.
  }
}

function saveDiskCache(): void {
  if (!diskPersistenceEnabled) return;
  try {
    if (!fs.existsSync(WEATHER_DATA_DIR)) {
      fs.mkdirSync(WEATHER_DATA_DIR, { recursive: true });
    }
    const now = Date.now();
    const forecasts: Record<string, CacheEntry<WeatherForecast>> = {};
    for (const [k, v] of forecastCache.entries()) {
      if (v.staleUntil > now) forecasts[k] = v;
    }
    const history: Record<string, CacheEntry<WeatherHistoryResult>> = {};
    for (const [k, v] of historyCache.entries()) {
      if (v.staleUntil > now) history[k] = v;
    }
    const tmpPath = path.resolve(WEATHER_DATA_DIR, `weather-cache.${Date.now()}.tmp`);
    if (!tmpPath.startsWith(WEATHER_DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpPath, JSON.stringify({ forecasts, history }), 'utf8');
    fs.renameSync(tmpPath, WEATHER_CACHE_PATH);
  } catch {
    // Non-fatal; in-memory cache remains active.
  }
}

function computeRateLimitCooldownMs(headerValue: string | null, consecutiveCount: number): number {
  if (headerValue) {
    return parseRetryAfterMs(headerValue);
  }
  const exponent = Math.max(0, Math.min(3, consecutiveCount - 1));
  return Math.min(MAX_RATE_LIMIT_COOLDOWN_MS, DEFAULT_RATE_LIMIT_COOLDOWN_MS * (2 ** exponent));
}

function setBoundedCache<T>(
  map: Map<string, CacheEntry<T>>,
  key: string,
  entry: CacheEntry<T>
): void {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, entry);
}

function parseRetryAfterMs(headerValue: string | null): number {
  if (!headerValue) return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(MAX_RATE_LIMIT_COOLDOWN_MS, Math.max(MIN_RATE_LIMIT_COOLDOWN_MS, seconds * 1000));
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    if (delta > 0) {
      return Math.min(MAX_RATE_LIMIT_COOLDOWN_MS, Math.max(MIN_RATE_LIMIT_COOLDOWN_MS, delta));
    }
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
}

export function clearWeatherCachesForTests(options?: { disableDiskPersistence?: boolean }): void {
  if (options?.disableDiskPersistence !== undefined) {
    diskPersistenceEnabled = !options.disableDiskPersistence;
  }
  diskCacheLoaded = true;
  forecastCache.clear();
  inFlightForecasts.clear();
  forecastCooldownUntil = 0;
  consecutiveForecast429 = 0;
  historyCache.clear();
  inFlightHistory.clear();
  historyCooldownUntil = 0;
  consecutiveHistory429 = 0;
}

function cacheKey(lat: number, lon: number, timezone: string): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}:${timezone}`;
}

function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function deriveAlertsFromForecast(hourly: WeatherHourlyPoint[], daily: WeatherDailyPoint[]): DerivedWeatherAlert[] {
  const alerts: DerivedWeatherAlert[] = [];
  const next48 = hourly.slice(0, 48);

  const coldHours = next48.filter((h) => h.temperatureC !== null && h.temperatureC <= 4);
  if (coldHours.length > 0) {
    const minTemp = Math.min(...coldHours.map((h) => h.temperatureC as number));
    alerts.push({
      id: 'alert_cold_snap',
      severity: minTemp <= 1.5 ? 'critical' : 'warning',
      title: minTemp <= 1.5 ? 'Severe Cold Threshold Observed' : 'Low Temperature Advisory',
      detail: `Forecast drops to ${minTemp.toFixed(1)}°C across ${coldHours.length} upcoming hour(s). Run a crop-specific frost assessment for sensitive plots.`,
      windowStart: coldHours[0].time,
      windowEnd: coldHours[coldHours.length - 1].time,
    });
  }

  const rainHours = next48.filter((h) => h.precipitationMm !== null && h.precipitationMm >= 2.5);
  if (rainHours.length > 0) {
    const total = rainHours.reduce((sum, h) => sum + (h.precipitationMm || 0), 0);
    alerts.push({
      id: 'alert_heavy_rain',
      severity: total >= 25 ? 'warning' : 'info',
      title: 'Significant Rainfall Forecast',
      detail: `Approximately ${total.toFixed(1)} mm precipitation expected over ${rainHours.length} wet hour(s). Avoid foliar spraying right before rain.`,
      windowStart: rainHours[0].time,
      windowEnd: rainHours[rainHours.length - 1].time,
    });
  }

  const windyHours = next48.filter((h) => h.windSpeedKmh !== null && h.windSpeedKmh >= 35);
  if (windyHours.length > 0) {
    const peakWind = Math.max(...windyHours.map((h) => h.windSpeedKmh as number));
    alerts.push({
      id: 'alert_strong_wind',
      severity: peakWind >= 50 ? 'warning' : 'info',
      title: 'High Wind Speed Advisory',
      detail: `Peak winds up to ${peakWind.toFixed(0)} km/h forecast. Secure young stalks/trellises and postpone spraying to reduce drift.`,
      windowStart: windyHours[0].time,
      windowEnd: windyHours[windyHours.length - 1].time,
    });
  }

  const hotDays = daily.slice(0, 3).filter((d) => d.tempMaxC !== null && d.tempMaxC >= 38);
  if (hotDays.length > 0) {
    const peak = Math.max(...hotDays.map((d) => d.tempMaxC as number));
    alerts.push({
      id: 'alert_heat_stress',
      severity: peak >= 42 ? 'critical' : 'warning',
      title: 'Heat Stress Conditions',
      detail: `Daytime highs reach ${peak.toFixed(1)}°C over the next 3 days. Schedule irrigation during early morning or evening hours.`,
      windowStart: hotDays[0].date,
      windowEnd: hotDays[hotDays.length - 1].date,
    });
  }

  return alerts;
}

export async function fetchWeatherForecast(
  lat: number,
  lon: number,
  timezone = 'Asia/Kolkata'
): Promise<WeatherForecast> {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new Error('INVALID_COORDINATES: Latitude must be between -90 and 90, longitude between -180 and 180.');
  }

  loadDiskCacheOnce();
  const key = cacheKey(lat, lon, timezone);
  const now = Date.now();
  const cached = forecastCache.get(key);
  if (cached && now < cached.expiresAt) {
    return { ...cached.data, cached: true, stale: false, staleReason: null };
  }

  const usableStale = cached && now < cached.staleUntil ? cached.data : null;
  if (now < forecastCooldownUntil) {
    if (usableStale) {
      return {
        ...usableStale,
        cached: true,
        stale: true,
        staleReason: 'Open-Meteo is temporarily rate limited (HTTP 429). Showing last real cached forecast.',
      };
    }
    if (metNorwayBaseUrl) {
      try {
        const fallback = await fetchMetNorwayForecast(lat, lon, timezone);
        const storedAt = Date.now();
        setBoundedCache(forecastCache, key, {
          data: fallback,
          expiresAt: storedAt + FORECAST_CACHE_TTL_MS,
          staleUntil: storedAt + FORECAST_STALE_TTL_MS,
        });
        saveDiskCache();
        console.warn('[Weather] Open-Meteo in 429 cooldown; served real forecast from MET Norway.');
        return fallback;
      } catch (fallbackErr) {
        const msg = fallbackErr instanceof Error ? fallbackErr.message : 'fallback failed';
        console.warn(`[Weather] MET Norway fallback failed during cooldown: ${msg}`);
      }
    }
    throw new Error('WEATHER_UPSTREAM_ERROR: Open-Meteo returned HTTP 429');
  }

  const existingInFlight = inFlightForecasts.get(key);
  if (existingInFlight) {
    return existingInFlight;
  }

  const url = new URL(`${env.openMeteoBaseUrl}/forecast`);
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('timezone', timezone);
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'rain',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_direction_10m',
      'dew_point_2m',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'dew_point_2m',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'soil_temperature_0cm',
      'soil_temperature_6cm',
    ].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(',')
  );

  const fetchPromise = (async (): Promise<WeatherForecast> => {
    try {
      const response = await fetch(url.toString(), {
        signal: AbortSignal.timeout(10000),
        headers: {
          Accept: 'application/json',
          'User-Agent': 'KhetrakshakAI/1.0',
        },
      });

      if (!response.ok) {
        if (response.status === 429) {
          consecutiveForecast429 += 1;
          const retryAfter = response.headers.get('retry-after');
          const cooldownMs = computeRateLimitCooldownMs(retryAfter, consecutiveForecast429);
          forecastCooldownUntil = Math.max(forecastCooldownUntil, Date.now() + cooldownMs);
          console.warn(
            `[Weather] Open-Meteo returned HTTP 429 (count=${consecutiveForecast429}); cooling down for ${Math.round(cooldownMs / 1000)}s.`
          );
        }
        if (response.status === 429 || response.status >= 500) {
          if (usableStale) {
            console.warn(`[Weather] Serving stale cached forecast after HTTP ${response.status}.`);
            return {
              ...usableStale,
              cached: true,
              stale: true,
              staleReason:
                response.status === 429
                  ? 'Open-Meteo is temporarily rate limited (HTTP 429). Showing last real cached forecast.'
                  : `Open-Meteo returned HTTP ${response.status}. Showing last real cached forecast.`,
            };
          }
          if (metNorwayBaseUrl) {
            try {
              const fallback = await fetchMetNorwayForecast(lat, lon, timezone);
              const storedAt = Date.now();
              setBoundedCache(forecastCache, key, {
                data: fallback,
                expiresAt: storedAt + FORECAST_CACHE_TTL_MS,
                staleUntil: storedAt + FORECAST_STALE_TTL_MS,
              });
              saveDiskCache();
              console.warn(`[Weather] Open-Meteo returned HTTP ${response.status}; served real forecast from MET Norway.`);
              return fallback;
            } catch (fallbackErr) {
              const msg = fallbackErr instanceof Error ? fallbackErr.message : 'fallback failed';
              console.warn(`[Weather] MET Norway fallback failed: ${msg}`);
            }
          }
        }
        throw new Error(`WEATHER_UPSTREAM_ERROR: Open-Meteo returned HTTP ${response.status}`);
      }

      consecutiveForecast429 = 0;

      const json = (await response.json()) as Record<string, any>;
      if (!json || !json.current || !json.hourly || !json.daily) {
        throw new Error('WEATHER_INVALID_PAYLOAD: Open-Meteo returned incomplete forecast data.');
      }

      const fetchedAt = new Date().toISOString();
      const hourlyTimes: string[] = Array.isArray(json.hourly.time) ? json.hourly.time : [];
      const hourly: WeatherHourlyPoint[] = hourlyTimes.map((time, idx) => ({
        time,
        temperatureC: asNullableNumber(json.hourly.temperature_2m?.[idx]),
        relativeHumidityPct: asNullableNumber(json.hourly.relative_humidity_2m?.[idx]),
        dewPointC: asNullableNumber(json.hourly.dew_point_2m?.[idx]),
        precipitationMm: asNullableNumber(json.hourly.precipitation?.[idx]),
        precipitationProbabilityPct: asNullableNumber(json.hourly.precipitation_probability?.[idx]),
        windSpeedKmh: asNullableNumber(json.hourly.wind_speed_10m?.[idx]),
        cloudCoverPct: asNullableNumber(json.hourly.cloud_cover?.[idx]),
        soilTemperature0cmC: asNullableNumber(json.hourly.soil_temperature_0cm?.[idx]),
        soilTemperature6cmC: asNullableNumber(json.hourly.soil_temperature_6cm?.[idx]),
        weatherCode: asNullableNumber(json.hourly.weather_code?.[idx]),
      }));

      const currentObserved = asNullableString(json.current.time) || fetchedAt;
      const matchingSoilIdx = Math.max(
        0,
        hourly.findIndex((h) => h.time.slice(0, 13) === currentObserved.slice(0, 13))
      );

      const current: WeatherCurrent = {
        latitude: asNullableNumber(json.latitude) ?? lat,
        longitude: asNullableNumber(json.longitude) ?? lon,
        timezone: asNullableString(json.timezone) || timezone,
        observedAt: currentObserved,
        temperatureC: asNullableNumber(json.current.temperature_2m),
        apparentTemperatureC: asNullableNumber(json.current.apparent_temperature),
        relativeHumidityPct: asNullableNumber(json.current.relative_humidity_2m),
        dewPointC: asNullableNumber(json.current.dew_point_2m),
        precipitationMm: asNullableNumber(json.current.precipitation),
        rainMm: asNullableNumber(json.current.rain),
        cloudCoverPct: asNullableNumber(json.current.cloud_cover),
        windSpeedKmh: asNullableNumber(json.current.wind_speed_10m),
        windDirectionDeg: asNullableNumber(json.current.wind_direction_10m),
        weatherCode: asNullableNumber(json.current.weather_code),
        soilTemperature0cmC: hourly[matchingSoilIdx]?.soilTemperature0cmC ?? null,
        soilTemperature6cmC: hourly[matchingSoilIdx]?.soilTemperature6cmC ?? null,
        isDay: json.current.is_day === 1,
        source: 'open-meteo',
        fetchedAt,
      };

      const dailyTimes: string[] = Array.isArray(json.daily.time) ? json.daily.time : [];
      const daily: WeatherDailyPoint[] = dailyTimes.map((date, idx) => ({
        date,
        tempMinC: asNullableNumber(json.daily.temperature_2m_min?.[idx]),
        tempMaxC: asNullableNumber(json.daily.temperature_2m_max?.[idx]),
        precipitationSumMm: asNullableNumber(json.daily.precipitation_sum?.[idx]),
        precipitationProbabilityMaxPct: asNullableNumber(json.daily.precipitation_probability_max?.[idx]),
        windSpeedMaxKmh: asNullableNumber(json.daily.wind_speed_10m_max?.[idx]),
        weatherCode: asNullableNumber(json.daily.weather_code?.[idx]),
        sunrise: asNullableString(json.daily.sunrise?.[idx]),
        sunset: asNullableString(json.daily.sunset?.[idx]),
      }));

      const alerts = deriveAlertsFromForecast(hourly, daily);
      const result: WeatherForecast = {
        latitude: current.latitude,
        longitude: current.longitude,
        timezone: current.timezone,
        current,
        hourly,
        daily,
        alerts,
        source: 'open-meteo',
        fetchedAt,
        cached: false,
        stale: false,
        staleReason: null,
      };

      const storedAt = Date.now();
      setBoundedCache(forecastCache, key, {
        data: result,
        expiresAt: storedAt + FORECAST_CACHE_TTL_MS,
        staleUntil: storedAt + FORECAST_STALE_TTL_MS,
      });
      saveDiskCache();
      return result;
    } catch (err) {
      if (usableStale && !(err instanceof Error && err.message.startsWith('WEATHER_INVALID_PAYLOAD'))) {
        const msg = err instanceof Error ? err.message : 'Upstream error';
        console.warn(`[Weather] Serving stale cached forecast after fetch error: ${msg}`);
        return {
          ...usableStale,
          cached: true,
          stale: true,
          staleReason: 'Live Open-Meteo refresh failed. Showing last real cached forecast.',
        };
      }
      throw err;
    } finally {
      inFlightForecasts.delete(key);
    }
  })();

  inFlightForecasts.set(key, fetchPromise);
  return fetchPromise;
}

export async function fetchWeatherHistory(
  lat: number,
  lon: number,
  days = 7,
  timezone = 'Asia/Kolkata'
): Promise<WeatherHistoryResult> {
  loadDiskCacheOnce();
  const safeDays = Math.min(30, Math.max(1, Math.floor(days)));
  const key = `${cacheKey(lat, lon, timezone)}:${safeDays}`;
  const now = Date.now();
  const cached = historyCache.get(key);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  const usableStale = cached && now < cached.staleUntil ? cached.data : null;
  if (now < historyCooldownUntil) {
    if (usableStale) {
      return usableStale;
    }
    throw new Error('WEATHER_HISTORY_ERROR: Open-Meteo Archive returned HTTP 429');
  }

  const existingInFlight = inFlightHistory.get(key);
  if (existingInFlight) {
    return existingInFlight;
  }

  const end = new Date();
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(start.getDate() - (safeDays - 1));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const url = new URL('https://archive-api.open-meteo.com/v1/archive');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('start_date', fmt(start));
  url.searchParams.set('end_date', fmt(end));
  url.searchParams.set('timezone', timezone);
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum');

  const fetchPromise = (async (): Promise<WeatherHistoryResult> => {
    try {
      const response = await fetch(url.toString(), {
        signal: AbortSignal.timeout(10000),
        headers: {
          Accept: 'application/json',
          'User-Agent': 'KhetrakshakAI/1.0',
        },
      });
      if (!response.ok) {
        if (response.status === 429) {
          consecutiveHistory429 += 1;
          const retryAfter = response.headers.get('retry-after');
          const cooldownMs = computeRateLimitCooldownMs(retryAfter, consecutiveHistory429);
          historyCooldownUntil = Math.max(historyCooldownUntil, Date.now() + cooldownMs);
          console.warn(
            `[Weather] Open-Meteo Archive returned HTTP 429 (count=${consecutiveHistory429}); cooling down for ${Math.round(cooldownMs / 1000)}s.`
          );
        }
        if (usableStale && (response.status === 429 || response.status >= 500)) {
          console.warn(`[Weather] Serving stale cached history after HTTP ${response.status}.`);
          return usableStale;
        }
        throw new Error(`WEATHER_HISTORY_ERROR: Open-Meteo Archive returned HTTP ${response.status}`);
      }
      consecutiveHistory429 = 0;
      const json = (await response.json()) as Record<string, any>;
      const times: string[] = Array.isArray(json.daily?.time) ? json.daily.time : [];
      const result: WeatherHistoryResult = {
        latitude: asNullableNumber(json.latitude) ?? lat,
        longitude: asNullableNumber(json.longitude) ?? lon,
        timezone: asNullableString(json.timezone) || timezone,
        daily: times.map((date, idx) => ({
          date,
          tempMinC: asNullableNumber(json.daily?.temperature_2m_min?.[idx]),
          tempMaxC: asNullableNumber(json.daily?.temperature_2m_max?.[idx]),
          precipitationSumMm: asNullableNumber(json.daily?.precipitation_sum?.[idx]),
        })),
        source: 'open-meteo',
        fetchedAt: new Date().toISOString(),
      };
      const storedAt = Date.now();
      setBoundedCache(historyCache, key, {
        data: result,
        expiresAt: storedAt + HISTORY_CACHE_TTL_MS,
        staleUntil: storedAt + HISTORY_STALE_TTL_MS,
      });
      saveDiskCache();
      return result;
    } catch (err) {
      if (usableStale) {
        const msg = err instanceof Error ? err.message : 'Upstream error';
        console.warn(`[Weather] Serving stale cached history after fetch error: ${msg}`);
        return usableStale;
      }
      throw err;
    } finally {
      inFlightHistory.delete(key);
    }
  })();

  inFlightHistory.set(key, fetchPromise);
  return fetchPromise;
}
