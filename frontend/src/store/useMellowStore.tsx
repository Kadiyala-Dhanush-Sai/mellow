import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearRuntimeAccessCode, deleteSession } from '../api/mellowApi';
import type {
  AnimationIntensity,
  AppView,
  MoodId,
  SanctuaryFeature,
  SessionMode,
  ThemeMode,
} from '../types/mellow';
import { usePrefersReducedMotion } from '../hooks/useReducedMotionPref';

export interface ActiveSessionInfo {
  sessionId: string;
  sessionToken: string;
  mode?: SessionMode;
  isDemo?: boolean;
}

const REQUIRE_ACCESS_GATE_BY_DEFAULT = Boolean(
  (import.meta.env.VITE_API_BASE_URL ?? '').trim(),
);

interface MellowState {
  theme: ThemeMode;
  toggleTheme: () => void;
  animationIntensity: AnimationIntensity;
  effectiveMotion: AnimationIntensity;
  setAnimationIntensity: (mode: AnimationIntensity) => void;
  activeView: AppView;
  openView: (view: AppView) => void;
  openHome: () => void;
  openCompanion: () => void;
  selectedMoods: MoodId[];
  toggleMood: (id: MoodId) => void;
  clearMoods: () => void;
  moodSkipped: boolean;
  skipMoodCheckIn: () => void;
  resetCheckIn: () => void;
  activePreview: SanctuaryFeature | null;
  openFeaturePreview: (feature: SanctuaryFeature) => void;
  closeFeaturePreview: () => void;
  activeSession: ActiveSessionInfo | null;
  setActiveSession: (session: ActiveSessionInfo | null) => void;
  accessLocked: boolean;
  unlockWithSession: (session: ActiveSessionInfo) => void;
  requireUnlock: () => void;
  lockMellow: () => Promise<void>;
}

const MellowContext = createContext<MellowState | null>(null);

const THEME_STORAGE_KEY = 'mellow.theme.v1';
const MOTION_STORAGE_KEY = 'mellow.motion.v1';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  return 'light';
}

function readInitialMotion(): AnimationIntensity {
  if (typeof window === 'undefined') return 'gentle';
  try {
    const saved = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'full' || saved === 'gentle' || saved === 'reduced') return saved;
  } catch {
    // Ignore storage access errors.
  }
  return 'gentle';
}

export function MellowProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [animationIntensity, setAnimationIntensityState] =
    useState<AnimationIntensity>(readInitialMotion);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedMoods, setSelectedMoods] = useState<MoodId[]>([]);
  const [moodSkipped, setMoodSkipped] = useState(false);
  const [activePreview, setActivePreview] = useState<SanctuaryFeature | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSessionInfo | null>(null);
  const [accessLocked, setAccessLocked] = useState<boolean>(REQUIRE_ACCESS_GATE_BY_DEFAULT);

  const effectiveMotion: AnimationIntensity = prefersReducedMotion
    ? 'reduced'
    : animationIntensity;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', effectiveMotion);
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, animationIntensity);
    } catch {
      // Ignore storage errors.
    }
  }, [animationIntensity, effectiveMotion]);

  const value = useMemo<MellowState>(
    () => ({
      theme,
      toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
      animationIntensity,
      effectiveMotion,
      setAnimationIntensity: setAnimationIntensityState,
      activeView,
      openView: (view: AppView) => {
        setActivePreview(null);
        setActiveView(view);
      },
      openHome: () => {
        setActivePreview(null);
        setActiveView('home');
      },
      openCompanion: () => {
        setActivePreview(null);
        setActiveView('companion');
      },
      selectedMoods,
      toggleMood: (id: MoodId) => {
        setMoodSkipped(false);
        setSelectedMoods((prev) =>
          prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
      },
      clearMoods: () => setSelectedMoods([]),
      moodSkipped,
      skipMoodCheckIn: () => {
        setSelectedMoods([]);
        setMoodSkipped(true);
      },
      resetCheckIn: () => {
        setSelectedMoods([]);
        setMoodSkipped(false);
      },
      activePreview,
      openFeaturePreview: (feature: SanctuaryFeature) => {
        if (feature.available && (feature.id === 'companion' || feature.id === 'music' || feature.id === 'calm' || feature.id === 'games' || feature.id === 'journal')) {
          setActivePreview(null);
          setActiveView(feature.id);
          return;
        }
        setActivePreview(feature);
      },
      closeFeaturePreview: () => setActivePreview(null),
      activeSession,
      setActiveSession,
      accessLocked,
      unlockWithSession: (session: ActiveSessionInfo) => {
        setActiveSession(session);
        setAccessLocked(false);
      },
      requireUnlock: () => {
        clearRuntimeAccessCode();
        setActiveSession(null);
        setAccessLocked(true);
      },
      lockMellow: async () => {
        const current = activeSession;
        if (current) {
          await deleteSession({
            sessionId: current.sessionId,
            sessionToken: current.sessionToken,
          }).catch(() => {
            // Clear local credentials even if server session already expired
          });
        }
        clearRuntimeAccessCode();
        setActiveSession(null);
        setActiveView('home');
        setSelectedMoods([]);
        setMoodSkipped(false);
        setAccessLocked(true);
      },
    }),
    [theme, animationIntensity, effectiveMotion, activeView, selectedMoods, moodSkipped, activePreview, activeSession, accessLocked],
  );

  return <MellowContext.Provider value={value}>{children}</MellowContext.Provider>;
}

export function useMellowStore(): MellowState {
  const ctx = useContext(MellowContext);
  if (!ctx) {
    throw new Error('useMellowStore must be used inside MellowProvider');
  }
  return ctx;
}
