import { Info } from 'lucide-react';

export function AiDisclosureFooter() {
  return (
    <footer className="mx-auto mt-12 max-w-5xl border-t border-[var(--border)] px-4 pt-6 pb-24 text-center sm:px-6 md:pb-10">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-xs leading-relaxed text-[var(--text-subtle)]">
        <p className="inline-flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Mellow is an AI wellness prototype — not a therapist or medical service.</span>
        </p>
        <p>
          Development preview for fictional scenarios and consenting adult
          testers. It does not diagnose conditions, monitor your camera or
          microphone, or replace trusted human relationships and professional
          care.
        </p>
      </div>
    </footer>
  );
}
