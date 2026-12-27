import { ArrowUpRight, Check, Clock, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { resolveTrustedActivity } from '../../data/activityRegistry';
import { useMellowStore } from '../../store/useMellowStore';
import type { ActivityFeedbackValue, ActivityRecommendation } from '../../types/mellow';

interface ActivityRecommendationListProps {
  recommendations: ActivityRecommendation[];
  declinedIds: Set<string>;
  acceptedIds: Set<string>;
  feedbackById: Record<string, ActivityFeedbackValue>;
  onAccept: (activityId: string) => void;
  onDecline: (activityId: string) => void;
  onFeedback: (activityId: string, feedback: ActivityFeedbackValue) => void;
  onRequestAnother: () => void;
  disabled?: boolean;
}

const FEEDBACK_OPTIONS: { value: ActivityFeedbackValue; label: string }[] = [
  { value: 'helped_little', label: 'Helped a little' },
  { value: 'helped_lot', label: 'Helped a lot' },
  { value: 'didnt_help', label: "Didn't help" },
  { value: 'prefer_not_to_answer', label: 'Prefer not to answer' },
];

export function ActivityRecommendationList({
  recommendations,
  declinedIds,
  acceptedIds,
  feedbackById,
  onAccept,
  onDecline,
  onFeedback,
  onRequestAnother,
  disabled,
}: ActivityRecommendationListProps) {
  const { openView } = useMellowStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Strictly resolve against the frontend trusted registry — reject unknown IDs
  const trustedRecs = recommendations
    .map((rec) => ({ rec, entry: resolveTrustedActivity(rec.activity_id) }))
    .filter((item): item is { rec: ActivityRecommendation; entry: NonNullable<ReturnType<typeof resolveTrustedActivity>> } => item.entry !== null);

  if (trustedRecs.length === 0) return null;

  return (
    <div
      className="mt-3 space-y-2.5 text-left"
      role="region"
      aria-label="Optional activity suggestions"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[var(--text-subtle)] uppercase">
          <Sparkles className="h-3 w-3 text-[var(--sage)]" aria-hidden="true" />
          <span>Optional suggestion — your choice</span>
        </p>
      </div>

      {trustedRecs.map(({ rec, entry }) => {
        const isDeclined = declinedIds.has(rec.activity_id);
        const isAccepted = acceptedIds.has(rec.activity_id);
        const isUpcoming = entry.availability === 'coming_phase_5' || entry.availability === 'coming_phase_6';
        const isLaunchableSpace = entry.availability === 'available' && entry.destination !== 'companion';
        const isExpanded = expandedId === rec.activity_id && isAccepted && !isUpcoming;
        const givenFeedback = feedbackById[rec.activity_id];

        if (isDeclined) {
          return (
            <div
              key={rec.activity_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-soft)]/50 px-3.5 py-2.5 text-xs text-[var(--text-subtle)]"
            >
              <span>Skipped “{rec.title}” — we won&apos;t suggest it again in this session.</span>
              <button
                type="button"
                disabled={disabled}
                onClick={onRequestAnother}
                className="cursor-pointer rounded-full px-2.5 py-1 font-medium text-[var(--text-muted)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--text)]"
              >
                Choose another option
              </button>
            </div>
          );
        }

        return (
          <div
            key={rec.activity_id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--text)]">{rec.title}</p>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isUpcoming
                        ? 'bg-[var(--bg-soft)] text-[var(--text-subtle)]'
                        : 'bg-[var(--sage-soft)] text-[var(--sage)]'
                    }`}
                  >
                    {entry.availabilityLabel}
                  </span>
                  {rec.is_demo && (
                    <span className="inline-flex items-center rounded-full bg-[var(--lavender-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--text)]">
                      Demo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {rec.description}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-subtle)]">{rec.reason}</p>
              </div>
              {rec.duration_minutes && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-soft)] px-2.5 py-1 text-[11px] text-[var(--text-subtle)]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {rec.duration_minutes} min
                </span>
              )}
            </div>

            {/* Consent-before-launch controls */}
            {!isAccepted && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {isUpcoming ? (
                  <span className="rounded-full border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-1 text-xs text-[var(--text-subtle)]">
                    Interactive view {entry.availabilityLabel.toLowerCase()}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onAccept(rec.activity_id);
                      if (isLaunchableSpace && (entry.destination === 'music' || entry.destination === 'calm' || entry.destination === 'games' || entry.destination === 'journal')) {
                        openView(entry.destination);
                      } else {
                        setExpandedId(rec.activity_id);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    {isLaunchableSpace ? (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{isLaunchableSpace ? 'Open activity' : 'Start activity'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onDecline(rec.activity_id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-40"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>No thanks</span>
                </button>
              </div>
            )}

            {/* Simple guidance steps shown ONLY after explicit consent */}
            {isAccepted && entry.guidanceSteps && (
              <div className="mt-3 rounded-xl border border-[var(--sage)]/40 bg-[var(--sage-soft)]/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text)]">
                    Gentle steps (stop anytime)
                  </p>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : rec.activity_id)}
                    className="cursor-pointer text-[11px] font-medium text-[var(--text-muted)] underline underline-offset-2"
                  >
                    {isExpanded ? 'Hide' : 'Show'}
                  </button>
                </div>
                {isExpanded && (
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[var(--text-muted)]">
                    {entry.guidanceSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}

                {/* Optional explicit feedback (no scores, no streaks, no pressure) */}
                <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                  {givenFeedback ? (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Thank you — noted as{' '}
                      <span className="font-medium text-[var(--text)]">
                        {FEEDBACK_OPTIONS.find((o) => o.value === givenFeedback)?.label}
                      </span>{' '}
                      for this session.
                    </p>
                  ) : (
                    <>
                      <p className="text-[11px] text-[var(--text-subtle)]">
                        Optional feedback — did this help?
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {FEEDBACK_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={disabled}
                            onClick={() => onFeedback(rec.activity_id, opt.value)}
                            className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--sage)] hover:text-[var(--text)] disabled:opacity-40"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
