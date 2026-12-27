import { AnimatePresence, motion } from 'framer-motion';
import {
  BatteryLow,
  Check,
  CloudRain,
  Compass,
  Flame,
  HelpCircle,
  MessageCircleHeart,
  Moon,
  RotateCcw,
  Sun,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { MOOD_OPTIONS } from '../../data/phaseFeatures';
import { useMellowStore } from '../../store/useMellowStore';
import type { MoodId, MoodTone } from '../../types/mellow';

const MOOD_ICONS: Record<MoodId, typeof Sun> = {
  happy: Sun,
  calm: Wind,
  sad: CloudRain,
  angry: Flame,
  anxious: Waves,
  lonely: Moon,
  stressed: Zap,
  confused: Compass,
  emotionally_exhausted: BatteryLow,
  unsure: HelpCircle,
};

const TONE_CLASSES: Record<
  MoodTone,
  { selected: string; badge: string; iconIdle: string; ring: string; hover: string }
> = {
  sage: {
    selected:
      'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)] ring-2 ring-[var(--sage-ring)]',
    badge: 'bg-[var(--sage)] text-[var(--bg-elevated)]',
    iconIdle: 'bg-[var(--sage-soft)] text-[var(--sage)]',
    ring: 'var(--sage-ring)',
    hover: 'hover:border-[var(--sage)]/60',
  },
  lavender: {
    selected:
      'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)] ring-2 ring-[var(--lavender-ring)]',
    badge: 'bg-[var(--lavender)] text-[var(--bg-elevated)]',
    iconIdle: 'bg-[var(--lavender-soft)] text-[var(--lavender)]',
    ring: 'var(--lavender-ring)',
    hover: 'hover:border-[var(--lavender)]/60',
  },
  peach: {
    selected:
      'border-[var(--peach)] bg-[var(--peach-soft)] text-[var(--text)] ring-2 ring-[var(--peach-ring)]',
    badge: 'bg-[var(--peach)] text-[var(--bg-elevated)]',
    iconIdle: 'bg-[var(--peach-soft)] text-[var(--peach)]',
    ring: 'var(--peach-ring)',
    hover: 'hover:border-[var(--peach)]/60',
  },
};

export function MoodSelector() {
  const {
    selectedMoods,
    toggleMood,
    moodSkipped,
    skipMoodCheckIn,
    resetCheckIn,
    openCompanion,
    effectiveMotion,
  } = useMellowStore();

  const selectedLabels = MOOD_OPTIONS.filter((m) =>
    selectedMoods.includes(m.id),
  ).map((m) => m.label);

  const shouldAnimate = effectiveMotion !== 'reduced';

  return (
    <section
      aria-labelledby="mood-heading"
      className="mx-auto w-full max-w-2xl text-center"
    >
      <div className="mb-3.5">
        <h2
          id="mood-heading"
          className="font-display text-xl font-normal tracking-tight text-[var(--text)] sm:text-[1.6rem]"
        >
          How are you feeling today?
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Choose as many as fit right now, or skip without naming anything.
        </p>
      </div>

      <div
        role="group"
        aria-label="Select one or more feelings"
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
      >
        {MOOD_OPTIONS.map((mood) => {
          const isSelected = selectedMoods.includes(mood.id);
          const tone = TONE_CLASSES[mood.tone];
          const Icon = MOOD_ICONS[mood.id];

          return (
            <motion.button
              key={mood.id}
              type="button"
              onClick={() => toggleMood(mood.id)}
              aria-pressed={isSelected}
              title={mood.shortNote}
              whileHover={shouldAnimate ? { y: -2, scale: 1.015 } : undefined}
              whileTap={shouldAnimate ? { scale: 0.96 } : undefined}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              className={`group inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition-colors duration-200 ${
                isSelected
                  ? `${tone.selected} font-semibold`
                  : `border-[var(--border)] bg-[var(--bg-elevated)] font-medium text-[var(--text-muted)] ${tone.hover} hover:text-[var(--text)]`
              }`}
              style={{
                boxShadow: isSelected
                  ? `0 6px 18px -10px ${tone.ring}, var(--shadow-pill)`
                  : 'none',
              }}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors duration-200 ${
                  isSelected ? tone.badge : tone.iconIdle
                }`}
                aria-hidden="true"
              >
                {isSelected ? (
                  <motion.span
                    key="check"
                    initial={shouldAnimate ? { scale: 0.5, opacity: 0 } : false}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                    className="flex items-center justify-center"
                  >
                    <Check className="h-3 w-3" strokeWidth={2.8} />
                  </motion.span>
                ) : (
                  <Icon
                    className="h-3 w-3 transition-transform duration-200 group-hover:scale-110"
                    strokeWidth={2}
                  />
                )}
              </span>
              <span>{mood.label}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-4 text-xs">
        <button
          type="button"
          onClick={skipMoodCheckIn}
          className="cursor-pointer rounded-full px-3 py-1.5 font-medium text-[var(--text-subtle)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text)]"
        >
          Skip mood selection for now
        </button>

        {(selectedMoods.length > 0 || moodSkipped) && (
          <button
            type="button"
            onClick={resetCheckIn}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {selectedMoods.length > 0 && (
          <motion.div
            key="selected-note"
            initial={shouldAnimate ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldAnimate ? { opacity: 0, y: -4 } : undefined}
            transition={{ duration: 0.25 }}
            role="status"
            aria-live="polite"
            className="mx-auto mt-4 max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3.5 text-sm leading-relaxed text-[var(--text-muted)]"
            style={{ boxShadow: 'var(--shadow-soft)' }}
          >
            <p>
              You noted{' '}
              <span className="font-semibold text-[var(--text)]">
                {selectedLabels.join(', ')}
              </span>
              . Everything you selected is held only in your current browser
              session and can be changed anytime.
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-subtle)]">
              You don&apos;t have to fix or force a different mood here. Shared moods are
              treated only as your own check-in — never a medical assessment.
            </p>
            <div className="mt-3">
              <button
                type="button"
                onClick={openCompanion}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
              >
                <MessageCircleHeart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Let&apos;s talk</span>
              </button>
            </div>
          </motion.div>
        )}

        {moodSkipped && (
          <motion.div
            key="skipped-note"
            initial={shouldAnimate ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldAnimate ? { opacity: 0, y: -4 } : undefined}
            transition={{ duration: 0.25 }}
            role="status"
            aria-live="polite"
            className="mx-auto mt-4 max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3.5 text-sm text-[var(--text-muted)]"
            style={{ boxShadow: 'var(--shadow-soft)' }}
          >
            <p>
              Skipped for now — that is completely welcome. You are free to just
              sit here quietly or start a conversation anytime.
            </p>
            <div className="mt-3">
              <button
                type="button"
                onClick={openCompanion}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--sage)]"
              >
                <MessageCircleHeart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Companion</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
