export interface StoredProgress {
  completedMissions: Record<string, { score: number; completedAt: string }>;
  bestQuizScore: number | null;
  totalQuizAttempts: number;
  soundEnabled: boolean;
  lightingMode: 'day' | 'golden';
}

const STORAGE_KEY = 'tivat_apron_3d_progress_v1';

const DEFAULT_PROGRESS: StoredProgress = {
  completedMissions: {},
  bestQuizScore: null,
  totalQuizAttempts: 0,
  soundEnabled: true,
  lightingMode: 'day',
};

export function loadProgress(): StoredProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      completedMissions: parsed.completedMissions ?? {},
      bestQuizScore: typeof parsed.bestQuizScore === 'number' ? parsed.bestQuizScore : null,
      totalQuizAttempts: typeof parsed.totalQuizAttempts === 'number' ? parsed.totalQuizAttempts : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      lightingMode: parsed.lightingMode === 'golden' ? 'golden' : 'day',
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
