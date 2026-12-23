import type { RoleId } from '../game/types';

export type WeatherMode = 'clear' | 'rain' | 'fog' | 'low_vis' | 'storm';
export type ParkingMode = 'standard' | 'angled_45' | 'north';
export const PARKING_MODES: ParkingMode[] = ['angled_45', 'standard', 'north'];
export type LightingMode = 'day' | 'golden' | 'night';
export const LIGHTING_MODES: LightingMode[] = ['day', 'golden', 'night'];
export type AppLang = 'cg' | 'en';

export interface DailyChallengeState {
  lastCompletedDate: string | null;
  lastCompletedScenarioId: string | null;
  lastCompletedCorrect: boolean | null;
  lastEarnedPoints: number;
  lastStreakBonus: number;
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  totalCorrect: number;
  bonusPoints: number;
}

/** Missed questions and when they come back (spaced repetition). */
export type ReviewMap = Record<string, { step: number; due: number }>;

export interface TrainingRecord {
  name: string;
  role: string;
  date: string;
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  procedureVersion: string;
  kind?: 'quiz' | 'radio';
  /** How radio answers were given. */
  input?: 'mic' | 'typed';
}

export interface StoredProgress {
  completedMissions: Record<string, { score: number; completedAt: string }>;
  bestQuizScore: number | null;
  totalQuizAttempts: number;
  soundEnabled: boolean;
  lightingMode: LightingMode;
  weatherMode: WeatherMode;
  parkingMode: ParkingMode;
  language: AppLang;
  dailyChallenge: DailyChallengeState;
  role: RoleId | null;
  review: ReviewMap;
  records: TrainingRecord[];
  /** Days (YYYY-MM-DD) with a completed FOD walk, newest first. */
  fodWalks: string[];
}

const STORAGE_KEY = 'tivat_apron_3d_progress_v1';

export const DEFAULT_DAILY_CHALLENGE: DailyChallengeState = {
  lastCompletedDate: null,
  lastCompletedScenarioId: null,
  lastCompletedCorrect: null,
  lastEarnedPoints: 0,
  lastStreakBonus: 0,
  currentStreak: 0,
  longestStreak: 0,
  totalCompleted: 0,
  totalCorrect: 0,
  bonusPoints: 0,
};

const DEFAULT_PROGRESS: StoredProgress = {
  completedMissions: {},
  bestQuizScore: null,
  totalQuizAttempts: 0,
  soundEnabled: true,
  lightingMode: 'day',
  weatherMode: 'clear',
  parkingMode: 'angled_45',
  language: 'cg',
  dailyChallenge: DEFAULT_DAILY_CHALLENGE,
  role: null,
  review: {},
  records: [],
  fodWalks: [],
};

const VALID_ROLES: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];
const VALID_WEATHERS: WeatherMode[] = ['clear', 'rain', 'fog', 'low_vis', 'storm'];

export function getActiveDailyStreak(
  daily: DailyChallengeState,
  todayKey: string,
  yesterdayKey: string
): number {
  if (!daily.lastCompletedDate) return 0;
  if (daily.lastCompletedDate === todayKey || daily.lastCompletedDate === yesterdayKey) {
    return daily.currentStreak;
  }
  return 0;
}

export function loadProgress(): StoredProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const weatherMode: WeatherMode =
      parsed.weatherMode && VALID_WEATHERS.includes(parsed.weatherMode)
        ? parsed.weatherMode
        : 'clear';
    const parkingMode: ParkingMode =
      parsed.parkingMode && PARKING_MODES.includes(parsed.parkingMode) ? parsed.parkingMode : 'angled_45';
    const language: AppLang = parsed.language === 'en' ? 'en' : 'cg';
    const rawDaily = parsed.dailyChallenge;
    const dailyChallenge: DailyChallengeState = {
      lastCompletedDate:
        typeof rawDaily?.lastCompletedDate === 'string' ? rawDaily.lastCompletedDate : null,
      lastCompletedScenarioId:
        typeof rawDaily?.lastCompletedScenarioId === 'string'
          ? rawDaily.lastCompletedScenarioId
          : null,
      lastCompletedCorrect:
        typeof rawDaily?.lastCompletedCorrect === 'boolean'
          ? rawDaily.lastCompletedCorrect
          : null,
      lastEarnedPoints:
        typeof rawDaily?.lastEarnedPoints === 'number' ? rawDaily.lastEarnedPoints : 0,
      lastStreakBonus:
        typeof rawDaily?.lastStreakBonus === 'number' ? rawDaily.lastStreakBonus : 0,
      currentStreak: typeof rawDaily?.currentStreak === 'number' ? rawDaily.currentStreak : 0,
      longestStreak: typeof rawDaily?.longestStreak === 'number' ? rawDaily.longestStreak : 0,
      totalCompleted: typeof rawDaily?.totalCompleted === 'number' ? rawDaily.totalCompleted : 0,
      totalCorrect: typeof rawDaily?.totalCorrect === 'number' ? rawDaily.totalCorrect : 0,
      bonusPoints: typeof rawDaily?.bonusPoints === 'number' ? rawDaily.bonusPoints : 0,
    };
    return {
      completedMissions: parsed.completedMissions ?? {},
      bestQuizScore: typeof parsed.bestQuizScore === 'number' ? parsed.bestQuizScore : null,
      totalQuizAttempts: typeof parsed.totalQuizAttempts === 'number' ? parsed.totalQuizAttempts : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      lightingMode: parsed.lightingMode && LIGHTING_MODES.includes(parsed.lightingMode) ? parsed.lightingMode : 'day',
      weatherMode,
      parkingMode,
      language,
      dailyChallenge,
      role: parsed.role && VALID_ROLES.includes(parsed.role) ? parsed.role : null,
      review: parsed.review && typeof parsed.review === 'object' ? parsed.review : {},
      records: Array.isArray(parsed.records) ? parsed.records : [],
      fodWalks: Array.isArray(parsed.fodWalks) ? parsed.fodWalks.filter((d) => typeof d === 'string') : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: StoredProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function clearProgress(): StoredProgress {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_PROGRESS;
}
