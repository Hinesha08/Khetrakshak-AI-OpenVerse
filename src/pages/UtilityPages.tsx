import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bell, CheckCircle2, CloudRain, Info, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { AlertItem, LanguageCode, SafeUser } from '../types/app';
import { EmptyState, LanguageSwitcher, PageHeader } from '../components/ui';

function AlertIcon({ type, severity }: { type: AlertItem['type']; severity: AlertItem['severity'] }) {
  if (severity === 'critical') {
    return <ShieldAlert className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />;
  }
  if (severity === 'warning') {
    return <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />;
  }
  if (type === 'weather') {
    return <CloudRain className="w-4 h-4 text-[#143D32] shrink-0 mt-0.5" />;
  }
  return <Info className="w-4 h-4 text-[#143D32] shrink-0 mt-0.5" />;
}

const SEVERITY_LABEL: Record<AlertItem['severity'], { label: string; className: string }> = {
  info: { label: 'Informational', className: 'text-[#56665C]' },
  warning: { label: 'Attention', className: 'text-[#B45309]' },
  critical: { label: 'Critical', className: 'text-[#B91C1C]' },
};

export function NotificationsPage() {
  const { alerts, refreshWorkspace, integrations, showToast } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadAlerts = useMemo(() => alerts.filter((a) => !a.isRead), [alerts]);
  const visibleAlerts = useMemo(
    () => (filter === 'unread' ? unreadAlerts : alerts),
    [alerts, unreadAlerts, filter]
  );

  const markRead = async (id: string) => {
    setBusyId(id);
    try {
      await apiRequest(`/alerts/${id}/read`, { method: 'PUT' });
      await refreshWorkspace();
      showToast('Alert marked as read', 'info');
    } catch {
      showToast('Could not update alert status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    if (unreadAlerts.length === 0) return;
    setMarkingAll(true);
    try {
      await Promise.all(unreadAlerts.map((a) => apiRequest(`/alerts/${a.id}/read`, { method: 'PUT' })));
      await refreshWorkspace();
      showToast('All alerts marked as read', 'success');
    } catch {
      showToast('Some alerts could not be updated', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Backend Alert History · In-App Delivery"
        title="Alerts & Notifications"
        description="Frost advisories, weather notices, and saved assessment updates generated from your real workspace records."
        action={
          unreadAlerts.length > 0 ? (
            <button
              type="button"
              disabled={markingAll}
              onClick={markAllRead}
              className="px-4 py-2 text-xs font-semibold border border-[#D4D6CA] bg-white text-[#143D32] rounded-lg hover:border-[#143D32] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {markingAll ? 'Updating...' : `Mark all read (${unreadAlerts.length})`}
            </button>
          ) : undefined
        }
      />

      {integrations && !integrations.sms.configured && (
        <div className="p-4 bg-[#F0EFE6] border border-[#D4D6CA] rounded-xl flex items-start gap-3 text-xs text-[#46564C] leading-relaxed">
          <Info className="w-4 h-4 text-[#143D32] shrink-0 mt-0.5" />
          <span>
            Alerts are delivered in-app only and reflect saved backend checks (no simulated urgent alerts). SMS delivery requires configuring a verified SMS gateway and background scheduler.
          </span>
        </div>
      )}

      {/* Filter Tabs */}
      {alerts.length > 0 && (
        <div className="flex items-center gap-2 border-b border-[#E2E3D9] pb-3">
          {(['all', 'unread'] as const).map((tab) => {
            const active = filter === tab;
            const count = tab === 'all' ? alerts.length : unreadAlerts.length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#143D32] text-white'
                    : 'bg-white border border-[#E2E3D9] text-[#56665C] hover:text-[#143D32]'
                }`}
              >
                {tab === 'all' ? 'All alerts' : 'Unread'}{' '}
                <span className="font-mono tabular-nums ml-1 opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {visibleAlerts.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title={filter === 'unread' ? 'No unread alerts' : 'You are all caught up'}
          description={
            filter === 'unread'
              ? 'Switch to All alerts to review your earlier frost and weather advisories.'
              : 'Alerts appear here when frost risk checks detect elevated cold-weather risk for your registered crops.'
          }
          actionLabel={filter === 'unread' ? 'View all alerts' : undefined}
          onAction={filter === 'unread' ? () => setFilter('all') : undefined}
        />
      ) : (
        <div className="bg-white border border-[#E2E3D9] rounded-xl divide-y divide-[#ECECE2]">
          {visibleAlerts.map((a) => {
            const sev = SEVERITY_LABEL[a.severity] || SEVERITY_LABEL.info;
            return (
              <div
                key={a.id}
                className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                  a.isRead ? 'bg-[#FAF9F3]' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AlertIcon type={a.type} severity={a.severity} />
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#56665C] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className={`font-sans font-semibold ${sev.className}`}>{sev.label}</span>
                      <span>·</span>
                      <span>{a.type.toUpperCase()}</span>
                      <span>·</span>
                      <span>{a.createdAt.slice(0, 16).replace('T', ' ')}</span>
                      {!a.isRead && (
                        <>
                          <span>·</span>
                          <span className="font-sans font-semibold text-[#143D32]">Unread</span>
                        </>
                      )}
                    </p>
                    <h3 className={`font-display text-lg font-semibold mt-1 ${a.isRead ? 'text-[#46564C]' : 'text-[#101C18]'}`}>
                      {a.title}
                    </h3>
                    <p className="text-sm text-[#4D5D53] mt-1 leading-relaxed">{a.message}</p>
                  </div>
                </div>
                {!a.isRead && (
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => markRead(a.id)}
                    className="text-xs font-semibold text-[#143D32] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {busyId === a.id ? 'Saving...' : 'Mark read'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, updateUserLocal, language, setLanguage, showToast } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [village, setVillage] = useState(user?.village || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(user?.name || '');
    setStateName(user?.state || '');
    setDistrict(user?.district || '');
    setVillage(user?.village || '');
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ profile: SafeUser }>('/farmer/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, state: stateName, district, village, language }),
      });
      updateUserLocal(res.profile);
      setSaved(true);
      showToast('Profile saved', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile changes.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Farmer Profile" description="Manage your personal details and preferred language." />
      <form onSubmit={handleSave} className="bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-medium text-[#46564C] mb-1.5">Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg focus:outline-none focus:border-[#143D32]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#46564C] mb-1.5">Email</label>
          <input
            disabled
            value={user?.email || ''}
            className="w-full px-3.5 py-2.5 text-sm bg-[#ECECE2] border border-[#D4D6CA] rounded-lg text-[#56665C]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#46564C] mb-1.5">State</label>
            <input
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg focus:outline-none focus:border-[#143D32]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46564C] mb-1.5">District</label>
            <input
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg focus:outline-none focus:border-[#143D32]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#46564C] mb-1.5">Village</label>
          <input
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg focus:outline-none focus:border-[#143D32]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#46564C] mb-2">Preferred Language</label>
          <LanguageSwitcher value={language} onChange={(l: LanguageCode) => setLanguage(l)} />
        </div>
        {error && (
          <p className="text-xs text-[#B91C1C]" role="alert">
            {error}
          </p>
        )}
        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" /> Profile updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { integrations, language, setLanguage, logout } = useApp();

  const rows = [
    {
      name: 'Open-Meteo Weather API',
      state: integrations?.weather.configured ? 'Connected' : 'Unavailable',
      detail: 'Live hourly temperature, humidity, dew point, precipitation, wind, and soil temperature.',
    },
    {
      name: 'Gemini AI Farmer Assistant',
      state: integrations?.gemini.configured ? 'Configured' : 'Awaiting server key',
      detail: 'Server-side agricultural assistant supporting English, Hindi, and Marathi.',
    },
    {
      name: 'External ML Disease Service',
      state: integrations?.mlInference.configured ? 'Connected' : 'Not configured (ML_INFERENCE_URL)',
      detail: 'Connect your deployed Python/TensorFlow MobileNetV2 endpoint exposing POST /predict for Tomato, Potato, and Apple.',
    },
    {
      name: 'SMS Alert Delivery',
      state: integrations?.sms.configured ? 'Configured' : 'Not configured',
      detail: 'Optional SMS gateway integration; alerts currently remain in-app.',
    },
    {
      name: 'Data Persistence',
      state: 'Local workspace storage',
      detail: 'Firebase setup was skipped, so records persist locally on the backend server with salted password hashing.',
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" description="Language preferences and current integration availability." />

      <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#101C18]">Display &amp; Voice Language</h2>
          <p className="text-xs text-[#56665C] mt-0.5">Used across navigation, Kisan Pathshala, speech input, and AI responses.</p>
        </div>
        <LanguageSwitcher value={language} onChange={setLanguage} />
      </div>

      <div className="bg-white border border-[#E2E3D9] rounded-xl divide-y divide-[#ECECE2]">
        <div className="px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#101C18]">Service Readiness</h2>
        </div>
        {rows.map((r) => (
          <div key={r.name} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#101C18]">{r.name}</p>
              <p className="text-xs text-[#56665C] mt-0.5 leading-relaxed">{r.detail}</p>
            </div>
            <span className="text-xs font-medium text-[#143D32] whitespace-nowrap shrink-0">{r.state}</span>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#101C18]">Account Session</h2>
          <p className="text-xs text-[#56665C] mt-0.5">Valid login sessions persist in your browser until you sign out or expire.</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="px-5 py-2 text-sm font-semibold border border-[#D4D6CA] text-[#101C18] rounded-lg hover:border-[#B91C1C] hover:text-[#B91C1C] whitespace-nowrap cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
