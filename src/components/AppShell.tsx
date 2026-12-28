import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Camera,
  CheckSquare,
  CloudSun,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Settings,
  Snowflake,
  Sprout,
  User,
  X,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from './ui';

interface NavItem {
  path: string;
  labelKey:
    | 'dashboard'
    | 'farms'
    | 'crops'
    | 'cropScanner'
    | 'diseaseResults'
    | 'weather'
    | 'frostProtection'
    | 'actionPlanner'
    | 'assistant'
    | 'kisanPathshala'
    | 'notifications'
    | 'profile'
    | 'settings';
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { path: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { path: '/crop-scanner', labelKey: 'cropScanner', icon: Camera },
  { path: '/disease-results', labelKey: 'diseaseResults', icon: FileText },
  { path: '/weather', labelKey: 'weather', icon: CloudSun },
  { path: '/frost-protection', labelKey: 'frostProtection', icon: Snowflake },
  { path: '/action-planner', labelKey: 'actionPlanner', icon: CheckSquare },
  { path: '/assistant', labelKey: 'assistant', icon: MessageSquare },
];

const SECONDARY_NAV: NavItem[] = [
  { path: '/farms', labelKey: 'farms', icon: MapPin },
  { path: '/crops', labelKey: 'crops', icon: Sprout },
  { path: '/kisan-pathshala', labelKey: 'kisanPathshala', icon: BookOpen },
  { path: '/notifications', labelKey: 'notifications', icon: Bell },
  { path: '/profile', labelKey: 'profile', icon: User },
  { path: '/settings', labelKey: 'settings', icon: Settings },
];

const MOBILE_BOTTOM_NAV: Array<{ path: string; short: string; icon: React.ComponentType<{ className?: string }> }> = [
  { path: '/dashboard', short: 'Home', icon: LayoutDashboard },
  { path: '/crop-scanner', short: 'Scan', icon: Camera },
  { path: '/frost-protection', short: 'Frost', icon: Snowflake },
  { path: '/kisan-pathshala', short: 'Learn', icon: BookOpen },
  { path: '/assistant', short: 'Assist', icon: MessageSquare },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, navigate, t, user, logout, language, setLanguage, unreadAlertsCount } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const go = (path: string) => {
    setDrawerOpen(false);
    navigate(path);
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = route === item.path;
    return (
      <button
        key={item.path}
        type="button"
        onClick={() => go(item.path)}
        className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
          active
            ? 'bg-[#1F4F40] text-white'
            : 'text-[#C8D4CC] hover:bg-[#193F34] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#B8E36B]' : 'text-[#93A89C]'}`} />
          <span className="truncate">{t[item.labelKey]}</span>
        </span>
        {item.path === '/notifications' && unreadAlertsCount > 0 && (
          <span className="font-mono text-xs tabular-nums text-[#B8E36B] ml-2">
            {unreadAlertsCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F6EF] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#101C18] text-white border-r border-[#1F332B] lg:sticky lg:top-0 lg:h-screen">
        <div className="px-5 py-6 border-b border-[#1E332B]">
          <button
            type="button"
            onClick={() => go('/dashboard')}
            className="font-display text-xl font-semibold tracking-tight text-white hover:text-[#B8E36B] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.brand}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Workspace navigation">
          <div className="space-y-1">{PRIMARY_NAV.map(renderNavLink)}</div>
          <div className="pt-4 border-t border-[#1E332B] space-y-1">
            {SECONDARY_NAV.map(renderNavLink)}
          </div>
        </nav>

        <div className="p-4 border-t border-[#1E332B] space-y-3">
          <LanguageSwitcher value={language} onChange={setLanguage} dark />
          {user && (
            <div className="flex items-center justify-between gap-2 pt-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-[#93A89C] truncate">{user.district || user.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label={t.signOut}
                title={t.signOut}
                className="p-2 rounded-lg text-[#93A89C] hover:text-white hover:bg-[#193F34] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Bar (compact 52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#101C18] text-white flex items-center justify-between px-4 border-b border-[#1E332B]">
        <button
          type="button"
          onClick={() => go('/dashboard')}
          className="font-display text-lg font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => go('/notifications')}
            aria-label={t.notifications}
            className="p-2 rounded-lg text-[#C8D4CC] hover:text-white cursor-pointer relative"
          >
            <Bell className="w-5 h-5" />
            {unreadAlertsCount > 0 && (
              <span className="font-mono text-[10px] font-semibold text-[#101C18] bg-[#B8E36B] rounded px-1 absolute top-1 right-0.5 tabular-nums">
                {unreadAlertsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-lg text-[#C8D4CC] hover:text-white cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#101C18] text-white h-full flex flex-col">
            <div className="h-[52px] px-4 flex items-center justify-between border-b border-[#1E332B]">
              <span className="font-display text-lg font-semibold">{t.brand}</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg text-[#C8D4CC] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              <div className="space-y-1">{PRIMARY_NAV.map(renderNavLink)}</div>
              <div className="pt-4 border-t border-[#1E332B] space-y-1">
                {SECONDARY_NAV.map(renderNavLink)}
              </div>
            </nav>
            <div className="p-4 border-t border-[#1E332B] space-y-3">
              <LanguageSwitcher value={language} onChange={setLanguage} dark />
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#1A2D26] text-white rounded-lg hover:bg-[#244035] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t.signOut}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main
        key={route}
        className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 lg:py-8 max-w-[1280px] w-full mx-auto pb-24 lg:pb-12 page-enter"
      >
        {children}
      </main>

      {/* Compact Mobile Bottom Navigation (56px, total sticky 108px <= 15% of standard 800px+ viewport) */}
      <nav
        aria-label="Quick mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#101C18] border-t border-[#1E332B] grid grid-cols-5"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => go(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                active ? 'text-[#B8E36B]' : 'text-[#A8B8AE] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
