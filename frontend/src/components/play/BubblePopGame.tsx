import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface Bubble {
  id: number;
  x: number;
  y: number;
  size: number;
  tone: string;
  popped: boolean;
}

const TONES = ['var(--sage-soft)', 'var(--lavender-soft)', 'var(--peach-soft)'];

function makeBubbles(seed = 0): Bubble[] {
  return Array.from({ length: 14 }, (_, i) => ({
    id: seed * 100 + i,
    x: 10 + ((i * 23 + seed * 13) % 78),
    y: 12 + ((i * 31 + seed * 7) % 68),
    size: 46 + ((i * 11) % 34),
    tone: TONES[i % TONES.length],
    popped: false,
  }));
}

export function BubblePopGame() {
  const [bubbles, setBubbles] = useState<Bubble[]>(() => makeBubbles(1));
  const [seed, setSeed] = useState(2);

  const popBubble = (id: number) => {
    setBubbles((prev) => prev.map((b) => (b.id === id ? { ...b, popped: true } : b)));
  };

  const allPopped = bubbles.every((b) => b.popped);

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Tap, click, or press Enter on any bubble. Endless, unhurried, and zero scores.
      </p>
      <div
        className="relative mt-4 h-72 w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg)]"
        role="region"
        aria-label="Bubble popping canvas"
      >
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            disabled={b.popped}
            onClick={() => popBubble(b.id)}
            aria-label={b.popped ? 'Popped bubble' : 'Pop soft bubble'}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-[var(--border-strong)] transition-all duration-300"
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              background: b.tone,
              opacity: b.popped ? 0 : 0.9,
              transform: b.popped ? 'translate(-50%, -50%) scale(1.3)' : 'translate(-50%, -50%) scale(1)',
              pointerEvents: b.popped ? 'none' : 'auto',
            }}
          />
        ))}
        {allPopped && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-[var(--text-muted)]">All calm — ready for a fresh bunch?</p>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setBubbles(makeBubbles(seed));
          setSeed((s) => s + 1);
        }}
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Fresh bubbles</span>
      </button>
    </div>
  );
}
