import React, { useState } from 'react';
import { AlertCircle, Plus, Sprout } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { GROWTH_STAGE_LABELS } from '../lib/i18n';
import { CropGrowthStage } from '../types/app';
import { EmptyState, PageHeader } from '../components/ui';

export function CropsPage() {
  const { farms, crops, commonCrops, refreshWorkspace, navigate } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [farmId, setFarmId] = useState(farms[0]?.id || '');
  const [name, setName] = useState('Tomato');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState(new Date().toISOString().slice(0, 10));
  const [growthStage, setGrowthStage] = useState<CropGrowthStage>('vegetative');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest('/crops', {
        method: 'POST',
        body: JSON.stringify({
          farmId: farmId || farms[0]?.id,
          name,
          variety,
          sowingDate,
          growthStage,
          notes,
        }),
      });
      await refreshWorkspace();
      setShowForm(false);
      setVariety('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save crop.');
    } finally {
      setSaving(false);
    }
  };

  if (farms.length === 0) {
    return (
      <div>
        <PageHeader title="Crops" description="Track crop varieties, sowing dates, and growth stages across your farms." />
        <EmptyState
          icon={<Sprout className="w-5 h-5" />}
          title="Add a farm before adding crops"
          description="Each crop belongs to a farm location so weather and frost thresholds stay accurate."
          actionLabel="Add Farm"
          onAction={() => navigate('/farms')}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Crops"
        description="Track crop varieties, sowing dates, and growth stages used by the frost engine and assistant."
        action={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Crop
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-6 space-y-4 surface-card">
          <h2 className="font-display text-xl font-semibold text-[#101C18]">Add a crop record</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Farm</label>
              <select
                value={farmId || farms[0]?.id}
                onChange={(e) => setFarmId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} — {f.district}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Crop</label>
              <select
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
              >
                {(commonCrops.length ? commonCrops : ['Tomato', 'Potato', 'Wheat', 'Mustard', 'Onion', 'Grape', 'Chickpea']).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Variety (Optional)</label>
              <input value={variety} onChange={(e) => setVariety(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Sowing Date</label>
              <input type="date" required value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Growth Stage</label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value as CropGrowthStage)}
                className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
              >
                {Object.entries(GROWTH_STAGE_LABELS).map(([val, lbl]) => (
                  <option key={val} value={val}>{lbl}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Notes</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional field observation" className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg" />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-[#B91C1C]">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-[#5A6A60] cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer">
              {saving ? 'Saving...' : 'Save Crop'}
            </button>
          </div>
        </form>
      )}

      {crops.length === 0 ? (
        <EmptyState
          icon={<Sprout className="w-5 h-5" />}
          title="No crops registered yet"
          description="Register crops with sowing dates and growth stages so frost thresholds match the sensitivity of your plants."
          actionLabel="Add Crop"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="bg-white border border-[#E2E3D9] rounded-xl overflow-x-auto surface-card">
          <table className="w-full text-sm text-left min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E2E3D9] text-xs text-[#5A6A60]">
                <th className="py-3 px-5 font-medium">Crop</th>
                <th className="py-3 px-4 font-medium">Farm</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium">Sowing Date</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE2]">
              {crops.map((c) => {
                const farm = farms.find((f) => f.id === c.farmId);
                return (
                  <tr key={c.id} className="hover:bg-[#F7F6EF]">
                    <td className="py-3.5 px-5 font-semibold text-[#101C18]">
                      {c.name}{c.variety ? <span className="font-normal text-[#5A6A60]"> · {c.variety}</span> : null}
                    </td>
                    <td className="py-3.5 px-4 text-[#4D5D53]">{farm?.name || '—'}</td>
                    <td className="py-3.5 px-4 text-[#4D5D53]">{GROWTH_STAGE_LABELS[c.growthStage] || c.growthStage}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#5A6A60] tabular-nums">{c.sowingDate}</td>
                    <td className="py-3.5 px-5 text-right space-x-3 text-xs font-semibold text-[#143D32]">
                      <button type="button" onClick={() => navigate('/frost-protection')} className="hover:underline cursor-pointer">
                        Frost Check
                      </button>
                      <button type="button" onClick={() => navigate('/crop-scanner')} className="hover:underline cursor-pointer">
                        Scan
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
