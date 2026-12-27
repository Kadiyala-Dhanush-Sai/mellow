import { Phone, ExternalLink, HeartHandshake, ShieldAlert } from 'lucide-react';
import type { SupportResource } from '../../types/mellow';

interface SupportResourceCardProps {
  resources: SupportResource[];
  isUrgent: boolean;
}

export function SupportResourceCard({ resources, isUrgent }: SupportResourceCardProps) {
  if (resources.length === 0) return null;

  const emergency = resources.filter((r) => r.contact.trim() === '112');
  const emotionalSupport = resources.filter((r) => r.contact.trim() !== '112');

  return (
    <div
      role="region"
      aria-label={isUrgent ? 'Immediate human support resources' : 'Optional support resources'}
      className={`mt-3 rounded-2xl border p-4 text-left ${
        isUrgent
          ? 'border-[var(--peach)] bg-[var(--peach-soft)]/75'
          : 'border-[var(--sage)]/50 bg-[var(--sage-soft)]/60'
      }`}
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
        {isUrgent ? (
          <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--peach)]" aria-hidden="true" />
        ) : (
          <HeartHandshake className="h-4 w-4 shrink-0 text-[var(--sage)]" aria-hidden="true" />
        )}
        <span>
          {isUrgent
            ? 'You don’t have to carry this alone — verified support'
            : 'Optional human support'}
        </span>
      </div>

      {emergency.length > 0 && (
        <div className="mt-3 rounded-xl border border-[var(--peach)]/50 bg-[var(--bg-elevated)]/90 p-3">
          <p className="text-[11px] font-semibold tracking-wide text-[var(--peach)] uppercase">
            Emergency assistance
          </p>
          {emergency.map((res) => (
            <div key={res.name} className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">{res.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{res.description}</p>
              </div>
              <a
                href={`tel:${res.contact}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--peach)] px-3 py-1.5 text-xs font-semibold text-white no-underline transition-opacity hover:opacity-90"
              >
                <Phone className="h-3 w-3" aria-hidden="true" />
                <span>Call {res.contact}</span>
              </a>
            </div>
          ))}
        </div>
      )}

      {emotionalSupport.length > 0 && (
        <div className="mt-2.5 space-y-2">
          <p className="text-[11px] font-semibold tracking-wide text-[var(--text-subtle)] uppercase">
            Free &amp; confidential support lines
          </p>
          {emotionalSupport.map((res) => {
            const isUrl = res.contact.startsWith('http');
            return (
              <div
                key={res.name}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--text)]">{res.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{res.availability}</p>
                  </div>
                  {isUrl ? (
                    <a
                      href={res.contact}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-medium text-[var(--text)] no-underline hover:border-[var(--sage)]"
                    >
                      <span>Directory</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--text)]">
                      <Phone className="h-3 w-3 text-[var(--sage)]" aria-hidden="true" />
                      {res.contact}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
