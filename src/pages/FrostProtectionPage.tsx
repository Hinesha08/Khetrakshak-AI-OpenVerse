import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckSquare, Info, Snowflake, Square } from 'lucide-react';
import {
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { GROWTH_STAGE_LABELS } from '../lib/i18n';
import { CropGrowthStage, FrostReport } from '../types/app';
import { EmptyState, PageHeader, RiskIndicator } from '../components/ui';

export function FrostProtectionPage() {
  const { farms, crops, frostReports, refreshWorkspace, navigate, selectedFarmId } = useApp();

  const [farmId, setFarmId] = useState(selectedFarmId || farms[0]?.id || '');
  const availableCrops = useMemo(() => crops.filter((c) => c.farmId === farmId), [crops, farmId]);
  const [cropId, setCropId] = useState(availableCrops[0]?.id || '');
  const [stageOverride, setStageOverride] = useState<CropGrowthStage | ''>('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<FrostReport | null>(frostReports[0] || null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const handleFarmSelect = (nextFarmId: string) => {
    setFarmId(nextFarmId);
    const nextCrop = crops.find((c) => c.farmId === nextFarmId);
    setCropId(nextCrop?.id || '');
    setStageOverride('');
  };

  const handleRun = async () => {
    if (!farmId || !cropId) {
      setError('Select both a farm and a crop before running an assessment.');
      return;
    }
    setRunning(true);
    setError(null);
    setCheckedSteps({});
    try {
      const res = await apiRequest<{ report: FrostReport }>('/frost/assess', {
        method: 'POST',
        body: JSON.stringify({
          farmId,
          cropId,
          growthStage: stageOverride || undefined,
        }),
      });
      setActiveReport(res.report);
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute frost assessment.');
    } finally {
      setRunning(false);
    }
  };

  if (farms.length === 0 || crops.length === 0) {
    return (
      <div>
        <PageHeader
          title="Frost Protection Centre"
          description="Deterministic crop-specific and growth-stage-specific radiation frost risk assessment powered by live weather."
        />
        <EmptyState
          icon={<Snowflake className="w-5 h-5" />}
          title="Register a farm and crop first"
          description="Frost sensitivity depends on both your field location and your crop growth stage. Add a farm and at least one crop to evaluate risk."
          actionLabel={farms.length === 0 ? 'Add Farm' : 'Add Crop'}
          onAction={() => navigate(farms.length === 0 ? '/farms' : '/crops')}
        />
      </div>
    );
  }

  const timelineData = activeReport
    ? activeReport.hourlyTimeline.map((pt) => ({
        time: pt.time.slice(11, 16),
        temp: pt.temperatureC,
        dew: pt.dewPointC,
      }))
    : [];

  return (
    <div>
      <PageHeader
        kicker="Deterministic Agronomic Engine · Crop & Stage Thresholds"
        title="Frost Protection Centre"
        description="Understand what is happening, why it matters for your crop stage, when to watch closely, and which practical steps to consider."
      />

      {/* Run Assessment Controls */}
      <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-[#46564C] mb-1.5">Farm</label>
            <select
              value={farmId}
              onChange={(e) => handleFarmSelect(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
            >
              {farms.map((f) => (
                <option key={f.id} value={f.id}>{f.name} — {f.district}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46564C] mb-1.5">Crop</label>
            <select
              value={cropId}
              onChange={(e) => setCropId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
            >
              {availableCrops.length === 0 ? (
                <option value="">No crops on this farm</option>
              ) : (
                availableCrops.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46564C] mb-1.5">Growth Stage Override</label>
            <select
              value={stageOverride}
              onChange={(e) => setStageOverride(e.target.value as CropGrowthStage | '')}
              className="w-full px-3 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
            >
              <option value="">Use saved crop stage</option>
              {Object.entries(GROWTH_STAGE_LABELS).map(([val, lbl]) => (
                <option key={val} value={val}>{lbl}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={running || !cropId}
            onClick={handleRun}
            className="py-2.5 px-5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {running ? 'Assessing...' : 'Run Assessment'}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 p-3 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {activeReport ? (
        <div className="space-y-6">
          {/* Four Farmer Questions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-5 space-y-2">
              <p className="text-xs font-medium text-[#56665C]">1. What is happening?</p>
              <RiskIndicator level={activeReport.riskLevel} />
              <p className="font-mono text-sm font-medium text-[#101C18] tabular-nums pt-1">
                Min 48h: {activeReport.minForecastTempC !== null ? `${activeReport.minForecastTempC.toFixed(1)}°C` : '—'}
              </p>
            </div>
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-5 space-y-2">
              <p className="text-xs font-medium text-[#56665C]">2. Why does it matter?</p>
              <p className="text-sm font-semibold text-[#101C18]">
                {activeReport.cropName} ({GROWTH_STAGE_LABELS[activeReport.growthStage]})
              </p>
              <p className="text-xs text-[#56665C] leading-snug">
                Yellow &le; {activeReport.thresholdRef.yellowThresholdC}°C · Red &le; {activeReport.thresholdRef.redThresholdC}°C
              </p>
            </div>
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-5 space-y-2">
              <p className="text-xs font-medium text-[#56665C]">3. When to pay attention?</p>
              <p className="font-mono text-sm font-semibold text-[#101C18] tabular-nums">
                {activeReport.dangerWindowStart
                  ? activeReport.dangerWindowStart.replace('T', ' ')
                  : 'No risk window'}
              </p>
              <p className="text-xs text-[#56665C]">
                {activeReport.dangerHoursCount} hour(s) inside threshold band
              </p>
            </div>
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-5 space-y-2">
              <p className="text-xs font-medium text-[#56665C]">4. Priority check</p>
              <p className="text-xs text-[#36443B] leading-relaxed">
                {activeReport.recommendedSteps[0]}
              </p>
            </div>
          </div>

          {/* Detailed Chart & Reasoning */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col">
              <div className="mb-4">
                <h2 className="font-display text-xl font-semibold text-[#101C18]">
                  48-Hour Temperature vs Crop Thresholds
                </h2>
                <p className="text-xs text-[#56665C] mt-0.5">
                  {activeReport.thresholdRef.stageMultiplierNote}
                </p>
              </div>
              <div className="h-64 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={timelineData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#56665C' }} interval={5} />
                    <YAxis tick={{ fontSize: 11, fill: '#56665C' }} unit="°C" />
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E3D9', fontSize: 12 }} />
                    <ReferenceLine
                      y={activeReport.thresholdRef.yellowThresholdC}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      label={{ value: 'Attention', position: 'insideTopRight', fontSize: 11, fill: '#B45309' }}
                    />
                    <ReferenceLine
                      y={activeReport.thresholdRef.redThresholdC}
                      stroke="#DC2626"
                      strokeDasharray="4 4"
                      label={{ value: 'High Risk', position: 'insideTopRight', fontSize: 11, fill: '#B91C1C' }}
                    />
                    <Line type="monotone" dataKey="temp" name="2m Air Temp (°C)" stroke="#143D32" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="dew" name="Dew Point (°C)" stroke="#56665C" strokeDasharray="3 3" strokeWidth={1.5} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-[#78877D] mt-3">
                Source: {activeReport.thresholdRef.sourceReference}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-5">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#101C18] mb-2">
                  Risk Explanation
                </h3>
                <ul className="space-y-1.5 text-sm text-[#4D5D53] list-disc pl-5 leading-relaxed">
                  {activeReport.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#ECECE2]">
                <h3 className="text-xs font-semibold text-[#101C18] mb-2.5">Prevention Checklist</h3>
                <div className="space-y-2">
                  {activeReport.recommendedSteps.map((step, i) => {
                    const done = Boolean(checkedSteps[i]);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCheckedSteps((prev) => ({ ...prev, [i]: !prev[i] }))}
                        className="w-full flex items-start gap-2.5 text-left text-sm cursor-pointer"
                      >
                        {done ? (
                          <CheckSquare className="w-4 h-4 text-[#143D32] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[#78877D] shrink-0 mt-0.5" />
                        )}
                        <span className={done ? 'line-through text-[#78877D]' : 'text-[#36443B]'}>
                          {step}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#F0EFE6] border border-[#E2E3D9] rounded-xl p-5 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#143D32] shrink-0 mt-0.5" />
            <ul className="space-y-1 text-xs text-[#4D5D53] leading-relaxed list-disc pl-4">
              {activeReport.limitations.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E3D9] rounded-xl p-8 text-center text-sm text-[#56665C]">
          Select a farm and crop above and click <strong>Run Assessment</strong> to evaluate live 48-hour frost risk.
        </div>
      )}

      {frostReports.length > 0 && (
        <div className="mt-8 bg-white border border-[#E2E3D9] rounded-xl p-6 overflow-x-auto">
          <h3 className="font-display text-xl font-semibold text-[#101C18] mb-4">Historical Assessments</h3>
          <table className="w-full text-sm text-left min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E2E3D9] text-xs text-[#56665C]">
                <th className="py-2.5 pr-4 font-medium">Assessed</th>
                <th className="py-2.5 px-3 font-medium">Farm</th>
                <th className="py-2.5 px-3 font-medium">Crop</th>
                <th className="py-2.5 px-3 font-medium text-right">Min Temp</th>
                <th className="py-2.5 pl-3 font-medium text-right">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE2]">
              {frostReports.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => {
                    setActiveReport(r);
                    setCheckedSteps({});
                  }}
                  className="hover:bg-[#F7F6EF] cursor-pointer"
                >
                  <td className="py-3 pr-4 font-mono text-xs text-[#56665C] tabular-nums">
                    {r.assessedAt.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="py-3 px-3 text-[#101C18] font-medium">{r.farmName}</td>
                  <td className="py-3 px-3 text-[#4D5D53]">{r.cropName}</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                    {r.minForecastTempC !== null ? `${r.minForecastTempC.toFixed(1)}°C` : '—'}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <RiskIndicator level={r.riskLevel} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
