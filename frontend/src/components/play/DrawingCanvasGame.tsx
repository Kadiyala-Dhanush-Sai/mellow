import { Download, Eraser, Redo2, Trash2, Undo2 } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';

const COLORS = ['#5c7d64', '#7b70a8', '#c47a5c', '#262320', '#8fa8b8'];

export function DrawingCanvasGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState(COLORS[0]);
  const [brush, setBrush] = useState(4);
  const [eraser, setEraser] = useState(false);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const snapshot = () => canvasRef.current?.toDataURL('image/png') ?? '';

  const restore = (dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (!dataUrl) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  };

  const getPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setUndoStack((prev) => [...prev.slice(-14), snapshot()]);
    setRedoStack([]);
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brush;
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const undo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, snapshot()]);
    setUndoStack((u) => u.slice(0, -1));
    restore(last);
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, snapshot()]);
    setRedoStack((r) => r.slice(0, -1));
    restore(next);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setUndoStack((u) => [...u.slice(-14), snapshot()]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const downloadLocal = () => {
    const url = snapshot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mellow-sketch.png';
    a.click();
  };

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Draw freely with mouse or touch. Drawings stay local in your browser and are never uploaded.
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Select color ${c}`}
            onClick={() => {
              setColor(c);
              setEraser(false);
            }}
            className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
              !eraser && color === c ? 'border-[var(--text)] scale-110' : 'border-transparent'
            }`}
            style={{ background: c }}
          />
        ))}
        <button
          type="button"
          onClick={() => setEraser((e) => !e)}
          aria-pressed={eraser}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 ${
            eraser
              ? 'border-[var(--text)] bg-[var(--bg-soft)] text-[var(--text)]'
              : 'border-[var(--border)] text-[var(--text-muted)]'
          }`}
        >
          <Eraser className="h-3 w-3" />
          <span>Eraser</span>
        </button>
        <input
          type="range"
          min={2}
          max={16}
          value={brush}
          aria-label="Brush size"
          onChange={(e) => setBrush(Number(e.target.value))}
          className="w-20 accent-[var(--sage)]"
        />
      </div>
      <canvas
        ref={canvasRef}
        width={600}
        height={320}
        onPointerDown={startDraw}
        onPointerMove={draw}
        onPointerUp={endDraw}
        onPointerLeave={endDraw}
        className="mt-3 w-full max-w-xl touch-none rounded-2xl border border-[var(--border)] bg-[var(--bg)]"
      />
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
        <button
          type="button"
          onClick={undo}
          disabled={undoStack.length === 0}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)] disabled:opacity-40"
        >
          <Undo2 className="h-3 w-3" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={redoStack.length === 0}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)] disabled:opacity-40"
        >
          <Redo2 className="h-3 w-3" />
          <span>Redo</span>
        </button>
        <button
          type="button"
          onClick={clear}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)]"
        >
          <Trash2 className="h-3 w-3" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={downloadLocal}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--text)] px-3 py-1.5 font-medium text-[var(--bg)]"
        >
          <Download className="h-3 w-3" />
          <span>Save PNG</span>
        </button>
      </div>
    </div>
  );
}
