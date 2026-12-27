import { Download, RotateCcw, Undo2 } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';

const COLORS = ['#7b70a8', '#5c7d64', '#c47a5c', '#4c6d7a'];

export function PatternCanvasGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [folds, setFolds] = useState(6);
  const [history, setHistory] = useState<string[]>([]);

  const snapshot = () => canvasRef.current?.toDataURL('image/png') ?? '';

  const getPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const drawSymmetricLine = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < folds; i += 1) {
      const angle = (Math.PI * 2 * i) / folds;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(p1.x - cx, p1.y - cy);
      ctx.lineTo(p2.x - cx, p2.y - cy);
      ctx.stroke();
      ctx.restore();
    }
  };

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    setHistory((h) => [...h.slice(-10), snapshot()]);
    drawingRef.current = true;
    lastRef.current = getPos(e);
  };

  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastRef.current) return;
    const curr = getPos(e);
    drawSymmetricLine(lastRef.current, curr);
    lastRef.current = curr;
  };

  const onUp = () => {
    drawingRef.current = false;
    lastRef.current = null;
  };

  const undo = () => {
    if (history.length === 0) return;
    const prevUrl = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prevUrl;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setHistory((h) => [...h.slice(-10), snapshot()]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const exportPng = () => {
    const url = snapshot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mellow-pattern.png';
    a.click();
  };

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Draw calm symmetrical patterns locally. No scores, no uploads.
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Select pattern color ${c}`}
            onClick={() => setColor(c)}
            className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
              color === c ? 'border-[var(--text)] scale-110' : 'border-transparent'
            }`}
            style={{ background: c }}
          />
        ))}
        {[4, 6, 8].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setFolds(n)}
            className={`cursor-pointer rounded-full border px-2.5 py-1 ${
              folds === n
                ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)] font-medium'
                : 'border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            {n}-fold
          </button>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        width={420}
        height={320}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        className="mt-3 w-full max-w-md touch-none rounded-3xl border border-[var(--border)] bg-[var(--bg)]"
      />
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
        <button
          type="button"
          onClick={undo}
          disabled={history.length === 0}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)] disabled:opacity-40"
        >
          <Undo2 className="h-3 w-3" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={clear}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
        <button
          type="button"
          onClick={exportPng}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--text)] px-3 py-1.5 font-medium text-[var(--bg)]"
        >
          <Download className="h-3 w-3" />
          <span>Save PNG</span>
        </button>
      </div>
    </div>
  );
}
