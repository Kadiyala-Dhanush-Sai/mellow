import { useMemo, type CSSProperties } from 'react';
import { MOOD_OPTIONS } from '../../data/phaseFeatures';
import { useMellowStore } from '../../store/useMellowStore';

const DARK_TONE_PALETTE: Record<'sage' | 'lavender' | 'peach', [string, string, string]> = {
  sage: ['#4d6e57', '#556578', '#68735b'],
  lavender: ['#5f5484', '#54667b', '#755a74'],
  peach: ['#8d5c49', '#7d5662', '#5b6d5b'],
};

export function AmbientOrb() {
  const { selectedMoods, effectiveMotion, theme } = useMellowStore();

  const [colorA, colorB, colorC] = useMemo<[string, string, string]>(() => {
    if (selectedMoods.length === 0) {
      return theme === 'dark'
        ? ['#536e59', '#615884', '#8e5f4b']
        : ['#cde0d1', '#ddd6ee', '#f3d4c4'];
    }
    const first = MOOD_OPTIONS.find((m) => m.id === selectedMoods[0]);
    const second =
      selectedMoods.length > 1
        ? MOOD_OPTIONS.find((m) => m.id === selectedMoods[1])
        : first;

    if (theme === 'dark') {
      const base = DARK_TONE_PALETTE[first?.tone ?? 'sage'];
      const blend = DARK_TONE_PALETTE[second?.tone ?? 'lavender'];
      return [base[0], blend[1], base[2]];
    }

    const base = first?.orbPalette ?? ['#cde0d1', '#ddd6ee', '#f3d4c4'];
    const blend = second?.orbPalette ?? base;
    return [base[0], blend[1], base[2]];
  }, [selectedMoods, theme]);

  const animateEnabled = effectiveMotion !== 'reduced';
  const motionVars = useMemo(
    () =>
      ({
        '--orb-dur': effectiveMotion === 'full' ? '6.5s' : '9.5s',
        '--orb-halo-dur': effectiveMotion === 'full' ? '8.5s' : '12s',
        '--orb-lobe-dur': effectiveMotion === 'full' ? '11s' : '15s',
        '--orb-lobe-alt-dur': effectiveMotion === 'full' ? '13s' : '18s',
        '--orb-scale-peak': effectiveMotion === 'full' ? '1.06' : '1.03',
      }) as CSSProperties,
    [effectiveMotion],
  );

  return (
    <div
      className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52"
      style={motionVars}
      aria-hidden="true"
    >
      {/* Outer organic contour halo (GPU-composited transform & opacity only) */}
      <div
        className={`absolute -inset-2 rounded-[46%_54%_52%_48%/50%_46%_54%_50%] ${
          animateEnabled ? 'orb-halo-drift' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 38% 32%, ${colorA}99, ${colorB}55 56%, transparent 76%)`,
          filter: 'blur(20px)',
        }}
      />

      {/* Delicate breathing ring */}
      <div
        className={`absolute inset-2 rounded-full border ${
          animateEnabled ? 'orb-ring-pulse' : 'opacity-35'
        }`}
        style={{
          borderColor: 'var(--border-strong)',
        }}
      />

      {/* Primary organic orb body */}
      <div
        className={`relative h-32 w-32 overflow-hidden rounded-[54%_46%_49%_51%/47%_53%_47%_53%] transition-colors duration-700 sm:h-38 sm:w-38 ${
          animateEnabled ? 'orb-breathe' : ''
        }`}
        style={{
          backgroundColor: 'var(--bg-elevated)',
          boxShadow: `
            inset 0 2px 22px rgba(255, 255, 255, 0.38),
            0 20px 50px -22px var(--orb-glow)
          `,
        }}
      >
        {/* Fluid inner watercolor lobes moving with GPU transforms */}
        <div
          className={`absolute -inset-6 rounded-full ${animateEnabled ? 'orb-lobe-a' : ''}`}
          style={{
            background: `
              radial-gradient(62% 62% at 32% 28%, ${colorA} 0%, transparent 72%),
              radial-gradient(58% 58% at 72% 72%, ${colorC} 0%, transparent 74%)
            `,
            transition: 'background 700ms ease',
          }}
        />
        <div
          className={`absolute -inset-6 rounded-full ${animateEnabled ? 'orb-lobe-b' : ''}`}
          style={{
            background: `radial-gradient(64% 64% at 74% 26%, ${colorB}dd 0%, transparent 72%)`,
            transition: 'background 700ms ease',
          }}
        />

        {/* Subtle inner sheen */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.68), transparent 46%)',
          }}
        />

        {/* Quiet inner dot */}
        <div
          className={`absolute top-1/2 left-1/2 h-2.5 w-2.5 rounded-full ${
            animateEnabled ? 'orb-core-pulse' : '-translate-x-1/2 -translate-y-1/2 opacity-55'
          }`}
          style={{
            background: 'var(--bg-elevated)',
            boxShadow: '0 0 16px rgba(255,255,255,0.55)',
          }}
        />
      </div>

      <span className="sr-only">
        {selectedMoods.length > 0
          ? `Ambient orb reflecting ${selectedMoods.length} selected feeling${selectedMoods.length > 1 ? 's' : ''}.`
          : 'Calm breathing ambient orb.'}
      </span>
    </div>
  );
}
