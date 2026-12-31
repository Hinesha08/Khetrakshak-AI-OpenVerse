import React, { useEffect, useState } from 'react';
import { AlertCircle, CloudRain, Droplets, MapPin, Thermometer, Wind } from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { fetchForecastCached } from '../lib/weatherCache';
import { WeatherForecast } from '../types/app';
import { EmptyState, PageHeader, SkeletonRow } from '../components/ui';

function deriveCropInsights(forecast: WeatherForecast, cropNames: string[]): string[] {
  const insights: string[] = [];
  const next48 = forecast.hourly.slice(0, 48);
  const label = cropNames.length > 0 ? cropNames.join(', ') : 'your registered crops';

  const maxWind = Math.max(0, ...next48.map((h) => h.windSpeedKmh ?? 0));
  const rainSum = next48.reduce((s, h) => s + (h.precipitationMm ?? 0), 0);
  const minTemp = next48
    .map((h) => h.temperatureC)
    .filter((v): v is number => v !== null)
    .reduce<number | null>((acc, v) => (acc === null || v < acc ? v : acc), null);
  const avgHumidity = next48
    .map((h) => h.relativeHumidityPct)
    .filter((v): v is number => v !== null);
  const meanRh = avgHumidity.length ? avgHumidity.reduce((a, b) => a + b, 0) / avgHumidity.length : null;

  if (minTemp !== null && minTemp <= 6) {
    insights.push(
      `Overnight forecast dips to ${minTemp.toFixed(1)}°C. Check the Frost Protection Centre for ${label} thresholds before evening.`
    );
  }
  if (rainSum >= 5) {
    insights.push(
      `About ${rainSum.toFixed(1)} mm rainfall is forecast over the next 48 hours. Consider holding foliar sprays until dry windows open.`
    );
  } else if (maxWind >= 20) {
    insights.push(
      `Forecast winds peak near ${maxWind.toFixed(0)} km/h. High wind increases spray drift; prefer calmer early-morning intervals.`
    );
  }
  if (meanRh !== null && meanRh >= 80) {
    insights.push(
      `Average forecast humidity is ${meanRh.toFixed(0)}% over the next 48 hours. Monitor lower canopies on ${label} for prolonged leaf wetness.`
    );
  }
  if (insights.length === 0) {
    insights.push(
      `Next 48 hours show moderate temperature, wind, and rainfall conditions for ${label}. Continue routine field monitoring.`
    );
  }
  return insights;
}

export function WeatherPage() {
  const { farms, crops, selectedFarmId, setSelectedFarmId, navigate } = useApp();
  const farm = farms.find((f) => f.id === selectedFarmId) || farms[0] || null;
  const farmCropNames = farm ? crops.filter((c) => c.farmId === farm.id).map((c) => c.name) : [];

  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ date: string; tempMinC: number | null; tempMaxC: number | null; precipitationSumMm: number | null }>>([]);

  useEffect(() => {
    if (!farm) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      fetchForecastCached(farm.latitude, farm.longitude),
      apiRequest<{ history: { daily: Array<{ date: string; tempMinC: number | null; tempMaxC: number | null; precipitationSumMm: number | null }> } }>(
        `/weather/history?lat=${farm.latitude}&lon=${farm.longitude}&days=7`
      ).catch(() => null),
    ])
      .then(([nextForecast, hRes]) => {
        if (!cancelled) {
          setForecast(nextForecast);
          if (hRes?.history?.daily) setHistory(hRes.history.daily);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load Open-Meteo weather.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [farm?.id, farm?.latitude, farm?.longitude]);

  if (!farm) {
    return (
      <div>
        <PageHeader title="Weather Intelligence" description="Live Open-Meteo observations and hourly forecasts for your farms." />
        <EmptyState
          icon={<MapPin className="w-5 h-5" />}
          title="Select or add a farm"
          description="Weather forecasts require real coordinates. Register a farm plot to begin tracking hourly conditions."
          actionLabel="Add Farm"
          onAction={() => navigate('/farms')}
        />
      </div>
    );
  }

  const hourlyData = forecast
    ? forecast.hourly.slice(0, 48).map((h) => ({
        time: `${h.time.slice(5, 10)} ${h.time.slice(11, 16)}`,
        short: h.time.slice(11, 16),
        temp: h.temperatureC,
        dew: h.dewPointC,
        rain: h.precipitationMm ?? 0,
        soil0: h.soilTemperature0cmC,
      }))
    : [];

  const insights = forecast ? deriveCropInsights(forecast, farmCropNames) : [];

  const sourceLabel = forecast?.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo';

  return (
    <div>
      <PageHeader
        kicker={`${sourceLabel} Live Feed · ${farm.district}, ${farm.state}`}
        title="Weather Intelligence"
        description="Clearly separating current observed readings from 48-hour and 7-day forecast trends."
        action={
          <select
            value={farm.id}
            onChange={(e) => setSelectedFarmId(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-medium bg-white border border-[#D4D6CA] rounded-lg"
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>{f.name} — {f.district}</option>
            ))}
          </select>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <SkeletonRow className="h-28" />
          <SkeletonRow className="h-72" />
        </div>
      ) : error ? (
        <div className="p-4 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : forecast ? (
        <div className="space-y-6">
          {/* Current Observed Strip */}
          <div>
            <p className="text-xs font-medium text-[#56665C] mb-2">
              Current Observations ({forecast.current.observedAt.replace('T', ' ')})
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Air Temp', value: forecast.current.temperatureC !== null ? `${forecast.current.temperatureC.toFixed(1)}°C` : '—', icon: Thermometer },
                { label: 'Dew Point', value: forecast.current.dewPointC !== null ? `${forecast.current.dewPointC.toFixed(1)}°C` : '—', icon: Droplets },
                { label: 'Humidity', value: forecast.current.relativeHumidityPct !== null ? `${forecast.current.relativeHumidityPct}%` : '—', icon: Droplets },
                { label: 'Wind Speed', value: forecast.current.windSpeedKmh !== null ? `${forecast.current.windSpeedKmh.toFixed(0)} km/h` : '—', icon: Wind },
                { label: 'Precipitation', value: forecast.current.precipitationMm !== null ? `${forecast.current.precipitationMm.toFixed(1)} mm` : '—', icon: CloudRain },
                { label: 'Soil (0 cm)', value: forecast.current.soilTemperature0cmC !== null ? `${forecast.current.soilTemperature0cmC.toFixed(1)}°C` : '—', icon: Thermometer },
              ].map((item) => (
                <div key={item.label} className="bg-white border border-[#E2E3D9] rounded-xl p-4">
                  <p className="text-xs text-[#56665C]">{item.label}</p>
                  <p className="font-mono text-xl font-semibold text-[#101C18] tabular-nums mt-1.5">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Contextual Crop Insights from Real Forecast */}
          <div className="bg-[#F0EFE6] border border-[#E2E3D9] rounded-xl p-5 space-y-2">
            <p className="text-xs font-semibold text-[#143D32]">
              Forecast Crop Insights (Derived from {sourceLabel} 48h Forecast)
            </p>
            <ul className="space-y-1.5 text-sm text-[#36443B] list-disc pl-5">
              {insights.map((ins, i) => (
                <li key={i}>{ins}</li>
              ))}
            </ul>
          </div>

          {forecast.alerts.length > 0 && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5 space-y-2">
              <p className="text-xs font-semibold text-[#B45309]">Weather Advisories</p>
              {forecast.alerts.map((al) => (
                <div key={al.id} className="text-sm text-[#101C18]">
                  <span className="font-semibold">{al.title}:</span> {al.detail}
                </div>
              ))}
            </div>
          )}

          {forecast.stale && (
            <div className="p-3.5 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl">
              Showing stale cached weather from {forecast.fetchedAt.slice(0, 16).replace('T', ' ')} UTC.{' '}
              {forecast.staleReason || 'Live refresh temporarily unavailable.'}
            </div>
          )}

          {/* 48h Temp & Dew Point Chart */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 min-w-0">
            <div className="mb-5">
              <h2 className="font-display text-xl font-semibold text-[#101C18]">48-Hour Temperature, Dew Point &amp; Soil Trend</h2>
              <p className="text-xs text-[#56665C] mt-0.5 font-mono tabular-nums">
                Forecast · {forecast.latitude.toFixed(4)}°N, {forecast.longitude.toFixed(4)}°E{' '}
                {forecast.stale ? '(stale cached)' : forecast.cached ? '(cached)' : ''}
              </p>
            </div>
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height={288} minWidth={0}>
                <ComposedChart data={hourlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <XAxis dataKey="short" tick={{ fontSize: 11, fill: '#56665C' }} interval={5} />
                  <YAxis tick={{ fontSize: 11, fill: '#56665C' }} unit="°C" />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E3D9', fontSize: 12 }} />
                  <Area type="monotone" dataKey="temp" name="Air Temp (°C)" stroke="#143D32" fill="#B8E36B" fillOpacity={0.28} strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="dew" name="Dew Point (°C)" stroke="#245B45" strokeDasharray="4 4" dot={false} strokeWidth={1.5} connectNulls />
                  <Line type="monotone" dataKey="soil0" name="Soil 0cm (°C)" stroke="#B45309" dot={false} strokeWidth={1.5} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Hourly Rain Chart */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#101C18] mb-5">48-Hour Precipitation Forecast (mm)</h2>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height={208} minWidth={0}>
                <BarChart data={hourlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <XAxis dataKey="short" tick={{ fontSize: 11, fill: '#56665C' }} interval={5} />
                  <YAxis tick={{ fontSize: 11, fill: '#56665C' }} unit="mm" />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E3D9', fontSize: 12 }} />
                  <Bar dataKey="rain" name="Precipitation (mm)" fill="#245B45" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 7-Day Forecast Table */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 overflow-x-auto">
            <h2 className="font-display text-xl font-semibold text-[#101C18] mb-4">7-Day Forecast</h2>
            <table className="w-full text-sm text-left min-w-[540px]">
              <thead>
                <tr className="border-b border-[#E2E3D9] text-xs text-[#56665C]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium text-right">Min</th>
                  <th className="py-2.5 px-3 font-medium text-right">Max</th>
                  <th className="py-2.5 px-3 font-medium text-right">Rain Sum</th>
                  <th className="py-2.5 px-3 font-medium text-right">Rain Prob.</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Max Wind</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE2] font-mono text-xs tabular-nums">
                {forecast.daily.map((d) => (
                  <tr key={d.date} className="hover:bg-[#F7F6EF]">
                    <td className="py-3 pr-4 font-sans font-medium text-[#101C18]">{d.date}</td>
                    <td className="py-3 px-3 text-right">{d.tempMinC !== null ? `${d.tempMinC.toFixed(1)}°C` : '—'}</td>
                    <td className="py-3 px-3 text-right">{d.tempMaxC !== null ? `${d.tempMaxC.toFixed(1)}°C` : '—'}</td>
                    <td className="py-3 px-3 text-right">{d.precipitationSumMm !== null ? `${d.precipitationSumMm.toFixed(1)} mm` : '—'}</td>
                    <td className="py-3 px-3 text-right">{d.precipitationProbabilityMaxPct !== null ? `${d.precipitationProbabilityMaxPct}%` : '—'}</td>
                    <td className="py-3 pl-3 text-right">{d.windSpeedMaxKmh !== null ? `${d.windSpeedMaxKmh.toFixed(0)} km/h` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {history.length > 0 && (
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 overflow-x-auto">
              <h2 className="font-display text-xl font-semibold text-[#101C18] mb-4">Observed Past 7 Days</h2>
              <table className="w-full text-sm text-left min-w-[420px]">
                <thead>
                  <tr className="border-b border-[#E2E3D9] text-xs text-[#56665C]">
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium text-right">Min</th>
                    <th className="py-2.5 px-3 font-medium text-right">Max</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Rain Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE2] font-mono text-xs tabular-nums">
                  {history.map((d) => (
                    <tr key={d.date}>
                      <td className="py-2.5 pr-4 font-sans text-[#101C18]">{d.date}</td>
                      <td className="py-2.5 px-3 text-right">{d.tempMinC !== null ? `${d.tempMinC.toFixed(1)}°C` : '—'}</td>
                      <td className="py-2.5 px-3 text-right">{d.tempMaxC !== null ? `${d.tempMaxC.toFixed(1)}°C` : '—'}</td>
                      <td className="py-2.5 pl-3 text-right">{d.precipitationSumMm !== null ? `${d.precipitationSumMm.toFixed(1)} mm` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
