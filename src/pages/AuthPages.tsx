import React, { useEffect, useState } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiError, apiRequest } from '../lib/api';
import { MEDIA_ASSETS } from '../lib/assets';
import { LanguageCode, SafeUser } from '../types/app';
import { LanguageSwitcher, PasswordInput, SafeImage } from '../components/ui';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { navigate, loginSuccess, language, setLanguage, t } = useApp();
  const [view, setView] = useState<'login' | 'signup' | 'recover'>(mode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Keep form view synchronized when navigating between /login and /signup
  useEffect(() => {
    setView(mode);
    setError(null);
    setNotice(null);
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (view === 'signup') {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, language }),
        });
        await loginSuccess(res.token, res.user, '/onboarding');
      } else if (view === 'login') {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await loginSuccess(res.token, res.user);
      } else {
        const res = await apiRequest<{ message: string }>('/auth/recover', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setNotice(res.message);
      }
    } catch (err) {
      if (view === 'login' && err instanceof ApiError && err.status === 401) {
        setError(err.message || 'Invalid email or password. Please check your credentials and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6EF] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-6 relative bg-[#101C18]">
        <SafeImage
          src={MEDIA_ASSETS.heroFarmland}
          alt="Indian agricultural farmland at sunrise"
          fallbackLabel="Khetrakshak AI"
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101C18] via-[#101C18]/35 to-[#101C18]/30" />
        <div className="absolute inset-0 p-12 flex flex-col justify-between text-white">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-2xl font-semibold text-left cursor-pointer w-fit"
          >
            Khetrakshak AI
          </button>
          <div className="max-w-md">
            <h2 className="font-display text-3xl font-semibold leading-tight mb-3">
              Field-ready intelligence in English, Hindi, and Marathi.
            </h2>
            <p className="text-sm text-[#D6E3DA] leading-relaxed">
              Your plots, crop schedules, live weather assessments, and frost protection plans are stored securely inside your workspace account.
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 py-8">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#5A6A60] hover:text-[#143D32] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <LanguageSwitcher value={language} onChange={(l: LanguageCode) => setLanguage(l)} />
        </div>

        <div className="w-full max-w-md mx-auto py-10">
          <h1 className="font-display text-3xl font-semibold text-[#101C18] mb-2">
            {view === 'signup' ? t.signUp : view === 'recover' ? 'Password Recovery' : t.signIn}
          </h1>
          <p className="text-sm text-[#5A6A60] mb-8">
            {view === 'signup'
              ? 'Create your farmer workspace to track farms, weather, and crop protection plans.'
              : view === 'recover'
                ? 'Check recovery availability for your account email.'
                : 'Sign in with your email and password to open your dashboard.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {view === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-[#46564C] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rajesh Patil"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D6CA] rounded-lg focus:border-[#143D32]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#46564C] mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D6CA] rounded-lg focus:border-[#143D32]"
              />
            </div>

            {view !== 'recover' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-[#46564C]">
                    Password
                  </label>
                  {view === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setView('recover');
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-xs font-medium text-[#245B45] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <PasswordInput
                  id="auth-password"
                  autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={view === 'signup' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={view === 'signup' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D6CA] rounded-lg focus:border-[#143D32]"
                />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 p-3 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="flex items-start gap-2.5 p-3 text-sm text-[#15803D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 px-4 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busy
                ? 'Please wait...'
                : view === 'signup'
                  ? t.signUp
                  : view === 'recover'
                    ? 'Continue'
                    : t.signIn}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#E2E3D9] text-sm text-[#5A6A60] flex items-center justify-center gap-2">
            {view === 'login' ? (
              <>
                <span>New to Khetrakshak AI?</span>
                <button
                  type="button"
                  onClick={() => {
                    setView('signup');
                    setError(null);
                    navigate('/signup');
                  }}
                  className="font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  Create account
                </button>
              </>
            ) : (
              <>
                <span>Already have an account?</span>
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setError(null);
                    navigate('/login');
                  }}
                  className="font-semibold text-[#143D32] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <p className="mt-6 text-xs text-[#5A6A60] text-center leading-relaxed">
            Running in local workspace mode with salted password hashing and persistent session tokens (Firebase setup was skipped).
          </p>
        </div>

        <div className="text-xs text-[#78877D] text-center">Khetrakshak AI · Detect. Predict. Protect. Empower.</div>
      </div>
    </div>
  );
}
