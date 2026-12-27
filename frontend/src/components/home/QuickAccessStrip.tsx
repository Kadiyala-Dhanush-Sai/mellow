import {
  BookOpen,
  MessageCircleHeart,
  Music2,
  Shapes,
  Wind,
  ArrowUpRight,
} from 'lucide-react';
import { SANCTUARY_FEATURES } from '../../data/phaseFeatures';
import { useMellowStore } from '../../store/useMellowStore';
import type { MoodTone, SanctuarySectionId } from '../../types/mellow';

const ICON_MAP: Record<SanctuarySectionId, typeof MessageCircleHeart> = {
  home: Wind,
  companion: MessageCircleHeart,
  music: Music2,
  calm: Wind,
  games: Shapes,
  journal: BookOpen,
};

const ICON_BG: Record<MoodTone, string> = {
  sage: 'bg-[var(--sage-soft)] text-[var(--sage)]',
  lavender: 'bg-[var(--lavender-soft)] text-[var(--lavender)]',
  peach: 'bg-[var(--peach-soft)] text-[var(--peach)]',
};

export function QuickAccessStrip() {
  const { openFeaturePreview } = useMellowStore();

  return (
    <section
      aria-labelledby="explore-heading"
      className="mx-auto mt-10 w-full max-w-5xl sm:mt-12"
    >
      <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="explore-heading"
            className="font-display text-xl font-normal text-[var(--text)] sm:text-2xl"
          >
            Spaces inside Mellow
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Phase 1 builds the sanctuary home and design system. Features below
            are scheduled for upcoming phases.
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-subtle)]">
          Phase 1 Preview
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {SANCTUARY_FEATURES.map((feature) => {
          const Icon = ICON_MAP[feature.id];
          return (
            <button
              key={feature.id}
              type="button"
              onClick={() => openFeaturePreview(feature)}
              className="group flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-left transition-all duration-200 hover:border-[var(--border-strong)]"
              style={{ boxShadow: 'var(--shadow-soft)' }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${ICON_BG[feature.tone]}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--text-subtle)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text)]"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-[var(--text)]">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {feature.description}
                </p>
              </div>

              <div className="mt-4 pt-2">
                <span className="inline-flex items-center rounded-full bg-[var(--bg-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-subtle)]">
                  {feature.phaseLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
