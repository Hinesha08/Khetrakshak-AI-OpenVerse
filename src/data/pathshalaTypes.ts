import { MediaAssetKey } from '../lib/assets';
import { LanguageCode } from '../types/app';

export type PathshalaCategoryId =
  | 'cultivation'
  | 'disease_pest'
  | 'irrigation'
  | 'soil_fertilizer'
  | 'weather_climate'
  | 'harvest'
  | 'smart_farming';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface TrilingualText {
  en: string;
  hi: string;
  mr: string;
}

export interface TrilingualList {
  en: string[];
  hi: string[];
  mr: string[];
}

export interface PathshalaQuizQuestion {
  question: TrilingualText;
  options: TrilingualList;
  correctIndex: number;
  explanation: TrilingualText;
}

export interface PathshalaCategory {
  id: PathshalaCategoryId;
  code: string;
  name: TrilingualText;
  description: TrilingualText;
  plannedTopics: TrilingualList;
  imageKey: MediaAssetKey;
}

export interface PathshalaLesson {
  id: string;
  categoryId: PathshalaCategoryId;
  difficulty: DifficultyLevel;
  readTimeMin: number;
  featured?: boolean;
  imageKey: MediaAssetKey;
  title: TrilingualText;
  summary: TrilingualText;
  objectives: TrilingualList;
  introduction: TrilingualText;
  detailedExplanation: TrilingualList;
  practicalSteps: TrilingualList;
  precautions: TrilingualList;
  keyTakeaways: TrilingualList;
  quiz: PathshalaQuizQuestion[];
  relatedLessonIds: string[];
  references: Array<{
    name: string;
    note: TrilingualText;
  }>;
}

export function pickText(text: TrilingualText, lang: LanguageCode): string {
  return text[lang] || text.en;
}

export function pickList(list: TrilingualList, lang: LanguageCode): string[] {
  return list[lang] || list.en;
}
