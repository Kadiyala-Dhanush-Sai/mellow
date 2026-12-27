import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { MOOD_OPTIONS } from '../../data/phaseFeatures';
import type { EmotionHypothesis } from '../../types/mellow';

interface EmotionChipsProps {
  hypotheses: EmotionHypothesis[];
  activeEmotions: EmotionHypothesis[];
  possibleTrigger?: string | null;
  needsConfirmation?: boolean;
  onConfirm: (labels: string[]) => void;
  onDismiss: (label: string) => void;
  onCorrect: (labels: string[]) => void;
  disabled?: boolean;
}

const CERTAINTY_BADGE: Record<EmotionHypothesis['certainty'], string> = {
  uncertain: 'border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-subtle)]',
  possible: 'border-[var(--lavender)]/50 bg-[var(--lavender-soft)] text-[var(--text)]',
  user_confirmed: 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)]',
};

const CERTAINTY_TEXT: Record<EmotionHypothesis['certainty'], string> = {
  uncertain: 'uncertain',
  possible: 'possible',
  user_confirmed: 'confirmed by you',
};

export function EmotionChips({
  hypotheses,
  activeEmotions,
  possibleTrigger,
  needsConfirmation,
  onConfirm,
  onDismiss,
  onCorrect,
  disabled,
}: EmotionChipsProps) {
  const [correcting, setCorrecting] = useState(false);
  const [selectedCorrections, setSelectedCorrections] = useState<string[]>([]);
  const [customLabel, setCustomLabel] = useState('');

  const activeKeys = new Set(activeEmotions.map((e) => e.label.toLowerCase()));
  const unconfirmed = hypotheses.filter(
    (h) => h.certainty !== 'user_confirmed' && !activeKeys.has(h.label.toLowerCase()),
  );

  if (unconfirmed.length === 0 && !needsConfirmation) {
    return null;
  }

  const toggleCorrection = (label: string) => {
    setSelectedCorrections((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleSaveCorrection = () => {
    const next = [...selectedCorrections];
    const trimmed = customLabel.trim();
    if (trimmed && !next.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
      next.push(trimmed);
    }
    if (next.length > 0) {
      onCorrect(next);
    }
    setCorrecting(false);
    setSelectedCorrections([]);
    setCustomLabel('');
  };

  return (
    <div
      className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-soft)]/55 p-3 text-left"
      role="region"
      aria-label="Optional feeling confirmation"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--text-muted)]">
          Does any of this sound close?{' '}
          <span className="text-[var(--text-subtle)]">(Optional — only you know for sure.)</span>
        </p>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setCorrecting((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text)] disabled:opacity-50"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          <span>{correcting ? 'Cancel' : 'Correct'}</span>
        </button>
      </div>

      {!correcting && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {unconfirmed.map((item) => (
            <div
              key={item.label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${CERTAINTY_BADGE[item.certainty]}`}
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-[11px] text-[var(--text-subtle)]">
                ({CERTAINTY_TEXT[item.certainty]})
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onConfirm([item.label])}
                aria-label={`Confirm feeling ${item.label}`}
                className="ml-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-[var(--sage)] text-[var(--bg-elevated)] transition-opacity hover:opacity-85 disabled:opacity-40"
              >
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onDismiss(item.label)}
                aria-label={`Dismiss feeling ${item.label}`}
                className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)] disabled:opacity-40"
              >
                <X className="h-2.5 w-2.5" strokeWidth={2.5} />
              </button>
            </div>
          ))}
        </div>
      )}

      {possibleTrigger && !correcting && (
        <p className="mt-2 text-xs text-[var(--text-subtle)]">
          Possible context noted: <span className="text-[var(--text-muted)]">{possibleTrigger}</span>
        </p>
      )}

      {correcting && (
        <div className="mt-2.5 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {MOOD_OPTIONS.map((opt) => {
              const active = selectedCorrections.includes(opt.label);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleCorrection(opt.label)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Or name it in your own words…"
              maxLength={48}
              className="min-w-[180px] flex-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--sage)] focus:outline-none"
            />
            <button
              type="button"
              disabled={selectedCorrections.length === 0 && !customLabel.trim()}
              onClick={handleSaveCorrection}
              className="cursor-pointer rounded-full bg-[var(--text)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Save correction
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
