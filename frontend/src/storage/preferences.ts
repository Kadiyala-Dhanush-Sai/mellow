import type { LanguagePreference, SupportIntent } from '../types/mellow';

export interface MellowPreferences {
  language: LanguagePreference;
  musicLanguages: string[];
  favouriteGenres: string[];
  preferredActivities: string[];
  favouriteGames: string[];
  themePreference: 'light' | 'dark' | 'system';
  soundEffectsEnabled: boolean;
  defaultVolume: number;
  supportStyle: SupportIntent | 'ask';
}

export const DEFAULT_PREFERENCES: MellowPreferences = {
  language: 'auto',
  musicLanguages: ['Telugu', 'Hindi', 'English'],
  favouriteGenres: ['Acoustic', 'Instrumental'],
  preferredActivities: ['Guided breathing', '5–4–3–2–1 grounding'],
  favouriteGames: ['Bubble popping', 'Virtual garden'],
  themePreference: 'system',
  soundEffectsEnabled: true,
  defaultVolume: 0.6,
  supportStyle: 'ask',
};

export const PREFERENCES_STORAGE_KEY = 'mellow.preferences.v1';

export function loadPreferences(): MellowPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<MellowPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      defaultVolume:
        typeof parsed.defaultVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.defaultVolume))
          : DEFAULT_PREFERENCES.defaultVolume,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: MellowPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function resetPreferences(): MellowPreferences {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return DEFAULT_PREFERENCES;
}

export function clearAllMellowLocalData(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('mellow.')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
