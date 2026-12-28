import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { LanguageCode } from '../types/app';
import { EmptyState, PageHeader } from '../components/ui';

export function DiseaseResultsPage() {
  const { diseaseReports, navigate } = useApp();
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [explanations, setExplanations] = useState<Record<string, { lang: LanguageCode; text: string }>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const explainReport = async (reportId: string, lang: LanguageCode) => {
    setExplainingId(reportId);
    setErrors((prev) => ({ ...prev, [reportId]: '' }));
    try {
      const res = await apiRequest<{ explanation: string; language: LanguageCode }>('/disease/explain', {
        method: 'POST',
        body: JSON.stringify({ reportId, language: lang }),
      });
      setExplanations((prev) => ({ ...prev, [reportId]: { lang: res.language, text: res.explanation } }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [reportId]: err instanceof Error ? err.message : 'Unable to generate explanation right now.',
      }));
    } finally {
      setExplainingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Disease Analysis Reports"
        description="Saved crop scans returned by the dedicated FastAPI MobileNetV2 ML inference service."
        action={
          <button
            type="button"
            onClick={() => navigate('/crop-scanner')}
            className="px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
          >
            New Crop Scan
          </button>
        }
      />

      {diseaseReports.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No disease scans recorded"
          description="Submitted leaf photographs will appear here once your external FastAPI ML inference endpoint (ML_INFERENCE_URL) returns validated results."
          actionLabel="Open Crop Scanner"
          onAction={() => navigate('/crop-scanner')}
        />
      ) : (
        <div className="space-y-4">
          {diseaseReports.map((r) => {
            const uncertain =
              r.status === 'needs_review' ||
              r.result.prediction_status === 'uncertain' ||
              r.result.requires_expert_review;
            const unsupported = r.status === 'unsupported' || !r.result.supported;
            const exp = explanations[r.id];
            const errMsg = errors[r.id];

            return (
              <article key={r.id} className="bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-3 surface-card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#56665C] font-mono tabular-nums flex flex-wrap items-center gap-x-2">
                      <span>{r.createdAt.slice(0, 16).replace('T', ' ')}</span>
                      <span>·</span>
                      <span>{r.result.model_version}</span>
                      <span>·</span>
                      {unsupported ? (
                        <span className="font-sans font-semibold text-[#B91C1C]">Unsupported crop</span>
                      ) : uncertain ? (
                        <span className="font-sans font-semibold text-[#B45309] inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Uncertain / Needs review
                        </span>
                      ) : (
                        <span className="font-sans font-semibold text-[#15803D] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confident
                        </span>
                      )}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#101C18] mt-1">
                      {r.result.crop}: {r.result.prediction}
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#143D32] tabular-nums">
                    {(r.result.confidence * 100).toFixed(1)}%
                  </span>
                </div>

                {r.result.uncertainty_message && (
                  <p className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] leading-relaxed">
                    {r.result.uncertainty_message}
                  </p>
                )}

                {r.userDescription && (
                  <p className="text-sm text-[#4D5D53]">Farmer note: {r.userDescription}</p>
                )}

                {r.result.second_best_prediction && (
                  <p className="text-xs text-[#56665C] font-mono tabular-nums">
                    Runner-up: {r.result.second_best_prediction.display_name} (
                    {(r.result.second_best_prediction.probability * 100).toFixed(1)}%)
                  </p>
                )}

                {r.result.top_probabilities && r.result.top_probabilities.length > 0 && (
                  <p className="text-xs text-[#56665C] font-mono tabular-nums">
                    Top classes:{' '}
                    {r.result.top_probabilities
                      .map((tp) => `${tp.display_name} (${(tp.probability * 100).toFixed(1)}%)`)
                      .join(' · ')}
                  </p>
                )}

                {r.result.recommended_next_steps.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-[#4D5D53] space-y-1 leading-relaxed">
                    {r.result.recommended_next_steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                )}

                {!unsupported && (
                  <div className="pt-3 border-t border-[#ECECE2] space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#56665C]">Explain report in:</span>
                      {(['en', 'hi', 'mr'] as LanguageCode[]).map((lng) => (
                        <button
                          key={lng}
                          type="button"
                          disabled={explainingId === r.id}
                          onClick={() => explainReport(r.id, lng)}
                          className="px-2.5 py-1 text-xs font-medium bg-[#F7F6EF] border border-[#D4D6CA] rounded-md text-[#143D32] hover:border-[#143D32] disabled:opacity-50 cursor-pointer"
                        >
                          {lng === 'en' ? 'English' : lng === 'hi' ? 'हिन्दी' : 'मराठी'}
                        </button>
                      ))}
                    </div>
                    {explainingId === r.id && (
                      <p className="text-xs text-[#56665C]">Preparing plain-language explanation...</p>
                    )}
                    {errMsg && <p className="text-xs text-[#B91C1C]">{errMsg}</p>}
                    {exp && (
                      <div className="p-3 bg-[#F7F6EF] border border-[#E2E3D9] rounded-lg text-xs text-[#101C18] leading-relaxed whitespace-pre-wrap">
                        {exp.text}
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-[#56665C]">
                  {r.result.reference_source ? `Source: ${r.result.reference_source} · ` : ''}
                  {uncertain
                    ? 'Expert verification strongly recommended.'
                    : 'Advisory only — verify in field before treatment.'}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
