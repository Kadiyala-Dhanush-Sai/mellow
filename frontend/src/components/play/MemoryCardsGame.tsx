import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';

interface Motif {
  id: string;
  label: string;
  symbol: string;
}

const MOTIFS: Motif[] = [
  { id: 'leaf', label: 'Leaf', symbol: '🌿' },
  { id: 'flower', label: 'Flower', symbol: '🌸' },
  { id: 'moon', label: 'Moon', symbol: '🌙' },
  { id: 'cloud', label: 'Cloud', symbol: '☁️' },
  { id: 'star', label: 'Star', symbol: '✨' },
  { id: 'wave', label: 'Wave', symbol: '🌊' },
];

interface CardItem {
  uid: number;
  motif: Motif;
  matched: boolean;
}

function makeDeck(pairs: number): CardItem[] {
  const chosen = MOTIFS.slice(0, pairs);
  const deck = chosen.flatMap((motif, i) => [
    { uid: i * 2, motif, matched: false },
    { uid: i * 2 + 1, motif, matched: false },
  ]);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function MemoryCardsGame() {
  const [pairs, setPairs] = useState(4);
  const [deck, setDeck] = useState<CardItem[]>(() => makeDeck(4));
  const [flipped, setFlipped] = useState<number[]>([]);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    const ca = deck.find((c) => c.uid === a);
    const cb = deck.find((c) => c.uid === b);
    if (ca && cb && ca.motif.id === cb.motif.id) {
      setDeck((prev) =>
        prev.map((c) => (c.uid === a || c.uid === b ? { ...c, matched: true } : c)),
      );
      setFlipped([]);
      return;
    }
    const timer = window.setTimeout(() => setFlipped([]), 700);
    return () => window.clearTimeout(timer);
  }, [flipped, deck]);

  const flip = (uid: number) => {
    if (flipped.length === 2 || flipped.includes(uid)) return;
    const card = deck.find((c) => c.uid === uid);
    if (!card || card.matched) return;
    setFlipped((prev) => [...prev, uid]);
  };

  const reset = (nextPairs = pairs) => {
    setPairs(nextPairs);
    setDeck(makeDeck(nextPairs));
    setFlipped([]);
  };

  const done = deck.every((c) => c.matched);

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Gentle botanical matching with no countdown timer.
      </p>
      <div className="mt-3 flex gap-1.5 text-xs">
        {[4, 6].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => reset(n)}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              pairs === n
                ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
            }`}
          >
            {n} pairs
          </button>
        ))}
      </div>
      <div className="mt-4 grid w-full max-w-md grid-cols-4 gap-2.5">
        {deck.map((card) => {
          const isOpen = card.matched || flipped.includes(card.uid);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => flip(card.uid)}
              aria-label={isOpen ? card.motif.label : 'Hidden botanical card'}
              className={`flex h-20 cursor-pointer flex-col items-center justify-center rounded-2xl border text-xs transition-all duration-200 ${
                card.matched
                  ? 'border-[var(--sage)] bg-[var(--sage-soft)]/70 opacity-75'
                  : isOpen
                    ? 'border-[var(--lavender)] bg-[var(--lavender-soft)]/60'
                    : 'border-[var(--border-strong)] bg-[var(--bg-soft)] hover:border-[var(--lavender)]'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-xl" aria-hidden="true">{card.motif.symbol}</span>
                  <span className="mt-0.5 text-[10px] text-[var(--text)]">{card.motif.label}</span>
                </>
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
              )}
            </button>
          );
        })}
      </div>
      {done && (
        <p className="mt-3 text-xs text-[var(--sage)]">All botanical pairs found.</p>
      )}
      <button
        type="button"
        onClick={() => reset(pairs)}
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>New shuffle</span>
      </button>
    </div>
  );
}
