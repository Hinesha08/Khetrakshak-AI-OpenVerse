import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PATHSHALA_CATEGORIES,
  PATHSHALA_LESSONS,
} from '../data/pathshalaCurriculum';
import {
  DifficultyLevel,
  PathshalaCategoryId,
  PathshalaLesson,
  pickList,
  pickText,
} from '../data/pathshalaTypes';
import { MEDIA_ASSETS } from '../lib/assets';
import { LanguageSwitcher, ProgressBar, SafeImage } from '../components/ui';

const PROGRESS_KEY = 'khetrakshak_pathshala_state_v1';

interface LearningState {
  completedIds: string[];
  bookmarkedIds: string[];
  recentIds: string[];
}

function loadLearningState(): LearningState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LearningState>;
      return {
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
        bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
        recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { completedIds: [], bookmarkedIds: [], recentIds: [] };
}

function saveLearningState(state: LearningState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

const DIFFICULTY_LABEL: Record<DifficultyLevel, Record<'en' | 'hi' | 'mr', string>> = {
  beginner: { en: 'Beginner', hi: 'प्रारंभिक', mr: 'सुरुवातीचे' },
  intermediate: { en: 'Intermediate', hi: 'मध्यम', mr: 'मध्यम' },
  advanced: { en: 'Advanced', hi: 'उन्नत', mr: 'प्रगत' },
};

export function PathshalaPage() {
  const { language, setLanguage, isAuthenticated, navigate } = useApp();

  const [learning, setLearning] = useState<LearningState>(loadLearningState);
  const [activeCategory, setActiveCategory] = useState<PathshalaCategoryId | 'all' | 'saved'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedLesson, setSelectedLesson] = useState<PathshalaLesson | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    saveLearningState(learning);
  }, [learning]);

  const openLesson = (lesson: PathshalaLesson) => {
    setSelectedLesson(lesson);
    setQuizAnswers({});
    setLearning((prev) => ({
      ...prev,
      recentIds: [lesson.id, ...prev.recentIds.filter((id) => id !== lesson.id)].slice(0, 4),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBookmark = (id: string) => {
    setLearning((prev) => ({
      ...prev,
      bookmarkedIds: prev.bookmarkedIds.includes(id)
        ? prev.bookmarkedIds.filter((x) => x !== id)
        : [...prev.bookmarkedIds, id],
    }));
  };

  const toggleComplete = (id: string) => {
    setLearning((prev) => ({
      ...prev,
      completedIds: prev.completedIds.includes(id)
        ? prev.completedIds.filter((x) => x !== id)
        : [...prev.completedIds, id],
    }));
  };

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PATHSHALA_LESSONS.filter((lesson) => {
      if (activeCategory === 'saved' && !learning.bookmarkedIds.includes(lesson.id)) return false;
      if (activeCategory !== 'all' && activeCategory !== 'saved' && lesson.categoryId !== activeCategory) {
        return false;
      }
      if (difficultyFilter !== 'all' && lesson.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return (
        lesson.title.en.toLowerCase().includes(q) ||
        lesson.title.hi.toLowerCase().includes(q) ||
        lesson.title.mr.toLowerCase().includes(q) ||
        lesson.summary.en.toLowerCase().includes(q) ||
        lesson.summary.hi.toLowerCase().includes(q) ||
        lesson.summary.mr.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, difficultyFilter, query, learning.bookmarkedIds]);

  const featuredLessons = PATHSHALA_LESSONS.filter((l) => l.featured);
  const recentLessons = learning.recentIds
    .map((id) => PATHSHALA_LESSONS.find((l) => l.id === id))
    .filter((x): x is PathshalaLesson => Boolean(x));

  const overallPct =
    PATHSHALA_LESSONS.length > 0
      ? (learning.completedIds.length / PATHSHALA_LESSONS.length) * 100
      : 0;

  // Individual Lesson View
  if (selectedLesson) {
    const category = PATHSHALA_CATEGORIES.find((c) => c.id === selectedLesson.categoryId);
    const isCompleted = learning.completedIds.includes(selectedLesson.id);
    const isBookmarked = learning.bookmarkedIds.includes(selectedLesson.id);
    const related = selectedLesson.relatedLessonIds
      .map((id) => PATHSHALA_LESSONS.find((l) => l.id === id))
      .filter((x): x is PathshalaLesson => Boolean(x));

    const lessonBody = (
      <article className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => setSelectedLesson(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D32] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {language === 'hi' ? 'पाठशाला पर वापस जाएं' : language === 'mr' ? 'पाठशाळेकडे परत जा' : 'Back to Kisan Pathshala'}
          </button>
          <div className="flex items-center gap-3">
            <LanguageSwitcher value={language} onChange={setLanguage} />
            <button
              type="button"
              onClick={() => toggleBookmark(selectedLesson.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D4D6CA] bg-white rounded-lg hover:border-[#143D32] cursor-pointer"
            >
              {isBookmarked ? <BookmarkCheck className="w-4 h-4 text-[#143D32]" /> : <Bookmark className="w-4 h-4" />}
              {isBookmarked ? 'Saved' : 'Bookmark'}
            </button>
          </div>
        </div>

        {/* Cover */}
        <div className="rounded-2xl overflow-hidden border border-[#E2E3D9] aspect-[16/9] mb-6 bg-[#EAECE2]">
          <SafeImage
            src={MEDIA_ASSETS[selectedLesson.imageKey]}
            alt={pickText(selectedLesson.title, language)}
            fallbackLabel={pickText(selectedLesson.title, language)}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Metadata & Title */}
        <p className="text-xs text-[#56665C] mb-2">
          {category ? `${category.code}. ${pickText(category.name, language)}` : ''} ·{' '}
          {DIFFICULTY_LABEL[selectedLesson.difficulty][language]} · {selectedLesson.readTimeMin} min
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101C18] tracking-tight mb-4">
          {pickText(selectedLesson.title, language)}
        </h1>
        <p className="text-base text-[#46564C] leading-relaxed mb-8">
          {pickText(selectedLesson.introduction, language)}
        </p>

        {/* Objectives */}
        <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-8">
          <h2 className="font-display text-xl font-semibold text-[#101C18] mb-3">
            {language === 'hi' ? 'सीखने के उद्देश्य' : language === 'mr' ? 'शिकण्याची उद्दिष्टे' : 'Learning Objectives'}
          </h2>
          <ul className="space-y-2 text-sm text-[#36443B] list-disc pl-5">
            {pickList(selectedLesson.objectives, language).map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </div>

        {/* Detailed Explanation */}
        <section className="space-y-4 mb-8">
          <h2 className="font-display text-2xl font-semibold text-[#101C18]">
            {language === 'hi' ? 'विस्तृत जानकारी' : language === 'mr' ? 'सविस्तर माहिती' : 'Understanding the Concept'}
          </h2>
          <div className="space-y-4 text-base text-[#36443B] leading-relaxed">
            {pickList(selectedLesson.detailedExplanation, language).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </section>

        {/* Step-by-Step Practical Guidance */}
        <section className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-8">
          <h2 className="font-display text-2xl font-semibold text-[#101C18] mb-4">
            {language === 'hi' ? 'कदम-दर-कदम व्यावहारिक मार्गदर्शन' : language === 'mr' ? 'टप्प्याटप्प्याने प्रत्यक्ष कृती' : 'Step-by-Step Practical Guidance'}
          </h2>
          <ol className="space-y-3 text-sm text-[#101C18] list-decimal pl-5 leading-relaxed">
            {pickList(selectedLesson.practicalSteps, language).map((st, idx) => (
              <li key={idx}>{st}</li>
            ))}
          </ol>
        </section>

        {/* Precautions & Key Takeaways */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-6">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#B45309] mb-3">
              <AlertTriangle className="w-4 h-4" />
              {language === 'hi' ? 'महत्वपूर्ण सावधानियां' : language === 'mr' ? 'महत्त्वाची काळजी' : 'Important Precautions'}
            </h3>
            <ul className="space-y-2 text-sm text-[#36443B] list-disc pl-5 leading-relaxed">
              {pickList(selectedLesson.precautions, language).map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="bg-[#F0EFE6] border border-[#E2E3D9] rounded-xl p-6">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] mb-3">
              <CheckCircle2 className="w-4 h-4" />
              {language === 'hi' ? 'मुख्य बातें' : language === 'mr' ? 'मुख्य निष्कर्ष' : 'Key Takeaways'}
            </h3>
            <ul className="space-y-2 text-sm text-[#36443B] list-disc pl-5 leading-relaxed">
              {pickList(selectedLesson.keyTakeaways, language).map((k, idx) => (
                <li key={idx}>{k}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Interactive Knowledge Quiz */}
        {selectedLesson.quiz.length > 0 && (
          <section className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#101C18]">
                {language === 'hi' ? 'त्वरित ज्ञान जांच' : language === 'mr' ? 'ज्ञान चाचणी' : 'Quick Knowledge Check'}
              </h2>
              <p className="text-xs text-[#56665C] mt-1">
                {language === 'hi' ? 'अपनी समझ परखने के लिए सही उत्तर चुनें।' : language === 'mr' ? 'तुमची समज तपासण्यासाठी योग्य पर्याय निवडा.' : 'Choose an answer to receive immediate feedback.'}
              </p>
            </div>
            {selectedLesson.quiz.map((q, qIdx) => {
              const chosen = quizAnswers[qIdx];
              const answered = chosen !== undefined;
              const correct = chosen === q.correctIndex;
              return (
                <div key={qIdx} className="space-y-3 pt-4 first:pt-0 border-t first:border-t-0 border-[#ECECE2]">
                  <p className="text-sm font-semibold text-[#101C18]">
                    {qIdx + 1}. {pickText(q.question, language)}
                  </p>
                  <div className="space-y-2">
                    {pickList(q.options, language).map((opt, optIdx) => {
                      const isThisChosen = chosen === optIdx;
                      const isThisCorrect = optIdx === q.correctIndex;
                      let btnStyle = 'bg-[#F7F6EF] border-[#D4D6CA] text-[#101C18] hover:border-[#143D32]';
                      if (answered) {
                        if (isThisCorrect) btnStyle = 'bg-[#ECFDF3] border-[#86EFAC] text-[#15803D]';
                        else if (isThisChosen) btnStyle = 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                          className={`w-full text-left px-4 py-2.5 text-sm rounded-lg border transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className={`text-xs leading-relaxed ${correct ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                      {correct ? 'Correct — ' : 'Review — '}
                      {pickText(q.explanation, language)}
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* Complete Button & References */}
        <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#101C18]">
              {language === 'hi' ? 'संदर्भ स्रोत' : language === 'mr' ? 'संदर्भ स्रोत' : 'Trusted References'}
            </p>
            {selectedLesson.references.map((ref, idx) => (
              <p key={idx} className="text-xs text-[#56665C]">
                <span className="font-medium text-[#101C18]">{ref.name}:</span> {pickText(ref.note, language)}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={() => toggleComplete(selectedLesson.id)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCompleted
                ? 'bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]'
                : 'bg-[#143D32] text-white hover:bg-[#245B45]'
            }`}
          >
            {isCompleted ? 'Completed' : 'Mark Lesson Complete'}
          </button>
        </div>

        {/* Related Lessons */}
        {related.length > 0 && (
          <section className="mb-6">
            <h3 className="font-display text-xl font-semibold text-[#101C18] mb-4">
              {language === 'hi' ? 'संबंधित पाठ' : language === 'mr' ? 'संबंधित धडे' : 'Related Lessons'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => openLesson(rel)}
                  className="bg-white border border-[#E2E3D9] rounded-xl p-4 text-left hover:border-[#143D32] transition-colors cursor-pointer"
                >
                  <p className="text-xs text-[#56665C] mb-1">
                    {DIFFICULTY_LABEL[rel.difficulty][language]} · {rel.readTimeMin} min
                  </p>
                  <p className="font-display text-lg font-semibold text-[#101C18]">
                    {pickText(rel.title, language)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    );

    return isAuthenticated ? lessonBody : <div className="max-w-[1180px] mx-auto px-6 py-8">{lessonBody}</div>;
  }

  // Learning Homepage
  const hubContent = (
    <div className="space-y-10">
      {!isAuthenticated && (
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E3D9]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#143D32] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Khetrakshak AI
          </button>
          <LanguageSwitcher value={language} onChange={setLanguage} />
        </div>
      )}

      {/* Hero Band */}
      <section className="bg-[#143D32] text-white rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#B8E36B] mb-2">
              Kisan Pathshala · English · हिन्दी · मराठी
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
              {language === 'hi'
                ? 'किसान पाठशाला: व्यावहारिक कृषि ज्ञान केंद्र'
                : language === 'mr'
                  ? 'किसान पाठशाला: प्रत्यक्ष कृषी शिक्षण केंद्र'
                  : 'Practical agricultural learning built for every season.'}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#D6E3DA] leading-relaxed max-w-xl">
              {language === 'hi'
                ? 'मिट्टी स्वास्थ्य, रोग प्रबंधन, सिंचाई, पाला सुरक्षा और आधुनिक खेती पर आधारित सरल व प्रमाणित पाठ।'
                : language === 'mr'
                  ? 'माती आरोग्य, रोग व्यवस्थापन, सिंचन, दहिवर संरक्षण आणि आधुनिक शेतीवरील सोपे व विश्वासार्ह धडे.'
                  : 'Structured lessons across seven farming tracks with step-by-step guidance, precautions, quizzes, and trusted agricultural references.'}
            </p>
          </div>
          <div className="mt-8 pt-6 border-t border-[#2E6251] max-w-md space-y-2">
            <div className="flex items-center justify-between text-xs text-[#D6E3DA]">
              <span>Learning Progress</span>
              <span className="font-mono tabular-nums text-[#B8E36B]">
                {learning.completedIds.length} / {PATHSHALA_LESSONS.length} lessons ({Math.round(overallPct)}%)
              </span>
            </div>
            <ProgressBar value={overallPct} />
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[240px]">
          <SafeImage
            src={MEDIA_ASSETS.agronomyDesk}
            alt="Agricultural notebook, soil sample, thermometer, and fresh green crop leaves"
            fallbackLabel="Kisan Pathshala"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Search, Difficulty & Saved Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#78877D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'पाठ खोजें (जैसे पाला, ड्रिप, मिट्टी)...'
                : language === 'mr'
                  ? 'धडा शोधा (उदा. दहिवर, ठिबक, माती)...'
                  : 'Search lessons (frost, drip, soil, disease)...'
            }
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D4D6CA] rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'all')}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#D4D6CA] rounded-lg"
          >
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          {isAuthenticated && <LanguageSwitcher value={language} onChange={setLanguage} />}
        </div>
      </div>

      {/* 7 Structured Categories */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-2xl font-semibold text-[#101C18]">
            {language === 'hi' ? '7 शिक्षण श्रेणियां' : language === 'mr' ? '7 शिक्षण विभाग' : 'Browse by Category'}
          </h2>
          <div className="flex items-center gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                activeCategory === 'all' ? 'bg-[#143D32] text-white border-[#143D32]' : 'bg-white border-[#D4D6CA] text-[#56665C]'
              }`}
            >
              All ({PATHSHALA_LESSONS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('saved')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                activeCategory === 'saved' ? 'bg-[#143D32] text-white border-[#143D32]' : 'bg-white border-[#D4D6CA] text-[#56665C]'
              }`}
            >
              Saved ({learning.bookmarkedIds.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PATHSHALA_CATEGORIES.map((cat) => {
            const count = PATHSHALA_LESSONS.filter((l) => l.categoryId === cat.id).length;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(active ? 'all' : cat.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer crop-card ${
                  active
                    ? 'bg-[#143D32] text-white border-[#143D32] crop-card-selected'
                    : 'bg-white text-[#101C18] border-[#E2E3D9] hover:border-[#143D32]'
                }`}
              >
                <p className={`font-mono text-xs tabular-nums mb-1 ${active ? 'text-[#B8E36B]' : 'text-[#245B45]'}`}>
                  {cat.code} · {count} lesson{count === 1 ? '' : 's'}
                </p>
                <p className="font-display text-lg font-semibold leading-snug">
                  {pickText(cat.name, language)}
                </p>
                <p className={`text-xs mt-1.5 leading-snug ${active ? 'text-[#D6E3DA]' : 'text-[#56665C]'}`}>
                  {pickText(cat.description, language)}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentLessons.length > 0 && activeCategory === 'all' && !query && (
        <section>
          <h2 className="font-display text-xl font-semibold text-[#101C18] mb-3">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => openLesson(lesson)}
                className="p-4 bg-white border border-[#E2E3D9] rounded-xl text-left hover:border-[#143D32] surface-card-interactive cursor-pointer"
              >
                <p className="text-xs text-[#56665C] mb-1">{DIFFICULTY_LABEL[lesson.difficulty][language]}</p>
                <p className="text-sm font-semibold text-[#101C18] leading-snug">{pickText(lesson.title, language)}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Lessons (when unfiltered) */}
      {activeCategory === 'all' && !query && difficultyFilter === 'all' && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-[#143D32]" />
            <h2 className="font-display text-2xl font-semibold text-[#101C18]">Recommended Learning Path</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredLessons.map((lesson) => (
              <article
                key={lesson.id}
                onClick={() => openLesson(lesson)}
                className="group bg-white border border-[#E2E3D9] rounded-2xl overflow-hidden flex flex-col cursor-pointer hover:border-[#143D32] surface-card-interactive"
              >
                <div className="aspect-[16/10] bg-[#EAECE2] overflow-hidden">
                  <SafeImage
                    src={MEDIA_ASSETS[lesson.imageKey]}
                    alt={pickText(lesson.title, language)}
                    fallbackLabel={pickText(lesson.title, language)}
                    className="w-full h-full object-cover media-zoom"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#56665C] mb-1.5">
                      {DIFFICULTY_LABEL[lesson.difficulty][language]} · {lesson.readTimeMin} min
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#101C18] leading-snug">
                      {pickText(lesson.title, language)}
                    </h3>
                    <p className="text-xs text-[#56665C] mt-2 leading-relaxed">
                      {pickText(lesson.summary, language)}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-semibold text-[#143D32]">
                    {learning.completedIds.includes(lesson.id) ? 'Completed ✓ · Re-read' : 'Start lesson →'}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Full Filtered Lesson Library */}
      <section>
        <h2 className="font-display text-2xl font-semibold text-[#101C18] mb-4">
          {activeCategory === 'saved'
            ? 'Bookmarked Lessons'
            : activeCategory === 'all'
              ? 'All Lessons'
              : pickText(
                  PATHSHALA_CATEGORIES.find((c) => c.id === activeCategory)?.name || {
                    en: 'Lessons',
                    hi: 'पाठ',
                    mr: 'धडे',
                  },
                  language
                )}
        </h2>

        {filteredLessons.length === 0 ? (
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-10 text-center space-y-2">
            <BookOpen className="w-6 h-6 text-[#78877D] mx-auto" />
            <p className="text-sm font-semibold text-[#101C18]">No matching lessons yet</p>
            <p className="text-xs text-[#56665C]">Try clearing your filters or search term to explore all 7 farming tracks.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredLessons.map((lesson) => {
              const cat = PATHSHALA_CATEGORIES.find((c) => c.id === lesson.categoryId);
              const done = learning.completedIds.includes(lesson.id);
              const saved = learning.bookmarkedIds.includes(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="group bg-white border border-[#E2E3D9] rounded-xl p-5 flex gap-4 hover:border-[#143D32] surface-card-interactive"
                >
                  <button
                    type="button"
                    onClick={() => openLesson(lesson)}
                    className="w-24 sm:w-28 aspect-[4/3] rounded-lg overflow-hidden bg-[#EAECE2] shrink-0 cursor-pointer"
                  >
                    <SafeImage
                      src={MEDIA_ASSETS[lesson.imageKey]}
                      alt={pickText(lesson.title, language)}
                      className="w-full h-full object-cover media-zoom"
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-[#56665C] truncate">
                          {cat ? pickText(cat.name, language) : ''} · {DIFFICULTY_LABEL[lesson.difficulty][language]}
                        </p>
                        <button
                          type="button"
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark lesson'}
                          onClick={() => toggleBookmark(lesson.id)}
                          className="text-[#78877D] hover:text-[#143D32] cursor-pointer shrink-0"
                        >
                          {saved ? <BookmarkCheck className="w-4 h-4 text-[#143D32]" /> : <Bookmark className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openLesson(lesson)}
                        className="font-display text-lg font-semibold text-[#101C18] text-left leading-snug mt-1 hover:text-[#143D32] cursor-pointer"
                      >
                        {pickText(lesson.title, language)}
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#56665C]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {lesson.readTimeMin} min
                      </span>
                      <span className={done ? 'font-semibold text-[#15803D]' : 'font-semibold text-[#143D32]'}>
                        {done ? 'Completed' : 'Open lesson'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  return isAuthenticated ? hubContent : <div className="max-w-[1180px] mx-auto px-6 py-8">{hubContent}</div>;
}
