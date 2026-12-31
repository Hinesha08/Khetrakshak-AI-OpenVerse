import { apiRequest } from './api';
import { WeatherCurrent, WeatherDailyPoint, WeatherForecast, WeatherHourlyPoint } from '../types/app';

interface ClientCacheEntry {
  data: WeatherForecast;
  storedAt: number;
  expiresAt: number;
  staleUntil: number;
}

const STORAGE_PREFIX = 'khetrakshak_weather_v1:';
const CLIENT_FRESH_TTL_MS = 30 * 60 * 1000; // 30 minutes
const CLIENT_STALE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const memoryForecastCache = new Map<string, ClientCacheEntry>();
const clientInFlight = new Map<string, Promise<WeatherForecast>>();

function coordKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

function readPersistentEntry(key: string): ClientCacheEntry | null {
  const now = Date.now();
  const inMem = memoryForecastCache.get(key);
  if (inMem) {
    if (now < inMem.staleUntil) return inMem;
    memoryForecastCache.delete(key);
  }
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ClientCacheEntry;
    if (
      !parsed ||
      !parsed.data ||
      !parsed.data.current ||
      !Array.isArray(parsed.data.hourly) ||
      typeof parsed.staleUntil !== 'number' ||
      now >= parsed.staleUntil
    ) {
      localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
      return null;
    }
    memoryForecastCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writePersistentEntry(key: string, data: WeatherForecast): void {
  const storedAt = Date.now();
  const entry: ClientCacheEntry = {
    data,
    storedAt,
    expiresAt: storedAt + CLIENT_FRESH_TTL_MS,
    staleUntil: storedAt + CLIENT_STALE_TTL_MS,
  };
  memoryForecastCache.set(key, entry);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    }
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

export function clearClientWeatherCacheForTests(options?: { keepLocalStorage?: boolean }): void {
  memoryForecastCache.clear();
  clientInFlight.clear();
  if (options?.keepLocalStorage) return;
  try {
    if (typeof localStorage !== 'undefined') {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) toRemove.push(k);
      }
      for (const k of toRemove) localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

// Direct browser fallback to Open-Meteo (CORS *, no API key) so residential IPs still get
// real live weather when Render's shared outbound NAT IP is temporarily rate-limited (HTTP 429).
async function fetchOpenMeteoDirectly(lat: number, lon: number, timezone = 'Asia/Kolkata'): Promise<WeatherForecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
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

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Direct Open-Meteo returned HTTP ${response.status}`);
  }
  const json = (await response.json()) as Record<string, any>;
  if (!json || !json.current || !json.hourly || !json.daily) {
    throw new Error('Direct Open-Meteo returned incomplete payload');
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

  return {
    latitude: current.latitude,
    longitude: current.longitude,
    timezone: current.timezone,
    current,
    hourly,
    daily,
    alerts: [],
    source: 'open-meteo',
    fetchedAt,
    cached: false,
    stale: false,
    staleReason: null,
  };
}

export async function fetchForecastCached(
  lat: number,
  lon: number,
  options?: { forceRefresh?: boolean; disableBrowserFallback?: boolean }
): Promise<WeatherForecast> {
  const key = coordKey(lat, lon);
  const now = Date.now();
  const entry = readPersistentEntry(key);

  if (!options?.forceRefresh && entry && now < entry.expiresAt) {
    return {
      ...entry.data,
      cached: true,
      stale: Boolean(entry.data.stale),
    };
  }

  const existing = clientInFlight.get(key);
  if (existing) return existing;

  const usableStale = entry && now < entry.staleUntil ? entry.data : null;

  const promise = apiRequest<{ forecast: WeatherForecast }>(
    `/weather/forecast?lat=${lat}&lon=${lon}`
  )
    .then((res) => {
      const forecast = res.forecast;
      writePersistentEntry(key, forecast);
      return forecast;
    })
    .catch(async (backendErr) => {
      const allowBrowserFallback =
        !options?.disableBrowserFallback && typeof window !== 'undefined';
      if (allowBrowserFallback) {
        try {
          const direct = await fetchOpenMeteoDirectly(lat, lon);
          writePersistentEntry(key, direct);
          return direct;
        } catch {
          // Fall through to persistent stale cache or honest error
        }
      }
      if (usableStale) {
        const msg = backendErr instanceof Error ? backendErr.message : 'Unable to refresh live weather.';
        return {
          ...usableStale,
          cached: true,
          stale: true,
          staleReason: msg,
        };
      }
      throw backendErr;
    })
    .finally(() => {
      clientInFlight.delete(key);
    });

  clientInFlight.set(key, promise);
  return promise;
}

export interface HourlyChartPoint {
  hour: string;
  temp: number | null;
  dew: number | null;
}

export function buildNext24hChartData(forecast: WeatherForecast | null): {
  points: HourlyChartPoint[];
  hasValidSeries: boolean;
} {
  if (!forecast || !Array.isArray(forecast.hourly) || forecast.hourly.length === 0) {
    return { points: [], hasValidSeries: false };
  }

  const observedPrefix =
    typeof forecast.current?.observedAt === 'string' && forecast.current.observedAt.length >= 13
      ? forecast.current.observedAt.slice(0, 13)
      : '';

  let startIdx = observedPrefix
    ? forecast.hourly.findIndex((h) => typeof h.time === 'string' && h.time.slice(0, 13) === observedPrefix)
    : -1;
  if (startIdx < 0) startIdx = 0;

  const slice = forecast.hourly.slice(startIdx, startIdx + 24);
  const points: HourlyChartPoint[] = slice
    .filter((h) => typeof h.time === 'string' && h.time.length >= 16)
    .map((h) => ({
      hour: h.time.slice(11, 16),
      temp: typeof h.temperatureC === 'number' && Number.isFinite(h.temperatureC) ? h.temperatureC : null,
      dew: typeof h.dewPointC === 'number' && Number.isFinite(h.dewPointC) ? h.dewPointC : null,
    }));

  const hasValidSeries = points.some((p) => p.temp !== null || p.dew !== null);
  return { points, hasValidSeries };
}
