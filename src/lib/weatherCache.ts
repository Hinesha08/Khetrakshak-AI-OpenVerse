import { apiRequest } from './api';
import { WeatherForecast } from '../types/app';

interface ClientCacheEntry {
  data: WeatherForecast;
  expiresAt: number;
  staleUntil: number;
}

const CLIENT_FRESH_TTL_MS = 30 * 60 * 1000; // 30 minutes
const CLIENT_STALE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const clientForecastCache = new Map<string, ClientCacheEntry>();
const clientInFlight = new Map<string, Promise<WeatherForecast>>();

function coordKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

export async function fetchForecastCached(
  lat: number,
  lon: number,
  options?: { forceRefresh?: boolean }
): Promise<WeatherForecast> {
  const key = coordKey(lat, lon);
  const now = Date.now();
  const entry = clientForecastCache.get(key);

  if (!options?.forceRefresh && entry && now < entry.expiresAt) {
    return { ...entry.data, cached: true, stale: Boolean(entry.data.stale) };
  }

  const existing = clientInFlight.get(key);
  if (existing) return existing;

  const usableStale = entry && now < entry.staleUntil ? entry.data : null;

  const promise = apiRequest<{ forecast: WeatherForecast }>(
    `/weather/forecast?lat=${lat}&lon=${lon}`
  )
    .then((res) => {
      const forecast = res.forecast;
      const storedAt = Date.now();
      clientForecastCache.set(key, {
        data: forecast,
        expiresAt: storedAt + CLIENT_FRESH_TTL_MS,
        staleUntil: storedAt + CLIENT_STALE_TTL_MS,
      });
      return forecast;
    })
    .catch((err) => {
      if (usableStale) {
        const msg = err instanceof Error ? err.message : 'Unable to refresh live weather.';
        return {
          ...usableStale,
          cached: true,
          stale: true,
          staleReason: msg,
        };
      }
      throw err;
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
