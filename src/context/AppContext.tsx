import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, getAuthToken, isAuthUnauthorizedError, setAuthToken } from '../lib/api';
import { I18N, Translations } from '../lib/i18n';
import {
  ActionItem,
  AlertItem,
  Crop,
  DiseaseReport,
  Farm,
  FrostReport,
  IntegrationStatus,
  LanguageCode,
  SafeUser,
  StateOption,
} from '../types/app';

const LANG_KEY = 'khetrakshak_lang';

export interface ToastState {
  type: 'success' | 'info' | 'error';
  message: string;
}

interface AppContextValue {
  route: string;
  navigate: (to: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: Translations;
  user: SafeUser | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  farms: Farm[];
  crops: Crop[];
  selectedFarmId: string | null;
  setSelectedFarmId: (id: string | null) => void;
  frostReports: FrostReport[];
  diseaseReports: DiseaseReport[];
  alerts: AlertItem[];
  actions: ActionItem[];
  states: StateOption[];
  commonCrops: string[];
  integrations: IntegrationStatus | null;
  unreadAlertsCount: number;
  toast: ToastState | null;
  showToast: (message: string, type?: ToastState['type']) => void;
  clearToast: () => void;
  loginSuccess: (token: string, user: SafeUser, redirect?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  updateUserLocal: (user: SafeUser) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readInitialLang(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'hi' || saved === 'mr' || saved === 'en') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [language, setLangState] = useState<LanguageCode>(readInitialLang);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  const [farms, setFarms] = useState<Farm[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const [frostReports, setFrostReports] = useState<FrostReport[]>([]);
  const [diseaseReports, setDiseaseReports] = useState<DiseaseReport[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [commonCrops, setCommonCrops] = useState<string[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'success') => {
    setToast({ type, message });
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setLangState(lang);
      try {
        localStorage.setItem(LANG_KEY, lang);
      } catch {
        // ignore
      }
      if (user) {
        apiRequest<{ profile: SafeUser }>('/farmer/profile', {
          method: 'PUT',
          body: JSON.stringify({ language: lang }),
        })
          .then((res) => setUser(res.profile))
          .catch(() => {
            // non-blocking preference sync
          });
      }
    },
    [user]
  );

  // Load public reference locations & integration status once
  useEffect(() => {
    apiRequest<{ states: StateOption[]; commonCrops: string[] }>('/locations')
      .then((res) => {
        setStates(res.states);
        setCommonCrops(res.commonCrops);
      })
      .catch(() => {});

    apiRequest<{ integrations: IntegrationStatus }>('/integrations/status')
      .then((res) => setIntegrations(res.integrations))
      .catch(() => {});
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const [farmsRes, cropsRes, frostRes, diseaseRes, alertsRes, actionsRes] = await Promise.all([
      apiRequest<{ farms: Farm[] }>('/farms'),
      apiRequest<{ crops: Crop[] }>('/crops'),
      apiRequest<{ reports: FrostReport[] }>('/frost/history'),
      apiRequest<{ reports: DiseaseReport[] }>('/disease/history'),
      apiRequest<{ alerts: AlertItem[] }>('/alerts'),
      apiRequest<{ actions: ActionItem[] }>('/actions'),
    ]);
    setFarms(farmsRes.farms);
    setCrops(cropsRes.crops);
    setFrostReports(frostRes.reports);
    setDiseaseReports(diseaseRes.reports);
    setAlerts(alertsRes.alerts);
    setActions(actionsRes.actions);
    setSelectedFarmId((prev) => {
      if (prev && farmsRes.farms.some((f) => f.id === prev)) return prev;
      return farmsRes.farms[0]?.id ?? null;
    });
  }, []);

  // Restore a valid persisted session on page load/refresh
  useEffect(() => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    apiRequest<{ user: SafeUser }>('/auth/me')
      .then(async (res) => {
        if (!active) return;
        setUser(res.user);
        if (res.user.language) {
          setLangState(res.user.language);
        }
        try {
          await refreshWorkspace();
        } catch {
          // Non-fatal: keep authenticated user session even if a workspace fetch hiccups
        }
      })
      .catch((err) => {
        if (!active) return;
        // Only clear persisted session on genuine HTTP 401 (expired/invalid/deleted).
        // Keep token intact on transient 502/503/504 cold starts or network hiccups.
        if (isAuthUnauthorizedError(err)) {
          setAuthToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshWorkspace]);

  const loginSuccess = useCallback(
    async (token: string, nextUser: SafeUser, redirect?: string) => {
      setAuthToken(token);
      setUser(nextUser);
      if (nextUser.language) {
        setLangState(nextUser.language);
      }
      await refreshWorkspace();
      if (redirect) {
        navigate(redirect);
      } else {
        navigate(nextUser.onboardingCompleted ? '/dashboard' : '/onboarding');
      }
    },
    [navigate, refreshWorkspace]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setAuthToken(null);
    setUser(null);
    setFarms([]);
    setCrops([]);
    setFrostReports([]);
    setDiseaseReports([]);
    setAlerts([]);
    setActions([]);
    setSelectedFarmId(null);
    navigate('/');
  }, [navigate]);

  const updateUserLocal = useCallback((nextUser: SafeUser) => {
    setUser(nextUser);
  }, []);

  const unreadAlertsCount = useMemo(() => alerts.filter((a) => !a.isRead).length, [alerts]);

  const value: AppContextValue = useMemo(
    () => ({
      route,
      navigate,
      language,
      setLanguage,
      t: I18N[language],
      user,
      isAuthenticated: Boolean(user),
      authLoading,
      farms,
      crops,
      selectedFarmId,
      setSelectedFarmId,
      frostReports,
      diseaseReports,
      alerts,
      actions,
      states,
      commonCrops,
      integrations,
      unreadAlertsCount,
      toast,
      showToast,
      clearToast,
      loginSuccess,
      logout,
      refreshWorkspace,
      updateUserLocal,
    }),
    [
      route,
      navigate,
      language,
      setLanguage,
      user,
      authLoading,
      farms,
      crops,
      selectedFarmId,
      frostReports,
      diseaseReports,
      alerts,
      actions,
      states,
      commonCrops,
      integrations,
      unreadAlertsCount,
      toast,
      showToast,
      clearToast,
      loginSuccess,
      logout,
      refreshWorkspace,
      updateUserLocal,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
