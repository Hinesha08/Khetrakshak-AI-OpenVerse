import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Camera,
  CloudSun,
  FileText,
  MapPin,
  MessageSquare,
  Snowflake,
  Sprout,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { buildNext24hChartData, fetchForecastCached } from '../lib/weatherCache';
import { GROWTH_STAGE_LABELS } from '../lib/i18n';
import { WeatherForecast } from '../types/app';
import { EmptyState, PageHeader, RiskIndicator, SkeletonRow } from '../components/ui';

export function DashboardPage() {
  const {
    user,
    farms,
    crops,
    selectedFarmId,
    setSelectedFarmId,
    frostReports,
    diseaseReports,
    alerts,
    actions,
    navigate,
    t,
  } = useApp();

  const selectedFarm = farms.find((f) => f.id === selectedFarmId) || farms[0] || null;
  const farmCrops = selectedFarm ? crops.filter((c) => c.farmId === selectedFarm.id) : [];
  const latestFrost = selectedFarm
    ? frostReports.find((r) => r.farmId === selectedFarm.id) || frostReports[0] || null
    : frostReports[0] || null;

  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherRetryTick, setWeatherRetryTick] = useState(0);

  useEffect(() => {
    if (!selectedFarm) {
      setForecast(null);
      setWeatherError(null);
      return;
    }
    let cancelled = false;
    setWeatherLoading(true);
    setWeatherError(null);
    fetchForecastCached(selectedFarm.latitude, selectedFarm.longitude, {
      forceRefresh: weatherRetryTick > 0,
    })
      .then((nextForecast) => {
        if (!cancelled) setForecast(nextForecast);
      })
      .catch((err) => {
        if (!cancelled) setWeatherError(err instanceof Error ? err.message : 'Unable to fetch weather.');
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFarm?.id, selectedFarm?.latitude, selectedFarm?.longitude, weatherRetryTick]);

  const { points: hourlyChart, hasValidSeries } = buildNext24hChartData(forecast);

  const openActions = actions.filter((a) => !a.completed).slice(0, 3);
  const recentAlerts = alerts.slice(0, 3);

  return (
    <div>
      <PageHeader
        kicker={
          selectedFarm
            ? `${selectedFarm.district}, ${selectedFarm.state} · ${selectedFarm.latitude.toFixed(2)}°N, ${selectedFarm.longitude.toFixed(2)}°E`
            : 'Farm Control Centre'
        }
        title={`Welcome back, ${user?.name || 'Farmer'}`}
        description="Live observations from Open-Meteo, calculated frost assessments, and priority actions tailored to your plots."
        action={
          farms.length > 0 ? (
            <select
              aria-label="Select farm"
              value={selectedFarm?.id || ''}
              onChange={(e) => setSelectedFarmId(e.target.value)}
              className="px-3.5 py-2.5 text-sm font-medium bg-white border border-[#D4D6CA] rounded-lg text-[#101C18] min-w-[200px]"
            >
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.district}
                </option>
              ))}
            </select>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/farms')}
              className="px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.addFarm}
            </button>
          )
        }
      />

      {/* Quick Actions */}
      <section className="mb-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: t.scanCrop, icon: Camera, path: '/crop-scanner' },
            { label: t.checkWeather, icon: CloudSun, path: '/weather' },
            { label: t.frostCheck, icon: Snowflake, path: '/frost-protection' },
            { label: t.askAssistant, icon: MessageSquare, path: '/assistant' },
            { label: t.kisanPathshala, icon: BookOpen, path: '/kisan-pathshala' },
            { label: t.viewReports, icon: FileText, path: '/disease-results' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="flex flex-col items-start gap-2.5 p-3.5 bg-white border border-[#E2E3D9] rounded-xl text-left hover:border-[#143D32] surface-card-interactive cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-[#F0EFE6] text-[#143D32] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#101C18] truncate w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {!selectedFarm ? (
        <EmptyState
          icon={<MapPin className="w-5 h-5" />}
          title="Register your first farm plot"
          description={t.noFarmsYet}
          actionLabel={t.addFarm}
          onAction={() => navigate('/farms')}
        />
      ) : (
        <div className="space-y-6">
          {/* Top Row: Live Weather Observation + Forecast Trend & Calculated Frost Risk */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 min-w-0 bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col justify-between surface-card">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <p className="text-xs text-[#56665C] mb-1">
                    Observed &amp; 24-Hour Forecast ·{' '}
                    {forecast?.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo'}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#101C18]">
                    {selectedFarm.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/weather')}
                  className="text-xs font-semibold text-[#143D32] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Full Forecast <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {weatherLoading ? (
                <div className="space-y-3">
                  <SkeletonRow className="h-14" />
                  <SkeletonRow className="h-44" />
                </div>
              ) : weatherError ? (
                <div className="p-4 text-sm text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#92400E]">
                        {/429|rate limit/i.test(weatherError)
                          ? 'Live weather temporarily rate limited'
                          : 'Weather forecast currently unavailable'}
                      </p>
                      <p className="text-xs text-[#92400E]/90 mt-0.5">{weatherError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeatherRetryTick((n) => n + 1)}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#FDE68A] text-[#92400E] rounded-md hover:border-[#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : forecast ? (
                <>
                  {forecast.stale && (
                    <div className="mb-4 px-3 py-2 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex items-center justify-between gap-2">
                      <span>
                        Showing stale cached weather from {forecast.fetchedAt.slice(0, 16).replace('T', ' ')} UTC.{' '}
                        {forecast.staleReason || 'Live refresh temporarily unavailable.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWeatherRetryTick((n) => n + 1)}
                        className="font-semibold underline shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 mb-5 border-b border-[#E2E3D9]">
                    <div>
                      <p className="text-xs text-[#56665C]">Observed Temp</p>
                      <p className="font-mono text-2xl font-semibold text-[#101C18] tabular-nums mt-0.5">
                        {forecast.current.temperatureC !== null ? `${forecast.current.temperatureC.toFixed(1)}°C` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#56665C]">Humidity</p>
                      <p className="font-mono text-2xl font-semibold text-[#101C18] tabular-nums mt-0.5">
                        {forecast.current.relativeHumidityPct !== null ? `${forecast.current.relativeHumidityPct}%` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#56665C]">Rainfall Now</p>
                      <p className="font-mono text-2xl font-semibold text-[#101C18] tabular-nums mt-0.5">
                        {forecast.current.precipitationMm !== null ? `${forecast.current.precipitationMm.toFixed(1)} mm` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#56665C]">Wind Speed</p>
                      <p className="font-mono text-2xl font-semibold text-[#101C18] tabular-nums mt-0.5">
                        {forecast.current.windSpeedKmh !== null ? `${forecast.current.windSpeedKmh.toFixed(0)} km/h` : '—'}
                      </p>
                    </div>
                  </div>

                  {hasValidSeries ? (
                    <div className="h-48 w-full min-w-0">
                      <ResponsiveContainer width="100%" height={192} minWidth={0}>
                        <AreaChart data={hourlyChart} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                          <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#56665C' }} interval={3} />
                          <YAxis tick={{ fontSize: 11, fill: '#56665C' }} unit="°" />
                          <Tooltip
                            contentStyle={{
                              borderRadius: 8,
                              border: '1px solid #E2E3D9',
                              fontSize: 12,
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="temp"
                            name="Forecast Temp (°C)"
                            stroke="#143D32"
                            fill="#B8E36B"
                            fillOpacity={0.35}
                            strokeWidth={2}
                            connectNulls
                          />
                          <Area
                            type="monotone"
                            dataKey="dew"
                            name="Dew Point (°C)"
                            stroke="#56665C"
                            fill="transparent"
                            strokeDasharray="4 4"
                            strokeWidth={1.5}
                            connectNulls
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-48 w-full rounded-lg border border-dashed border-[#D4D6CA] bg-[#FAF9F3] flex items-center justify-center text-xs text-[#56665C] px-4 text-center">
                      No hourly temperature forecast points are available for this window yet.
                    </div>
                  )}
                  <p className="text-xs text-[#78877D] mt-2 font-mono tabular-nums">
                    Observed {forecast.current.observedAt.replace('T', ' ')} · {forecast.timezone} ·{' '}
                    {forecast.source === 'met-norway' ? 'MET Norway' : 'Open-Meteo'}
                    {forecast.stale ? ' · stale cached' : forecast.cached ? ' · cached' : ''}
                  </p>
                </>
              ) : null}
            </div>

            <div className="lg:col-span-4 bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col justify-between surface-card">
              <div>
                <p className="text-xs text-[#56665C] mb-1">Calculated Risk Assessment</p>
                <h2 className="font-display text-2xl font-semibold text-[#101C18] mb-4">
                  Frost Status
                </h2>

                {latestFrost ? (
                  <div className="space-y-4">
                    <RiskIndicator level={latestFrost.riskLevel} />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#101C18]">
                        {latestFrost.cropName} · {GROWTH_STAGE_LABELS[latestFrost.growthStage] || latestFrost.growthStage}
                      </p>
                      <p className="text-xs text-[#56665C]">{latestFrost.farmName}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E2E3D9]">
                      <div>
                        <p className="text-xs text-[#56665C]">48h Min Temp</p>
                        <p className="font-mono text-xl font-semibold tabular-nums">
                          {latestFrost.minForecastTempC !== null ? `${latestFrost.minForecastTempC.toFixed(1)}°C` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#56665C]">Risk Hours</p>
                        <p className="font-mono text-xl font-semibold tabular-nums">
                          {latestFrost.dangerHoursCount}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#56665C] leading-relaxed">
                      {latestFrost.reasons[0]}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#56665C] leading-relaxed">
                    Run a deterministic frost risk assessment to compare 48-hour forecasts against crop-stage thresholds.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigate('/frost-protection')}
                className="mt-6 w-full py-2.5 px-4 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
              >
                {t.runAssessment}
              </button>
            </div>
          </div>

          {/* Middle Row: Crops, Action Plan, Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 surface-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-semibold text-[#101C18]">Registered Crops</h3>
                <button
                  type="button"
                  onClick={() => navigate('/crops')}
                  className="text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
              {farmCrops.length === 0 ? (
                <div className="text-sm text-[#56665C] space-y-3">
                  <p>No crops registered on {selectedFarm.name} yet.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/crops')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D32] hover:underline cursor-pointer"
                  >
                    <Sprout className="w-4 h-4" />
                    {t.addCrop}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#ECECE2]">
                  {farmCrops.map((c) => (
                    <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#101C18] truncate">{c.name}</p>
                        <p className="text-xs text-[#56665C]">
                          {GROWTH_STAGE_LABELS[c.growthStage] || c.growthStage} · Sown {c.sowingDate}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 surface-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-semibold text-[#101C18]">Priority Actions</h3>
                <button
                  type="button"
                  onClick={() => navigate('/action-planner')}
                  className="text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  Open Planner
                </button>
              </div>
              {openActions.length === 0 ? (
                <p className="text-sm text-[#56665C] leading-relaxed">
                  Action checklists appear automatically when frost assessments flag attention/high risk or ML scans return follow-up steps.
                </p>
              ) : (
                <div className="divide-y divide-[#ECECE2]">
                  {openActions.map((a) => (
                    <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-[#101C18]">{a.title}</p>
                      <p className="text-xs text-[#56665C] mt-1">{a.timing}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 surface-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-semibold text-[#101C18]">{t.importantAlerts}</h3>
                <button
                  type="button"
                  onClick={() => navigate('/notifications')}
                  className="text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {recentAlerts.length === 0 && (forecast?.alerts?.length || 0) === 0 ? (
                <div className="flex items-start gap-2.5 text-sm text-[#56665C]">
                  <Bell className="w-4 h-4 shrink-0 mt-0.5 text-[#78877D]" />
                  <span>No active weather or frost advisories for {selectedFarm.name}.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#ECECE2]">
                  {recentAlerts.slice(0, 2).map((al) => (
                    <div key={al.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-[#101C18]">{al.title}</p>
                      <p className="text-xs text-[#56665C] mt-0.5">{al.message}</p>
                    </div>
                  ))}
                  {forecast?.alerts?.slice(0, 2).map((al) => (
                    <div key={al.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-[#101C18]">{al.title}</p>
                      <p className="text-xs text-[#56665C] mt-0.5">{al.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Crop Health Strip */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 surface-card">
            <div>
              <p className="text-xs text-[#56665C]">Crop Health Monitoring &amp; Scan History</p>
              <p className="text-sm font-semibold text-[#101C18] mt-1">
                {diseaseReports.length === 0
                  ? 'No leaf scans recorded yet. Prepare photos via live camera or gallery upload.'
                  : `${diseaseReports.length} scan(s) saved — latest: ${diseaseReports[0].cropName} (${diseaseReports[0].result.prediction})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/crop-scanner')}
              className="px-4 py-2 text-sm font-semibold border border-[#143D32] text-[#143D32] bg-white rounded-lg hover:bg-[#143D32] hover:text-white btn-depth-light whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.scanCrop}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
