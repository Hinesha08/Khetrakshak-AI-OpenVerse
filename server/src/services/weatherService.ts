import { env } from '../config/env';
import {
  DerivedWeatherAlert,
  WeatherCurrent,
  WeatherDailyPoint,
  WeatherForecast,
  WeatherHourlyPoint,
} from '../types/index';

interface CacheEntry {
  data: WeatherForecast;
  expiresAt: number;
}

const forecastCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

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

  const key = cacheKey(lat, lon, timezone);
  const cached = forecastCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return { ...cached.data, cached: true };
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

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`WEATHER_UPSTREAM_ERROR: Open-Meteo returned HTTP ${response.status}`);
  }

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
  };

  forecastCache.set(key, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
  return result;
}

export async function fetchWeatherHistory(
  lat: number,
  lon: number,
  days = 7,
  timezone = 'Asia/Kolkata'
): Promise<{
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
}> {
  const safeDays = Math.min(30, Math.max(1, Math.floor(days)));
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

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`WEATHER_HISTORY_ERROR: Open-Meteo Archive returned HTTP ${response.status}`);
  }
  const json = (await response.json()) as Record<string, any>;
  const times: string[] = Array.isArray(json.daily?.time) ? json.daily.time : [];
  return {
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
}
