import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckSquare,
  CloudSun,
  MessageSquare,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MEDIA_ASSETS } from '../lib/assets';
import { LanguageSwitcher, SafeImage } from '../components/ui';

export function LandingPage() {
  const { navigate, t, isAuthenticated, language, setLanguage } = useApp();

  const handlePrimaryCta = () => {
    navigate(isAuthenticated ? '/dashboard' : '/signup');
  };

  return (
    <div className="min-h-screen bg-[#F7F6EF] text-[#101C18]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F7F6EF]/95 backdrop-blur-sm border-b border-[#E2E3D9]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#143D32] whitespace-nowrap shrink-0"
          >
            Khetrakshak AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#46564C]">
            <a href="#modules" className="hover:text-[#143D32] transition-colors whitespace-nowrap shrink-0">
              {t.navFeatures}
            </a>
            <a href="#workflow" className="hover:text-[#143D32] transition-colors whitespace-nowrap shrink-0">
              {t.navWorkflow}
            </a>
            <a href="#pathshala" className="hover:text-[#143D32] transition-colors whitespace-nowrap shrink-0">
              {t.navPathshala}
            </a>
            <a href="#technology" className="hover:text-[#143D32] transition-colors whitespace-nowrap shrink-0">
              {t.navTechnology}
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? t.dashboard : t.getStarted}
            </button>
          </div>
        </div>
      </header>

      {/* 01. Hero & Introduction */}
      <section className="max-w-[1280px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-[#245B45] mb-5">
                Indian Agricultural Intelligence · English · हिन्दी · मराठी
              </p>
              <h1 className="font-display text-[clamp(2.35rem,4.3vw,3.75rem)] leading-[1.07] font-semibold tracking-tight text-[#101C18] max-w-xl">
                {t.heroTitle}
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#4D5D53] leading-relaxed max-w-lg">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAuthenticated ? t.dashboard : t.getStarted}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#modules"
                  className="text-sm font-semibold text-[#143D32] underline underline-offset-4 decoration-[#9AB2A3] hover:decoration-[#143D32] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.exploreFeatures}
                </a>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-[#E2E3D9] flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#56665C]">
                Detect. Predict. Protect. Empower.
              </p>
              <LanguageSwitcher value={language} onChange={setLanguage} />
            </div>
          </div>

          <div className="lg:col-span-6 hero-perspective">
            <div className="group relative h-[340px] sm:h-[440px] lg:h-full lg:min-h-[480px] rounded-2xl overflow-hidden border border-[#D4D6CA] bg-[#E8EAE0] hero-depth-frame">
              <SafeImage
                src={MEDIA_ASSETS.heroFarmland}
                alt="Indian agricultural farmland at sunrise with gentle morning mist over neatly planted crop rows"
                fallbackLabel="Indian farmland at dawn"
                className="w-full h-full object-cover media-zoom"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101C18]/85 via-[#101C18]/25 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
                <p className="text-xs text-[#B8E36B] font-medium mb-2">Platform Intelligence Preview</p>
                <p className="font-display text-xl sm:text-2xl font-medium leading-snug max-w-md mb-4">
                  Live weather observations, crop-stage frost checks, and practical guidance built for daily farm decisions.
                </p>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/20 text-xs">
                  <div>
                    <p className="text-[#D6E3DA]">Weather</p>
                    <p className="font-semibold text-white mt-0.5">Open-Meteo Live</p>
                  </div>
                  <div>
                    <p className="text-[#D6E3DA]">Frost Engine</p>
                    <p className="font-semibold text-white mt-0.5">Crop-Stage Rules</p>
                  </div>
                  <div>
                    <p className="text-[#D6E3DA]">Pathshala</p>
                    <p className="font-semibold text-white mt-0.5">7 Learning Tracks</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02. Problem & Value Statement */}
      <section className="bg-[#101C18] text-white py-16 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#B8E36B] mb-3">Why Khetrakshak AI</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight tracking-tight">
                Raw forecasts alone do not tell a farmer whether tonight&apos;s crop is safe.
              </h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2">
              <div className="border-t border-[#294037] pt-5">
                <h3 className="text-base font-semibold text-white mb-2">The Daily Gap</h3>
                <p className="text-sm text-[#C3CEC6] leading-relaxed">
                  Generic advisories miss growth-stage cold sensitivity, foliar diseases are photographed poorly without guidance, and technical terminology creates barriers across regional languages.
                </p>
              </div>
              <div className="border-t border-[#294037] pt-5">
                <h3 className="text-base font-semibold text-[#B8E36B] mb-2">A Clearer System</h3>
                <p className="text-sm text-[#C3CEC6] leading-relaxed">
                  Every decision layer is grounded in real observations, transparent agronomic thresholds, honest ML readiness reporting, and accessible English, Hindi, and Marathi learning.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Core Agricultural Modules */}
      <section id="modules" className="max-w-[1280px] mx-auto px-6 py-20 lg:py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-medium text-[#245B45] mb-3">Core Modules</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#101C18]">
            Designed around the decisions farmers actually make.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Weather & Frost */}
          <article className="group lg:col-span-7 bg-white border border-[#E2E3D9] rounded-2xl overflow-hidden flex flex-col surface-card-interactive hover:border-[#C5CCC0]">
            <div className="aspect-[16/9] overflow-hidden bg-[#EAECE2]">
              <SafeImage
                src={MEDIA_ASSETS.frostField}
                alt="Early morning frost crystals lining green mustard and wheat leaves"
                fallbackLabel="Frost protection"
                className="w-full h-full object-cover media-zoom"
              />
            </div>
            <div className="p-7 flex flex-col flex-1 justify-between">
              <div>
                <p className="text-xs text-[#56665C] mb-2">01 · Weather &amp; Frost Intelligence</p>
                <h3 className="font-display text-2xl font-semibold text-[#101C18] mb-3">
                  Live forecasts paired with crop-specific frost protection
                </h3>
                <p className="text-sm text-[#56665C] leading-relaxed max-w-xl">
                  Track real hourly temperature, dew point, humidity, wind speed, rain probability, and soil temperature from Open-Meteo. Evaluate radiation frost danger windows tailored to each crop and growth stage.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/frost-protection' : '/signup')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] hover:text-[#245B45] cursor-pointer"
                >
                  <Snowflake className="w-4 h-4" />
                  Frost Protection Centre
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/weather' : '/signup')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] hover:text-[#245B45] cursor-pointer"
                >
                  <CloudSun className="w-4 h-4" />
                  Weather Forecast
                </button>
              </div>
            </div>
          </article>

          {/* Action Planner + Assistant */}
          <article className="group lg:col-span-5 bg-white border border-[#E2E3D9] rounded-2xl overflow-hidden flex flex-col surface-card-interactive hover:border-[#C5CCC0]">
            <div className="aspect-[4/3] overflow-hidden bg-[#EAECE2]">
              <SafeImage
                src={MEDIA_ASSETS.dripIrrigation}
                alt="Drip irrigation tubing watering neat vegetable crop rows in dark fertile soil"
                fallbackLabel="Irrigation & action planning"
                className="w-full h-full object-cover media-zoom"
              />
            </div>
            <div className="p-7 flex flex-col flex-1 justify-between">
              <div>
                <p className="text-xs text-[#56665C] mb-2">02 · Smart Action Planning</p>
                <h3 className="font-display text-2xl font-semibold text-[#101C18] mb-3">
                  Checklists linked directly to real field risks
                </h3>
                <p className="text-sm text-[#56665C] leading-relaxed">
                  Every frost warning or validated scan produces clear preventive steps explaining what to do, why it matters, and when to act.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/action-planner' : '/signup')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] hover:text-[#245B45] cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" />
                  Action Planner
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/assistant' : '/signup')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] hover:text-[#245B45] cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  AI Assistant
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 04. Disease Detection & Crop Health */}
      <section className="bg-white border-y border-[#E2E3D9] py-20">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="group aspect-[4/3] rounded-xl overflow-hidden border border-[#E2E3D9] bg-[#EAECE2] surface-card">
                <SafeImage
                  src={MEDIA_ASSETS.cropInspection}
                  alt="Farmer inspecting tomato leaves glistening with morning dew"
                  fallbackLabel="Tomato inspection"
                  className="w-full h-full object-cover media-zoom"
                />
              </div>
              <div className="group aspect-[4/3] rounded-xl overflow-hidden border border-[#E2E3D9] bg-[#EAECE2] mt-6 surface-card">
                <SafeImage
                  src={MEDIA_ASSETS.appleOrchard}
                  alt="Healthy Himalayan apple orchard leaves and developing fruit"
                  fallbackLabel="Apple orchard"
                  className="w-full h-full object-cover media-zoom"
                />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium text-[#245B45]">Crop Health Scanner</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#101C18] tracking-tight">
                Live camera capture &amp; gallery scanning built for real field photos
              </h2>
              <p className="text-sm sm:text-base text-[#56665C] leading-relaxed">
                Capture affected leaves directly from your phone camera (rear or front lens switching) or upload gallery photos with built-in quality guidance. Initial ML model development targets <strong>Tomato</strong>, <strong>Potato</strong>, and <strong>Apple</strong>—and honestly reports service availability until the trained inference endpoint is deployed.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/crop-scanner' : '/signup')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Open Crop Scanner
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 05. How Khetrakshak AI Works */}
      <section id="workflow" className="max-w-[1280px] mx-auto px-6 py-20">
        <div className="max-w-xl mb-12">
          <p className="text-xs font-medium text-[#245B45] mb-3">How It Works</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#101C18] tracking-tight">
            From plot setup to confident daily action.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              num: '01.',
              title: 'Register your farm',
              body: 'Select your language, Indian state and district, or browser coordinates alongside crop variety and sowing date.',
            },
            {
              num: '02.',
              title: 'Track real weather',
              body: 'Inspect live Open-Meteo conditions, 48-hour air and soil temperature trends, rainfall, and wind windows.',
            },
            {
              num: '03.',
              title: 'Assess risks & leaves',
              body: 'Run crop-stage frost checks or prepare leaf photographs via live camera or gallery upload for ML inspection.',
            },
            {
              num: '04.',
              title: 'Learn & act locally',
              body: 'Follow preventive checklists, study Kisan Pathshala lessons in your language, and verify treatments with your KVK.',
            },
          ].map((step) => (
            <div key={step.num} className="pt-5 border-t border-[#D8DAD0]">
              <span className="font-mono text-sm text-[#245B45] tabular-nums">{step.num}</span>
              <h3 className="font-display text-xl font-semibold text-[#101C18] mt-3 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-[#56665C] leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 06. Kisan Pathshala Introduction */}
      <section id="pathshala" className="bg-[#143D32] text-white py-20">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium text-[#B8E36B]">Kisan Pathshala</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight tracking-tight">
                A structured agricultural learning centre in English, Hindi, and Marathi.
              </h2>
              <p className="text-sm sm:text-base text-[#D6E3DA] leading-relaxed">
                Explore seven practical tracks—Crop Cultivation, Disease &amp; Pest Management, Irrigation, Soil Health, Weather Protection, Post-Harvest Handling, and Smart Farming—complete with step-by-step guidance, precautions, quizzes, bookmarks, and progress tracking.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/kisan-pathshala')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#B8E36B] text-[#101C18] rounded-lg hover:bg-[#c8eb87] btn-depth cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Explore Kisan Pathshala
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="group aspect-[4/3] rounded-xl overflow-hidden bg-[#1D4E40] shadow-[0_14px_28px_-16px_rgba(0,0,0,0.45)] border border-white/10">
                <SafeImage
                  src={MEDIA_ASSETS.soilHealth}
                  alt="Farmer hands holding fertile dark soil with a sprouting seedling"
                  fallbackLabel="Soil health"
                  className="w-full h-full object-cover media-zoom"
                />
              </div>
              <div className="group aspect-[4/3] rounded-xl overflow-hidden bg-[#1D4E40] shadow-[0_14px_28px_-16px_rgba(0,0,0,0.45)] border border-white/10">
                <SafeImage
                  src={MEDIA_ASSETS.grainHarvest}
                  alt="Harvested golden wheat stalks and clean grain baskets"
                  fallbackLabel="Post-harvest storage"
                  className="w-full h-full object-cover media-zoom"
                />
              </div>
              <div className="col-span-2 pt-3 border-t border-[#2E6251] grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs text-[#D6E3DA]">
                <span>01. Crop Cultivation</span>
                <span>02. Disease &amp; Pest IPM</span>
                <span>03. Irrigation Methods</span>
                <span>04. Soil &amp; Fertilizers</span>
                <span>05. Weather &amp; Frost</span>
                <span>06. Post-Harvest Care</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 07. Technology & Scientific Transparency */}
      <section id="technology" className="max-w-[1280px] mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="group lg:col-span-6 rounded-2xl overflow-hidden border border-[#E2E3D9] aspect-[16/10] bg-[#EAECE2] surface-card">
            <SafeImage
              src={MEDIA_ASSETS.aerialFarm}
              alt="Aerial view of structured green Indian farmland plots and irrigation channels"
              fallbackLabel="Indian farmland aerial view"
              className="w-full h-full object-cover media-zoom"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium text-[#245B45]">Scientific Transparency</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#101C18] tracking-tight">
              Honest observations. No fabricated diagnoses.
            </h2>
            <p className="text-sm sm:text-base text-[#56665C] leading-relaxed">
              Weather figures come live from Open-Meteo, frost assessments use deterministic crop-specific thresholds, automated disease classifications are reserved strictly for the external MobileNetV2 service, and all Gemini requests execute securely on the backend.
            </p>
            <div className="pt-2 flex items-start gap-3 text-sm text-[#101C18]">
              <ShieldCheck className="w-5 h-5 text-[#143D32] shrink-0 mt-0.5" />
              <span>
                Whenever an optional service is not yet configured, Khetrakshak AI states it clearly rather than guessing results.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="max-w-[1280px] mx-auto px-6 pb-20">
        <div className="bg-white border border-[#E2E3D9] rounded-2xl p-8 sm:p-12 lg:p-14 flex flex-col md:flex-row md:items-center justify-between gap-8 surface-card">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#101C18]">
              Start organizing your farm intelligence today.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#56665C]">
              Register your plots, check real hourly weather, assess crop frost risk, and access Kisan Pathshala across English, Hindi, and Marathi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-6 py-3 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? t.dashboard : t.getStarted}
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-5 py-3 text-sm font-semibold text-[#143D32] bg-white border border-[#143D32] rounded-lg hover:bg-[#F0EFE6] btn-depth-light whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="border-t border-[#E2E3D9] bg-[#F7F6EF] py-12">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#143D32]">Khetrakshak AI</p>
            <p className="text-xs text-[#56665C] mt-1">Detect. Predict. Protect. Empower.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#56665C]">
            <button type="button" onClick={() => navigate('/kisan-pathshala')} className="hover:text-[#143D32] cursor-pointer">
              Kisan Pathshala
            </button>
            <a href="#modules" className="hover:text-[#143D32]">Features</a>
            <button type="button" onClick={() => navigate('/login')} className="hover:text-[#143D32] cursor-pointer">
              Sign In
            </button>
            <button type="button" onClick={() => navigate('/signup')} className="hover:text-[#143D32] cursor-pointer">
              Create Account
            </button>
            <span>© 2026 Khetrakshak AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
