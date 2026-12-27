import { Lightbulb, RotateCcw } from 'lucide-react';
import { useState } from 'react';

function isSolved(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i += 1) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

/** Generate a GUARANTEED solvable board by performing valid random moves from the solved state. */
export function generateSolvableBoard(size = 3, moves = 30): number[] {
  const board = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
  let empty = board.length - 1;
  let last = -1;
  for (let m = 0; m < moves; m += 1) {
    const r = Math.floor(empty / size);
    const c = empty % size;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(empty - size);
    if (r < size - 1) neighbors.push(empty + size);
    if (c > 0) neighbors.push(empty - 1);
    if (c < size - 1) neighbors.push(empty + 1);
    const valid = neighbors.filter((n) => n !== last);
    const next = valid[Math.floor(Math.random() * valid.length)] ?? neighbors[0];
    [board[empty], board[next]] = [board[next], board[empty]];
    last = empty;
    empty = next;
  }
  return isSolved(board) ? generateSolvableBoard(size, moves + 2) : board;
}

export function SlidingPuzzleGame() {
  const [size, setSize] = useState(3);
  const [board, setBoard] = useState<number[]>(() => generateSolvableBoard(3, 24));
  const [hintText, setHintText] = useState<string | null>(null);

  const emptyIdx = board.indexOf(0);

  const tryMove = (idx: number) => {
    const r1 = Math.floor(idx / size);
    const c1 = idx % size;
    const r2 = Math.floor(emptyIdx / size);
    const c2 = emptyIdx % size;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...board];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    setBoard(next);
    setHintText(null);
  };

  const showHint = () => {
    const targetVal = emptyIdx + 1;
    const pos = board.indexOf(targetVal);
    if (pos === -1) {
      setHintText('Try sliding any tile adjacent to the blank space.');
      return;
    }
    setHintText(`Gentle hint: look at bringing tile ${targetVal} closer to the blank space.`);
  };

  const reset = (nextSize = size) => {
    setSize(nextSize);
    setBoard(generateSolvableBoard(nextSize, nextSize === 3 ? 24 : 36));
    setHintText(null);
  };

  const solved = isSolved(board);

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Every puzzle is guaranteed solvable. Zero timers or move limits.
      </p>
      <div className="mt-3 flex gap-1.5 text-xs">
        {[3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => reset(n)}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              size === n
                ? 'border-[var(--peach)] bg-[var(--peach-soft)] text-[var(--text)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
            }`}
          >
            {n}×{n}
          </button>
        ))}
      </div>
      <div
        className="mt-4 grid w-full max-w-xs gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((val, idx) =>
          val === 0 ? (
            <div key={`empty-${idx}`} className="h-16 rounded-2xl border border-dashed border-[var(--border)]" />
          ) : (
            <button
              key={val}
              type="button"
              onClick={() => tryMove(idx)}
              className="flex h-16 cursor-pointer items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-soft)] font-display text-xl text-[var(--text)] transition-colors hover:border-[var(--peach)]"
            >
              {val}
            </button>
          ),
        )}
      </div>
      {solved && (
        <p className="mt-3 text-xs text-[var(--sage)]">Puzzle calmly arranged in order.</p>
      )}
      {hintText && <p className="mt-2 text-xs text-[var(--text-muted)]">{hintText}</p>}
      <div className="mt-4 flex gap-2 text-xs">
        <button
          type="button"
          onClick={showHint}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)]"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>Hint</span>
        </button>
        <button
          type="button"
          onClick={() => reset(size)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3.5 py-1.5 font-medium text-[var(--text)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Shuffle</span>
        </button>
      </div>
    </div>
  );
}
