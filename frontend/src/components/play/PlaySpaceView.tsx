import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useMellowStore } from '../../store/useMellowStore';
import { BubblePopGame } from './BubblePopGame';
import { ColorMatchGame } from './ColorMatchGame';
import { DrawingCanvasGame } from './DrawingCanvasGame';
import { MemoryCardsGame } from './MemoryCardsGame';
import { PatternCanvasGame } from './PatternCanvasGame';
import { SlidingPuzzleGame } from './SlidingPuzzleGame';
import { VirtualGardenGame } from './VirtualGardenGame';

type GameId = 'bubble' | 'color' | 'memory' | 'draw' | 'garden' | 'puzzle' | 'pattern';

const GAMES: { id: GameId; label: string; subtitle: string }[] = [
  { id: 'bubble', label: 'Bubble popping', subtitle: 'Soft pastel taps' },
  { id: 'color', label: 'Colour matching', subtitle: 'Accessible symbols' },
  { id: 'memory', label: 'Memory cards', subtitle: 'Botanical pairs' },
  { id: 'draw', label: 'Free drawing', subtitle: 'Local canvas' },
  { id: 'garden', label: 'Virtual garden', subtitle: 'No plant death' },
  { id: 'puzzle', label: 'Simple puzzle', subtitle: 'Guaranteed solvable' },
  { id: 'pattern', label: 'Pattern maker', subtitle: 'Symmetrical art' },
];

export default function PlaySpaceView() {
  const { openHome, openCompanion } = useMellowStore();
  const [activeGame, setActiveGame] = useState<GameId>('bubble');

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-5 pb-28 sm:px-6 md:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-normal text-[var(--text)] sm:text-3xl">
              Play Space
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Seven non-competitive mini-games — zero scores, streaks, timers, or ads.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCompanion}
          className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Back to Companion
        </button>
      </div>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Choose a gentle mini-game"
      >
        {GAMES.map((g) => (
          <button
            key={g.id}
            role="tab"
            type="button"
            aria-selected={activeGame === g.id}
            onClick={() => setActiveGame(g.id)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeGame === g.id
                ? 'border-[var(--peach)] bg-[var(--peach-soft)] text-[var(--text)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div
        className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <h2 className="font-display mb-1 text-center text-xl font-normal text-[var(--text)]">
          {GAMES.find((g) => g.id === activeGame)?.label}
        </h2>
        {activeGame === 'bubble' && <BubblePopGame />}
        {activeGame === 'color' && <ColorMatchGame />}
        {activeGame === 'memory' && <MemoryCardsGame />}
        {activeGame === 'draw' && <DrawingCanvasGame />}
        {activeGame === 'garden' && <VirtualGardenGame />}
        {activeGame === 'puzzle' && <SlidingPuzzleGame />}
        {activeGame === 'pattern' && <PatternCanvasGame />}
      </div>
    </div>
  );
}
