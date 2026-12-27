import { AnimatePresence, motion } from 'framer-motion';
import { Clock, X } from 'lucide-react';
import { useEffect } from 'react';
import { useMellowStore } from '../../store/useMellowStore';

export function PhasePreviewSheet() {
  const { activePreview, closeFeaturePreview, effectiveMotion } = useMellowStore();
  const shouldAnimate = effectiveMotion !== 'reduced';

  useEffect(() => {
    if (!activePreview) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeFeaturePreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePreview, closeFeaturePreview]);

  return (
    <AnimatePresence>
      {activePreview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-dialog-title"
        >
          <motion.div
            initial={shouldAnimate ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={shouldAnimate ? { opacity: 0 } : undefined}
            className="fixed inset-0 bg-black/30 backdrop-blur-[2px]"
            onClick={closeFeaturePreview}
          />

          <motion.div
            initial={shouldAnimate ? { opacity: 0, y: 18, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldAnimate ? { opacity: 0, y: 12, scale: 0.98 } : undefined}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-left"
            style={{ boxShadow: 'var(--shadow-soft)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-medium text-[var(--text-subtle)]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {activePreview.phaseLabel}
                </span>
                <h2
                  id="preview-dialog-title"
                  className="font-display mt-3 text-2xl font-normal text-[var(--text)]"
                >
                  {activePreview.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeFeaturePreview}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--bg-soft)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              {activePreview.description} This space is intentionally paused as
              a preview during Phase 1 so nothing appears falsely interactive.
            </p>

            <div className="mt-5 rounded-2xl bg-[var(--bg-soft)]/70 p-4">
              <p className="text-xs font-semibold tracking-wide text-[var(--text)] uppercase">
                Planned for this space
              </p>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {activePreview.plannedHighlights.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sage)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={closeFeaturePreview}
              className="mt-5 w-full cursor-pointer rounded-full bg-[var(--text)] px-4 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              Return to home
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
