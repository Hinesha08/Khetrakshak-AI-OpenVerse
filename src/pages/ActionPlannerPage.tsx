import React, { useMemo, useState } from 'react';
import { CheckSquare, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { EmptyState, PageHeader, ProgressBar } from '../components/ui';

const PRIORITY_LABELS: Record<'high' | 'medium' | 'low', { text: string; color: string }> = {
  high: { text: 'High Priority', color: 'text-[#B91C1C]' },
  medium: { text: 'Medium Priority', color: 'text-[#B45309]' },
  low: { text: 'Routine', color: 'text-[#15803D]' },
};

export function ActionPlannerPage() {
  const { actions, refreshWorkspace, navigate } = useApp();
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const completedCount = actions.filter((a) => a.completed).length;
  const pct = actions.length > 0 ? (completedCount / actions.length) * 100 : 0;

  const filtered = useMemo(() => {
    if (filter === 'pending') return actions.filter((a) => !a.completed);
    if (filter === 'completed') return actions.filter((a) => a.completed);
    return actions;
  }, [actions, filter]);

  const handleToggle = async (id: string) => {
    await apiRequest(`/actions/${id}/toggle`, { method: 'PUT' });
    await refreshWorkspace();
  };

  return (
    <div>
      <PageHeader
        title="Smart Crop Action Planner"
        description="Context-backed prevention checklists created directly from your frost assessments and validated disease reports."
      />

      {actions.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-5 h-5" />}
          title="No active plans yet"
          description="Preventive steps are created automatically whenever a frost assessment flags attention/high risk or a verified ML scan recommends follow-up. Run a frost check to begin."
          actionLabel="Run Frost Assessment"
          onAction={() => navigate('/frost-protection')}
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="w-full sm:max-w-sm">
              <ProgressBar value={pct} label={`${completedCount} of ${actions.length} completed`} />
            </div>
            <div className="inline-flex items-center p-1 bg-[#EAEBE2] border border-[#E2E3D9] rounded-lg shrink-0">
              {(['all', 'pending', 'completed'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                    filter === k ? 'bg-white text-[#143D32] shadow-sm' : 'text-[#56665C] hover:text-[#101C18]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filtered.length === 0 ? (
              <p className="text-sm text-[#56665C] py-6 text-center">No items match this filter.</p>
            ) : (
              filtered.map((item) => {
                const prio = PRIORITY_LABELS[item.severity];
                return (
                  <article
                    key={item.id}
                    className={`bg-white border border-[#E2E3D9] rounded-xl p-6 transition-opacity ${
                      item.completed ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-label={item.completed ? 'Mark pending' : 'Mark complete'}
                        onClick={() => handleToggle(item.id)}
                        className="mt-0.5 text-[#143D32] cursor-pointer shrink-0"
                      >
                        {item.completed ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className={`font-display text-xl font-semibold ${item.completed ? 'line-through text-[#56665C]' : 'text-[#101C18]'}`}>
                            {item.title}
                          </h2>
                          <span className={`text-xs font-semibold ${prio.color}`}>{prio.text}</span>
                        </div>
                        <p className="text-xs text-[#56665C] mt-1">
                          When: {item.timing} · Source: {item.sourceRef}
                        </p>
                        <p className="text-sm text-[#4D5D53] mt-3">{item.whyItMatters}</p>
                        <ol className="list-decimal pl-5 mt-3 space-y-1.5 text-sm text-[#101C18]">
                          {item.steps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
