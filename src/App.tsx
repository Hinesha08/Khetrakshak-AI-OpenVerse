import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { ToastBanner } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { FarmsPage } from './pages/FarmsPage';
import { CropsPage } from './pages/CropsPage';
import { WeatherPage } from './pages/WeatherPage';
import { FrostProtectionPage } from './pages/FrostProtectionPage';
import { CropScannerPage } from './pages/CropScannerPage';
import { DiseaseResultsPage } from './pages/DiseaseResultsPage';
import { ActionPlannerPage } from './pages/ActionPlannerPage';
import { AssistantPage } from './pages/AssistantPage';
import { PathshalaPage } from './pages/PathshalaPage';
import { NotificationsPage, ProfilePage, SettingsPage } from './pages/UtilityPages';

function RouteRenderer() {
  const { route, isAuthenticated, authLoading } = useApp();

  if (route === '/') return <LandingPage />;
  if (route === '/login') return <AuthPage mode="login" />;
  if (route === '/signup') return <AuthPage mode="signup" />;
  if (route === '/kisan-pathshala') {
    return isAuthenticated ? (
      <AppShell>
        <PathshalaPage />
      </AppShell>
    ) : (
      <PathshalaPage />
    );
  }

  // Wait for persisted session verification before redirecting to login
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F6EF] flex items-center justify-center px-6">
        <p className="text-sm font-medium text-[#143D32]">Restoring your workspace session...</p>
      </div>
    );
  }

  // Protected application routes
  if (!isAuthenticated) {
    return <AuthPage mode="login" />;
  }

  if (route === '/onboarding') return <OnboardingPage />;

  let page: React.ReactNode = <DashboardPage />;
  switch (route) {
    case '/dashboard':
      page = <DashboardPage />;
      break;
    case '/farms':
      page = <FarmsPage />;
      break;
    case '/crops':
      page = <CropsPage />;
      break;
    case '/weather':
      page = <WeatherPage />;
      break;
    case '/frost-protection':
      page = <FrostProtectionPage />;
      break;
    case '/crop-scanner':
      page = <CropScannerPage />;
      break;
    case '/disease-results':
      page = <DiseaseResultsPage />;
      break;
    case '/action-planner':
      page = <ActionPlannerPage />;
      break;
    case '/assistant':
      page = <AssistantPage />;
      break;
    case '/notifications':
      page = <NotificationsPage />;
      break;
    case '/profile':
      page = <ProfilePage />;
      break;
    case '/settings':
      page = <SettingsPage />;
      break;
    default:
      page = <DashboardPage />;
  }

  return <AppShell>{page}</AppShell>;
}

function GlobalToast() {
  const { toast, clearToast } = useApp();
  return <ToastBanner toast={toast} onClose={clearToast} />;
}

export default function App() {
  return (
    <AppProvider>
      <RouteRenderer />
      <GlobalToast />
    </AppProvider>
  );
}
