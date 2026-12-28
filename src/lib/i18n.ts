import { LanguageCode } from '../types/app';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी',
};

export interface Translations {
  brand: string;
  tagline: string;
  navFeatures: string;
  navWorkflow: string;
  navTechnology: string;
  navPathshala: string;
  getStarted: string;
  exploreFeatures: string;
  signIn: string;
  signUp: string;
  signOut: string;
  dashboard: string;
  farms: string;
  crops: string;
  cropScanner: string;
  diseaseResults: string;
  weather: string;
  frostProtection: string;
  actionPlanner: string;
  assistant: string;
  kisanPathshala: string;
  notifications: string;
  profile: string;
  settings: string;
  heroTitle: string;
  heroSubtitle: string;
  quickActions: string;
  scanCrop: string;
  checkWeather: string;
  frostCheck: string;
  askAssistant: string;
  viewReports: string;
  weatherOverview: string;
  frostRiskSummary: string;
  recentScans: string;
  importantAlerts: string;
  noFarmsYet: string;
  addFarm: string;
  addCrop: string;
  runAssessment: string;
  send: string;
  listening: string;
  speak: string;
  lowRisk: string;
  attentionNeeded: string;
  highRisk: string;
  loading: string;
  saveChanges: string;
}

const EN: Translations = {
  brand: 'Khetrakshak AI',
  tagline: 'Detect. Predict. Protect. Empower.',
  navFeatures: 'Features',
  navWorkflow: 'How It Works',
  navTechnology: 'Technology',
  navPathshala: 'Pathshala',
  getStarted: 'Get Started',
  exploreFeatures: 'Explore Features',
  signIn: 'Sign In',
  signUp: 'Create Account',
  signOut: 'Sign Out',
  dashboard: 'Dashboard',
  farms: 'Farms',
  crops: 'Crops',
  cropScanner: 'Crop Scanner',
  diseaseResults: 'Disease Reports',
  weather: 'Weather',
  frostProtection: 'Frost Protection',
  actionPlanner: 'Action Planner',
  assistant: 'AI Assistant',
  kisanPathshala: 'Kisan Pathshala',
  notifications: 'Alerts',
  profile: 'Profile',
  settings: 'Settings',
  heroTitle: 'Smarter Crop Protection Starts With Better Intelligence.',
  heroSubtitle:
    'From identifying crop health issues to understanding weather and frost risks, Khetrakshak AI helps farmers make informed decisions in their preferred language.',
  quickActions: 'Quick Actions',
  scanCrop: 'Scan Crop',
  checkWeather: 'Check Weather',
  frostCheck: 'Frost Protection',
  askAssistant: 'Ask AI Assistant',
  viewReports: 'View Reports',
  weatherOverview: 'Live Weather',
  frostRiskSummary: 'Frost Risk Summary',
  recentScans: 'Recent Disease Scans',
  importantAlerts: 'Important Alerts',
  noFarmsYet: 'Add your first farm location to load live weather and crop risk assessments.',
  addFarm: 'Add Farm',
  addCrop: 'Add Crop',
  runAssessment: 'Run Frost Assessment',
  send: 'Send',
  listening: 'Listening...',
  speak: 'Listen',
  lowRisk: 'Lower Risk',
  attentionNeeded: 'Attention Needed',
  highRisk: 'High Risk',
  loading: 'Loading...',
  saveChanges: 'Save Changes',
};

const HI: Translations = {
  brand: 'क्षेत्ररक्षक AI',
  tagline: 'पहचानें। पूर्वानुमान करें। रक्षा करें। सशक्त बनें।',
  navFeatures: 'सुविधाएं',
  navWorkflow: 'कार्य प्रणाली',
  navTechnology: 'तकनीक',
  navPathshala: 'पाठशाला',
  getStarted: 'शुरू करें',
  exploreFeatures: 'सुविधाएं देखें',
  signIn: 'लॉग इन करें',
  signUp: 'खाता बनाएं',
  signOut: 'लॉग आउट',
  dashboard: 'डैशबोर्ड',
  farms: 'खेत',
  crops: 'फसलें',
  cropScanner: 'फसल स्कैनर',
  diseaseResults: 'रोग रिपोर्ट',
  weather: 'मौसम',
  frostProtection: 'पाला सुरक्षा',
  actionPlanner: 'कार्य योजना',
  assistant: 'AI सहायक',
  kisanPathshala: 'किसान पाठशाला',
  notifications: 'अलर्ट',
  profile: 'प्रोफाइल',
  settings: 'सेटिंग्स',
  heroTitle: 'बेहतर समझ के साथ शुरू होती है स्मार्ट फसल सुरक्षा।',
  heroSubtitle:
    'फसल रोगों की पहचान से लेकर मौसम और पाले के जोखिम को समझने तक, क्षेत्ररक्षक AI किसानों को उनकी भाषा में सटीक निर्णय लेने में मदद करता है।',
  quickActions: 'त्वरित कार्य',
  scanCrop: 'फसल स्कैन करें',
  checkWeather: 'मौसम देखें',
  frostCheck: 'पाला सुरक्षा',
  askAssistant: 'AI सहायक से पूछें',
  viewReports: 'रिपोर्ट देखें',
  weatherOverview: 'लाइव मौसम',
  frostRiskSummary: 'पाला जोखिम सारांश',
  recentScans: 'हाल के फसल स्कैन',
  importantAlerts: 'महत्वपूर्ण अलर्ट',
  noFarmsYet: 'लाइव मौसम और फसल जोखिम देखने के लिए अपना पहला खेत जोड़ें।',
  addFarm: 'खेत जोड़ें',
  addCrop: 'फसल जोड़ें',
  runAssessment: 'पाला जोखिम जांचें',
  send: 'भेजें',
  listening: 'सुन रहे हैं...',
  speak: 'सुनें',
  lowRisk: 'कम जोखिम',
  attentionNeeded: 'सावधानी आवश्यक',
  highRisk: 'उच्च जोखिम',
  loading: 'लोड हो रहा है...',
  saveChanges: 'सहेजें',
};

const MR: Translations = {
  brand: 'क्षेत्ररक्षक AI',
  tagline: 'ओळखा. अंदाज घ्या. संरक्षण करा. सक्षम व्हा.',
  navFeatures: 'वैशिष्ट्ये',
  navWorkflow: 'कसे चालते',
  navTechnology: 'तंत्रज्ञान',
  navPathshala: 'पाठशाला',
  getStarted: 'सुरू करा',
  exploreFeatures: 'वैशिष्ट्ये पहा',
  signIn: 'लॉग इन करा',
  signUp: 'खाते तयार करा',
  signOut: 'लॉग आउट',
  dashboard: 'डॅशबोर्ड',
  farms: 'शेते',
  crops: 'पिके',
  cropScanner: 'पीक स्कॅनर',
  diseaseResults: 'रोग अहवाल',
  weather: 'हवामान',
  frostProtection: 'दहिवर संरक्षण',
  actionPlanner: 'कृती आराखडा',
  assistant: 'AI सहाय्यक',
  kisanPathshala: 'किसान पाठशाला',
  notifications: 'सूचना',
  profile: 'प्रोफाइल',
  settings: 'सेटिंग्ज',
  heroTitle: 'योग्य माहितीपासून सुरू होते स्मार्ट पीक संरक्षण.',
  heroSubtitle:
    'पीक आरोग्याची ओळख करण्यापासून हवामान आणि दहिवराच्या धोक्याचा अंदाज घेण्यापर्यंत, क्षेत्ररक्षक AI शेतकऱ्यांना त्यांच्या भाषेत निर्णय घेण्यासाठी मदत करते.',
  quickActions: 'जलद कृती',
  scanCrop: 'पीक स्कॅन करा',
  checkWeather: 'हवामान पहा',
  frostCheck: 'दहिवर संरक्षण',
  askAssistant: 'AI सहाय्यकाला विचारा',
  viewReports: 'अहवाल पहा',
  weatherOverview: 'थेट हवामान',
  frostRiskSummary: 'दहिवर धोका सारांश',
  recentScans: 'अलीकडील स्कॅन',
  importantAlerts: 'महत्त्वाच्या सूचना',
  noFarmsYet: 'थेट हवामान आणि धोका पाहण्यासाठी तुमचे पहिले शेत जोडा.',
  addFarm: 'शेत जोडा',
  addCrop: 'पीक जोडा',
  runAssessment: 'दहिवर तपासणी करा',
  send: 'पाठवा',
  listening: 'ऐकत आहे...',
  speak: 'ऐका',
  lowRisk: 'कमी धोका',
  attentionNeeded: 'लक्ष आवश्यक',
  highRisk: 'उच्च धोका',
  loading: 'लोड होत आहे...',
  saveChanges: 'जतन करा',
};

export const I18N: Record<LanguageCode, Translations> = { en: EN, hi: HI, mr: MR };

export const GROWTH_STAGE_LABELS: Record<string, string> = {
  sowing: 'Sowing',
  germination: 'Germination',
  vegetative: 'Vegetative',
  flowering: 'Flowering',
  fruiting: 'Fruiting / Pod',
  grain_filling: 'Grain Filling',
  maturity: 'Maturity',
};
