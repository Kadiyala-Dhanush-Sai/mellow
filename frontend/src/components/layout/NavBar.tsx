import { Moon, Sparkles, Sun, BookOpen, MessageCircleHeart, Music2, Shapes, Wind, Home } from 'lucide-react';
import { SANCTUARY_FEATURES } from '../../data/phaseFeatures';
import { useMellowStore } from '../../store/useMellowStore';
import type { AnimationIntensity, SanctuarySectionId } from '../../types/mellow';

const MOTION_CYCLE: AnimationIntensity[] = ['gentle', 'full', 'reduced'];
const MOTION_LABELS: Record<AnimationIntensity, string> = {
  full: 'Full motion',
  gentle: 'Gentle motion',
  reduced: 'Reduced motion',
};

const DOCK_ICONS: Record<SanctuarySectionId, typeof Home> = {
  home: Home,
  companion: MessageCircleHeart,
  music: Music2,
  calm: Wind,
  games: Shapes,
  journal: BookOpen,
};

export function NavBar() {
  const {
    theme,
    toggleTheme,
    animationIntensity,
    effectiveMotion,
    setAnimationIntensity,
    openFeaturePreview,
  } = useMellowStore();

  const handleCycleMotion = () => {
    const idx = MOTION_CYCLE.indexOf(animationIntensity);
    setAnimationIntensity(MOTION_CYCLE[(idx + 1) % MOTION_CYCLE.length]);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-[var(--text)] no-underline"
            aria-label="Mellow home"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{
                background:
                  'linear-gradient(135deg, var(--orb-a), var(--orb-b), var(--orb-c))',
              }}
              aria-hidden="true"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--bg-elevated)]/90" />
            </span>
            <span className="font-display text-xl font-normal tracking-tight">
              Mellow
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {SANCTUARY_FEATURES.map((feature) => (
              <button
                key={feature.id}
                type="button"
                onClick={() => openFeaturePreview(feature)}
                className="cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-soft)] hover:text-[var(--text)]"
                title={`${feature.title} — ${feature.phaseLabel}`}
              >
                {feature.shortLabel}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCycleMotion}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              aria-label={`Animation intensity: ${MOTION_LABELS[effectiveMotion]}. Click to change.`}
              title="Toggle animation intensity"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {MOTION_LABELS[effectiveMotion]}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom sanctuary dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-3 bottom-3 left-3 z-30 flex items-center justify-around rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/95 px-2 py-2 backdrop-blur-md md:hidden"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <a
          href="#top"
          className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[var(--text)]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span className="text-[10px] font-medium">Home</span>
        </a>
        {SANCTUARY_FEATURES.map((feature) => {
          const Icon = DOCK_ICONS[feature.id];
          return (
            <button
              key={feature.id}
              type="button"
              onClick={() => openFeaturePreview(feature)}
              className="flex cursor-pointer flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[var(--text-subtle)] transition-colors hover:text-[var(--text)]"
              aria-label={`${feature.title} (${feature.phaseLabel})`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="text-[10px] font-medium">{feature.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
