import { RotateCcw } from 'lucide-react';
import { useState } from 'react';

interface ToneTile {
  key: string;
  label: string;
  symbol: string;
  color: string;
}

const PALETTE: ToneTile[] = [
  { key: 'sage', label: 'Sage', symbol: '●', color: 'var(--sage-soft)' },
  { key: 'lavender', label: 'Lavender', symbol: '◆', color: 'var(--lavender-soft)' },
  { key: 'peach', label: 'Peach', symbol: '▲', color: 'var(--peach-soft)' },
  { key: 'stone', label: 'Stone', symbol: '■', color: 'var(--bg-soft)' },
];

interface TileItem {
  id: number;
  tone: ToneTile;
  matched: boolean;
}

function buildTiles(pairCount: number): TileItem[] {
  const chosen = PALETTE.slice(0, pairCount);
  const items = chosen.flatMap((tone, idx) => [
    { id: idx * 2, tone, matched: false },
    { id: idx * 2 + 1, tone, matched: false },
  ]);
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function ColorMatchGame() {
  const [pairs, setPairs] = useState(3);
  const [tiles, setTiles] = useState<TileItem[]>(() => buildTiles(3));
  const [pickedId, setPickedId] = useState<number | null>(null);

  const handlePick = (tile: TileItem) => {
    if (tile.matched) return;
    if (pickedId === null) {
      setPickedId(tile.id);
      return;
    }
    if (pickedId === tile.id) {
      setPickedId(null);
      return;
    }
    const first = tiles.find((t) => t.id === pickedId);
    if (first && first.tone.key === tile.tone.key) {
      setTiles((prev) =>
        prev.map((t) =>
          t.id === first.id || t.id === tile.id ? { ...t, matched: true } : t,
        ),
      );
    }
    setPickedId(null);
  };

  const reset = (nextPairs = pairs) => {
    setPairs(nextPairs);
    setTiles(buildTiles(nextPairs));
    setPickedId(null);
  };

  const done = tiles.every((t) => t.matched);

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Match pairs by colour, symbol, or label. Untimed and unhurried.
      </p>
      <div className="mt-3 flex gap-1.5 text-xs">
        {[3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => reset(n)}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              pairs === n
                ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
            }`}
          >
            {n} pairs
          </button>
        ))}
      </div>
      <div className="mt-4 grid w-full max-w-md grid-cols-3 gap-2.5 sm:grid-cols-4">
        {tiles.map((tile) => {
          const isPicked = pickedId === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              disabled={tile.matched}
              onClick={() => handlePick(tile)}
              aria-pressed={isPicked}
              className={`flex h-20 cursor-pointer flex-col items-center justify-center rounded-2xl border text-xs font-medium transition-all ${
                tile.matched
                  ? 'border-[var(--sage)]/40 opacity-35'
                  : isPicked
                    ? 'scale-[1.03] border-[var(--text)] ring-2 ring-[var(--sage-ring)]'
                    : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]'
              }`}
              style={{ background: tile.tone.color, color: 'var(--text)' }}
            >
              <span className="text-lg" aria-hidden="true">{tile.tone.symbol}</span>
              <span className="mt-0.5 text-[11px]">{tile.tone.label}</span>
            </button>
          );
        })}
      </div>
      {done && (
        <p className="mt-3 text-xs text-[var(--sage)]">Every pair gently matched.</p>
      )}
      <button
        type="button"
        onClick={() => reset(pairs)}
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Shuffle</span>
      </button>
    </div>
  );
}
