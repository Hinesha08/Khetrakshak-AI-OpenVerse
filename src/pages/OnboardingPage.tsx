import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { GROWTH_STAGE_LABELS, LANGUAGE_LABELS } from '../lib/i18n';
import { Crop, CropGrowthStage, Farm, LanguageCode, SafeUser } from '../types/app';

export function OnboardingPage() {
  const { user, states, commonCrops, language, setLanguage, refreshWorkspace, updateUserLocal, navigate } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [farmerName, setFarmerName] = useState(user?.name || '');
  const [prefLang, setPrefLang] = useState<LanguageCode>(user?.language || language);
  const [selectedState, setSelectedState] = useState(user?.state || states[0]?.state || 'Maharashtra');
  const [selectedDistrict, setSelectedDistrict] = useState(user?.district || states[0]?.districts[0]?.district || 'Nashik');
  const [village, setVillage] = useState(user?.village || '');
  const [farmName, setFarmName] = useState('Main Field');
  const [latitude, setLatitude] = useState<number>(user?.latitude ?? 19.9975);
  const [longitude, setLongitude] = useState<number>(user?.longitude ?? 73.7898);
  const [sizeAcres, setSizeAcres] = useState('');
  const [soilType, setSoilType] = useState('Loam');
  const [irrigationType, setIrrigationType] = useState('Drip');

  const [cropName, setCropName] = useState('Tomato');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 35);
    return d.toISOString().slice(0, 10);
  });
  const [growthStage, setGrowthStage] = useState<CropGrowthStage>('flowering');

  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const districtOptions = useMemo(() => {
    return states.find((s) => s.state === selectedState)?.districts || [];
  }, [states, selectedState]);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const firstDistrict = states.find((s) => s.state === nextState)?.districts[0];
    if (firstDistrict) {
      setSelectedDistrict(firstDistrict.district);
      setLatitude(firstDistrict.latitude);
      setLongitude(firstDistrict.longitude);
    }
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    const found = districtOptions.find((d) => d.district === nextDistrict);
    if (found) {
      setLatitude(found.latitude);
      setLongitude(found.longitude);
    }
  };

  const handleBrowserLocation = () => {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation is unavailable. Use manual state and district selection.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(4)));
        setLongitude(Number(pos.coords.longitude.toFixed(4)));
        setGeoMessage('Coordinates updated from browser location.');
      },
      () => {
        setGeoMessage('Location permission denied. Your selected district coordinates will be used.');
      },
      { timeout: 8000 }
    );
  };

  const handleFinish = async () => {
    setError(null);
    setSaving(true);
    try {
      setLanguage(prefLang);
      const profileRes = await apiRequest<{ profile: SafeUser }>('/farmer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: farmerName.trim() || user?.name,
          language: prefLang,
          state: selectedState,
          district: selectedDistrict,
          village: village.trim(),
          latitude,
          longitude,
          onboardingCompleted: true,
        }),
      });
      updateUserLocal(profileRes.profile);

      const farmRes = await apiRequest<{ farm: Farm }>('/farms', {
        method: 'POST',
        body: JSON.stringify({
          name: farmName.trim() || 'Main Field',
          state: selectedState,
          district: selectedDistrict,
          village: village.trim(),
          latitude,
          longitude,
          sizeAcres: sizeAcres ? Number(sizeAcres) : null,
          soilType,
          irrigationType,
        }),
      });

      await apiRequest<{ crop: Crop }>('/crops', {
        method: 'POST',
        body: JSON.stringify({
          farmId: farmRes.farm.id,
          name: cropName,
          variety: variety.trim(),
          sowingDate,
          growthStage,
          areaAcres: sizeAcres ? Number(sizeAcres) : null,
          notes: '',
        }),
      });

      await refreshWorkspace();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6EF] px-6 py-10 flex flex-col items-center">
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <span className="font-display text-xl font-semibold text-[#143D32]">Khetrakshak AI</span>
          <span className="font-mono text-xs text-[#5A6A60] tabular-nums">Step {step} of 3</span>
        </div>

        <div className="bg-white border border-[#E2E3D9] rounded-2xl p-6 sm:p-10">
          {/* Progress hairline */}
          <div className="grid grid-cols-3 gap-2 mb-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1 rounded-full ${n <= step ? 'bg-[#143D32]' : 'bg-[#E2E3D9]'}`}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#101C18]">Welcome, farmer</h1>
                <p className="text-sm text-[#5A6A60] mt-2">
                  Tell us your name and preferred language so guidance fits you naturally. No camera or microphone access is requested here.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46564C] mb-1.5">Farmer Name</label>
                <input
                  type="text"
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46564C] mb-2">Preferred Language</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['en', 'hi', 'mr'] as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPrefLang(code)}
                      className={`py-3 px-4 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                        prefLang === code
                          ? 'bg-[#143D32] text-white border-[#143D32]'
                          : 'bg-white text-[#101C18] border-[#D4D6CA] hover:border-[#143D32]'
                      }`}
                    >
                      {LANGUAGE_LABELS[code]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#101C18]">Farm & Location</h1>
                <p className="text-sm text-[#5A6A60] mt-2">
                  Coordinates power real Open-Meteo forecasts and location-specific frost warnings.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Farm / Plot Name</label>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Village / Area (Optional)</label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="e.g. Pimpalgaon"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">State</label>
                  <select
                    value={selectedState}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    {states.map((s) => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">District</label>
                  <select
                    value={selectedDistrict}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    {districtOptions.map((d) => (
                      <option key={d.district} value={d.district}>{d.district}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Soil Type</label>
                  <select
                    value={soilType}
                    onChange={(e) => setSoilType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    <option value="Loam">Loam</option>
                    <option value="Black Cotton">Black Cotton (Regur)</option>
                    <option value="Alluvial">Alluvial</option>
                    <option value="Clay">Clay</option>
                    <option value="Sandy Loam">Sandy Loam</option>
                    <option value="Red Soil">Red Soil</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Irrigation</label>
                  <select
                    value={irrigationType}
                    onChange={(e) => setIrrigationType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    <option value="Drip">Drip</option>
                    <option value="Furrow">Furrow / Surface</option>
                    <option value="Sprinkler">Sprinkler</option>
                    <option value="Rainfed">Rainfed</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#F7F6EF] border border-[#E2E3D9] rounded-lg">
                <div className="flex items-center gap-2 text-xs text-[#46564C] font-mono tabular-nums">
                  <MapPin className="w-4 h-4 text-[#143D32]" />
                  <span>{latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E</span>
                </div>
                <button
                  type="button"
                  onClick={handleBrowserLocation}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Use browser location
                </button>
              </div>
              {geoMessage && (
                <p className="text-xs text-[#5A6A60] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#143D32]" />
                  {geoMessage}
                </p>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#101C18]">Primary Crop</h1>
                <p className="text-sm text-[#5A6A60] mt-2">
                  Frost risk thresholds depend heavily on both crop species and growth stage.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Crop Name</label>
                  <select
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    {(commonCrops.length ? commonCrops : ['Tomato', 'Potato', 'Wheat', 'Mustard', 'Onion', 'Grape', 'Chickpea']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Variety (Optional)</label>
                  <input
                    type="text"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    placeholder="e.g. Arka Rakshak / HD-2967"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Sowing Date</label>
                  <input
                    type="date"
                    value={sowingDate}
                    onChange={(e) => setSowingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Growth Stage</label>
                  <select
                    value={growthStage}
                    onChange={(e) => setGrowthStage(e.target.value as CropGrowthStage)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    {Object.entries(GROWTH_STAGE_LABELS).map(([val, lbl]) => (
                      <option key={val} value={val}>{lbl}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#46564C] mb-1.5">Farm Size in Acres (Optional)</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={sizeAcres}
                    onChange={(e) => setSizeAcres(e.target.value)}
                    placeholder="e.g. 2.5"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-start gap-2.5 p-3 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#E2E3D9] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => (step === 1 ? navigate('/dashboard') : setStep((s) => (s - 1) as 1 | 2))}
              className="px-4 py-2.5 text-sm font-medium text-[#46564C] hover:text-[#101C18] cursor-pointer"
            >
              {step === 1 ? 'Skip for now' : 'Back'}
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 2 | 3)}
                className="px-6 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] transition-colors cursor-pointer"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="px-6 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : 'Complete Setup'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
