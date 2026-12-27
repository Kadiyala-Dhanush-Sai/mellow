import { Droplets, RotateCcw } from 'lucide-react';
import { useState } from 'react';

type PlantType = 'sprout' | 'daisy' | 'lavender' | 'fern';

interface GardenPlot {
  plant: PlantType | null;
  watered: boolean;
}

const PLANT_LABELS: Record<PlantType, { label: string; symbol: string }> = {
  sprout: { label: 'Sprout', symbol: '🌱' },
  daisy: { label: 'Flower', symbol: '🌼' },
  lavender: { label: 'Lavender', symbol: '🪻' },
  fern: { label: 'Fern', symbol: '🌿' },
};

export function VirtualGardenGame() {
  const [plots, setPlots] = useState<GardenPlot[]>(
    () => Array.from({ length: 12 }, () => ({ plant: null, watered: false })),
  );
  const [selectedPlant, setSelectedPlant] = useState<PlantType>('sprout');
  const [waterMode, setWaterMode] = useState(false);

  const interactPlot = (index: number) => {
    setPlots((prev) =>
      prev.map((plot, i) => {
        if (i !== index) return plot;
        if (waterMode) {
          return plot.plant ? { ...plot, watered: true } : plot;
        }
        return { plant: selectedPlant, watered: false };
      }),
    );
  };

  return (
    <div className="flex flex-col items-center">
      <p className="text-xs text-[var(--text-muted)]">
        Plant and water freely — zero daily obligations, zero plant death, zero streaks.
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs">
        {(Object.keys(PLANT_LABELS) as PlantType[]).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => {
              setSelectedPlant(kind);
              setWaterMode(false);
            }}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              !waterMode && selectedPlant === kind
                ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)] font-medium'
                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
            }`}
          >
            {PLANT_LABELS[kind].symbol} {PLANT_LABELS[kind].label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setWaterMode(true)}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 ${
            waterMode
              ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)] font-medium'
              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
          }`}
        >
          <Droplets className="h-3 w-3" />
          <span>Water</span>
        </button>
      </div>
      <div className="mt-4 grid w-full max-w-md grid-cols-4 gap-2.5">
        {plots.map((plot, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => interactPlot(idx)}
            aria-label={
              plot.plant
                ? `Plot ${idx + 1}: ${PLANT_LABELS[plot.plant].label}${plot.watered ? ', watered' : ''}`
                : `Empty plot ${idx + 1}`
            }
            className={`flex h-20 cursor-pointer flex-col items-center justify-center rounded-2xl border transition-colors ${
              plot.watered
                ? 'border-[var(--sage)] bg-[var(--sage-soft)]/70'
                : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
            }`}
          >
            {plot.plant ? (
              <>
                <span className="text-2xl" aria-hidden="true">
                  {PLANT_LABELS[plot.plant].symbol}
                </span>
                {plot.watered && (
                  <span className="mt-0.5 text-[10px] text-[var(--sage)]">Watered</span>
                )}
              </>
            ) : (
              <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
            )}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          setPlots(Array.from({ length: 12 }, () => ({ plant: null, watered: false })))
        }
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Clear garden</span>
      </button>
    </div>
  );
}
