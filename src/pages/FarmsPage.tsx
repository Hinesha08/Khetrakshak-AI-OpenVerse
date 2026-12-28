import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Plus, Trash2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { EmptyState, PageHeader } from '../components/ui';

export function FarmsPage() {
  const { farms, states, refreshWorkspace, navigate } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [stateName, setStateName] = useState(states[0]?.state || 'Maharashtra');
  const [district, setDistrict] = useState(states[0]?.districts[0]?.district || 'Nashik');
  const [village, setVillage] = useState('');
  const [lat, setLat] = useState(states[0]?.districts[0]?.latitude || 19.9975);
  const [lon, setLon] = useState(states[0]?.districts[0]?.longitude || 73.7898);
  const [sizeAcres, setSizeAcres] = useState('');
  const [soilType, setSoilType] = useState('Loam');
  const [irrigationType, setIrrigationType] = useState('Drip');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const districts = useMemo(
    () => states.find((s) => s.state === stateName)?.districts || [],
    [states, stateName]
  );

  const onStateChange = (next: string) => {
    setStateName(next);
    const first = states.find((s) => s.state === next)?.districts[0];
    if (first) {
      setDistrict(first.district);
      setLat(first.latitude);
      setLon(first.longitude);
    }
  };

  const onDistrictChange = (next: string) => {
    setDistrict(next);
    const found = districts.find((d) => d.district === next);
    if (found) {
      setLat(found.latitude);
      setLon(found.longitude);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(Number(pos.coords.latitude.toFixed(4)));
      setLon(Number(pos.coords.longitude.toFixed(4)));
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest('/farms', {
        method: 'POST',
        body: JSON.stringify({
          name,
          state: stateName,
          district,
          village,
          latitude: Number(lat),
          longitude: Number(lon),
          sizeAcres: sizeAcres ? Number(sizeAcres) : null,
          soilType,
          irrigationType,
        }),
      });
      await refreshWorkspace();
      setShowForm(false);
      setName('');
      setVillage('');
      setSizeAcres('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save farm.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/farms/${id}`, { method: 'DELETE' });
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete farm.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Farms"
        description="Manage your agricultural plots and coordinates for localized weather forecasts and frost protection."
        action={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Farm
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-6 space-y-4 surface-card">
          <h2 className="font-display text-xl font-semibold text-[#101C18]">Register a new farm</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Farm Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. East River Plot"
                className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">State</label>
              <select value={stateName} onChange={(e) => onStateChange(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg">
                {states.map((s) => (
                  <option key={s.state} value={s.state}>{s.state}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">District</label>
              <select value={district} onChange={(e) => onDistrictChange(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg">
                {districts.map((d) => (
                  <option key={d.district} value={d.district}>{d.district}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Village (Optional)</label>
              <input value={village} onChange={(e) => setVillage(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Soil Type</label>
              <select value={soilType} onChange={(e) => setSoilType(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg">
                <option value="Loam">Loam</option>
                <option value="Black Cotton">Black Cotton</option>
                <option value="Alluvial">Alluvial</option>
                <option value="Clay">Clay</option>
                <option value="Sandy Loam">Sandy Loam</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Size (Acres, optional)</label>
              <input type="number" step="0.1" min="0.1" value={sizeAcres} onChange={(e) => setSizeAcres(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46564C] mb-1">Irrigation</label>
              <select value={irrigationType} onChange={(e) => setIrrigationType(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg">
                <option value="Drip">Drip</option>
                <option value="Furrow">Furrow</option>
                <option value="Sprinkler">Sprinkler</option>
                <option value="Rainfed">Rainfed</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-3">
              <p className="text-xs font-mono text-[#5A6A60] tabular-nums">
                {lat.toFixed(4)}°N, {lon.toFixed(4)}°E
              </p>
              <button type="button" onClick={handleUseLocation} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D32] hover:underline cursor-pointer">
                <Navigation className="w-3.5 h-3.5" /> Use browser location
              </button>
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
              {saving ? 'Saving...' : 'Save Farm'}
            </button>
          </div>
        </form>
      )}

      {farms.length === 0 ? (
        <EmptyState
          icon={<MapPin className="w-5 h-5" />}
          title="No farms added yet"
          description="Add your first farm plot with district or browser coordinates to unlock real Open-Meteo forecasts and frost risk alerts."
          actionLabel="Add Farm"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {farms.map((farm) => (
            <article key={farm.id} className="bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col justify-between surface-card-interactive hover:border-[#C5CCC0]">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold text-[#101C18]">{farm.name}</h3>
                  <button
                    type="button"
                    aria-label={`Delete ${farm.name}`}
                    onClick={() => handleDelete(farm.id)}
                    className="p-1.5 text-[#78877D] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-[#5A6A60] mt-1">
                  {farm.village ? `${farm.village}, ` : ''}{farm.district}, {farm.state}
                </p>
                <div className="mt-4 pt-4 border-t border-[#ECECE2] space-y-1.5 text-xs text-[#4D5D53]">
                  <p>Soil: {farm.soilType} · Irrigation: {farm.irrigationType}</p>
                  {farm.sizeAcres && <p>Area: {farm.sizeAcres} acres</p>}
                  <p className="font-mono text-[#78877D] tabular-nums">
                    {farm.latitude.toFixed(4)}°N, {farm.longitude.toFixed(4)}°E
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-4 text-xs font-semibold text-[#143D32]">
                <button type="button" onClick={() => navigate('/weather')} className="hover:underline cursor-pointer">
                  Weather
                </button>
                <button type="button" onClick={() => navigate('/frost-protection')} className="hover:underline cursor-pointer">
                  Frost Check
                </button>
                <button type="button" onClick={() => navigate('/crops')} className="hover:underline cursor-pointer">
                  Crops
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
