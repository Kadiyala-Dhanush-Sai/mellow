import { ArrowLeft, Pause, Play, RotateCcw, SkipForward, Square, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AmbientAudioEngine } from '../../audio/ambientEngine';
import { useMellowStore } from '../../store/useMellowStore';

type CalmTab = 'breathing' | 'grounding' | 'visual' | 'muscle' | 'timer';

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Gently notice five soft colors, shapes, or objects around you.' },
  { count: 4, sense: 'Feel', prompt: 'Notice four textures you can touch — fabric, chair, floor, or your hands.' },
  { count: 3, sense: 'Hear', prompt: 'Listen lightly for three nearby or distant sounds. Silence counts too.' },
  { count: 2, sense: 'Smell', prompt: 'Notice two subtle scents in the air, or skip this step if unsure.' },
  { count: 1, sense: 'Taste', prompt: 'Notice one neutral taste or simply take one comfortable breath.' },
];

const MUSCLE_AREAS = [
  { id: 'jaw', label: 'Jaw & face', note: 'Let your tongue rest softly and unclench your teeth if comfortable.' },
  { id: 'shoulders', label: 'Shoulders', note: 'Let your shoulders drift down slightly away from your ears.' },
  { id: 'hands', label: 'Hands & fingers', note: 'Rest your palms open or gently curved in your lap.' },
  { id: 'back', label: 'Upper back', note: 'Let the chair or surface behind you carry your weight.' },
  { id: 'legs', label: 'Legs & feet', note: 'Notice your feet resting naturally on the floor.' },
];

export default function CalmSpaceView() {
  const { openHome, openCompanion, effectiveMotion } = useMellowStore();
  const [tab, setTab] = useState<CalmTab>('breathing');

  // Guided breathing state (natural, zero breath-holding)
  const [inhaleSec, setInhaleSec] = useState(4);
  const [exhaleSec, setExhaleSec] = useState(6);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'exhale'>('inhale');
  const [breathElapsed, setBreathElapsed] = useState(0);
  const [breathLimitMin, setBreathLimitMin] = useState(2);

  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setBreathElapsed((prev) => {
        const next = prev + 1;
        if (breathLimitMin > 0 && next >= breathLimitMin * 60) {
          setBreathRunning(false);
          return 0;
        }
        const cycle = inhaleSec + exhaleSec;
        const pos = next % cycle;
        setBreathPhase(pos < inhaleSec ? 'inhale' : 'exhale');
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning, inhaleSec, exhaleSec, breathLimitMin]);

  // 5-4-3-2-1 Grounding state
  const [groundIdx, setGroundIdx] = useState(0);
  const [groundDone, setGroundDone] = useState(false);

  // Muscle relaxation state
  const [skippedAreas, setSkippedAreas] = useState<Set<string>>(new Set());
  const [checkedAreas, setCheckedAreas] = useState<Set<string>>(new Set());

  // Quiet reflection timer state
  const [reflectMinutes, setReflectMinutes] = useState(3);
  const [reflectLeft, setReflectLeft] = useState(180);
  const [reflectRunning, setReflectRunning] = useState(false);
  const [reflectChime, setReflectChime] = useState(true);
  const [reflectDone, setReflectDone] = useState(false);
  const audioRef = useRef<AmbientAudioEngine | null>(null);

  useEffect(() => {
    audioRef.current = new AmbientAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!reflectRunning) return;
    const id = window.setInterval(() => {
      setReflectLeft((prev) => {
        if (prev <= 1) {
          setReflectRunning(false);
          setReflectDone(true);
          if (reflectChime) {
            audioRef.current?.playGentleChime();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [reflectRunning, reflectChime]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const isReduced = effectiveMotion === 'reduced';

  const TABS: { id: CalmTab; label: string }[] = [
    { id: 'breathing', label: 'Guided breathing' },
    { id: 'grounding', label: '5–4–3–2–1 grounding' },
    { id: 'visual', label: 'Gentle visuals' },
    { id: 'muscle', label: 'Muscle release' },
    { id: 'timer', label: 'Quiet timer' },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-5 pb-28 sm:px-6 md:pb-10">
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
              Calm Space
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Gentle, optional relaxation — stop anytime if uncomfortable.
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

      {/* Tabs */}
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Calm exercises">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        {/* A. Guided Breathing */}
        {tab === 'breathing' && (
          <div className="flex flex-col items-center">
            <h2 className="font-display text-xl font-normal text-[var(--text)]">
              Natural paced breathing
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
              No breath-holding required. Breathe comfortably at your own pace and stop immediately
              if you feel light-headed or uncomfortable.
            </p>

            <div className="my-8 flex h-44 w-44 items-center justify-center">
              <div
                className="flex h-32 w-32 items-center justify-center rounded-full border border-[var(--sage)]/50 transition-transform"
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, var(--orb-a), var(--orb-b) 72%)',
                  transform:
                    breathRunning && !isReduced
                      ? breathPhase === 'inhale'
                        ? 'scale(1.25)'
                        : 'scale(0.88)'
                      : 'scale(1)',
                  transitionDuration: `${breathPhase === 'inhale' ? inhaleSec : exhaleSec}s`,
                  transitionTimingFunction: 'ease-in-out',
                }}
                aria-live="polite"
              >
                <span className="text-sm font-medium text-[var(--text)]">
                  {breathRunning ? (breathPhase === 'inhale' ? 'Breathe in' : 'Breathe out') : 'Ready'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-[var(--text-muted)]">
                Inhale (s)
                <input
                  type="number"
                  min={2}
                  max={7}
                  value={inhaleSec}
                  onChange={(e) => setInhaleSec(Math.max(2, Math.min(7, Number(e.target.value))))}
                  className="w-12 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-center text-[var(--text)]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[var(--text-muted)]">
                Exhale (s)
                <input
                  type="number"
                  min={3}
                  max={9}
                  value={exhaleSec}
                  onChange={(e) => setExhaleSec(Math.max(3, Math.min(9, Number(e.target.value))))}
                  className="w-12 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-center text-[var(--text)]"
                />
              </label>
              <select
                aria-label="Session duration"
                value={breathLimitMin}
                onChange={(e) => setBreathLimitMin(Number(e.target.value))}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[var(--text)]"
              >
                <option value={1}>1 min</option>
                <option value={2}>2 min</option>
                <option value={5}>5 min</option>
                <option value={0}>No limit</option>
              </select>
            </div>

            <p className="mt-3 text-xs text-[var(--text-subtle)]">
              Elapsed: {formatTime(breathElapsed)}
              {isReduced ? ' · Reduced-motion mode (static orb)' : ''}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setBreathRunning((r) => !r)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
              >
                {breathRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{breathRunning ? 'Pause' : breathElapsed > 0 ? 'Resume' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBreathRunning(false);
                  setBreathElapsed(0);
                  setBreathPhase('inhale');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-2 text-xs font-medium text-[var(--text)]"
              >
                <Square className="h-3 w-3" />
                <span>Stop</span>
              </button>
            </div>
          </div>
        )}

        {/* B. 5-4-3-2-1 Grounding */}
        {tab === 'grounding' && (
          <div className="mx-auto max-w-md py-4">
            <h2 className="font-display text-xl font-normal text-[var(--text)]">
              5–4–3–2–1 grounding
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Nothing you notice is typed or stored. Skip any step whenever you like.
            </p>

            {groundDone ? (
              <div className="mt-6 rounded-2xl bg-[var(--sage-soft)]/70 p-6">
                <p className="text-sm font-medium text-[var(--text)]">
                  Take a quiet moment right where you are.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setGroundIdx(0);
                    setGroundDone(false);
                  }}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Start again</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6">
                <p className="font-display text-4xl font-normal text-[var(--sage)]">
                  {GROUNDING_STEPS[groundIdx].count}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--text)]">
                  {GROUNDING_STEPS[groundIdx].sense}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {GROUNDING_STEPS[groundIdx].prompt}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      groundIdx + 1 < GROUNDING_STEPS.length
                        ? setGroundIdx((i) => i + 1)
                        : setGroundDone(true)
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>{groundIdx + 1 < GROUNDING_STEPS.length ? 'Next step' : 'Finish'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      groundIdx + 1 < GROUNDING_STEPS.length
                        ? setGroundIdx((i) => i + 1)
                        : setGroundDone(true)
                    }
                    className="cursor-pointer rounded-full border border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* C. Gentle Visual Relaxation */}
        {tab === 'visual' && (
          <div className="py-2">
            <h2 className="font-display text-xl font-normal text-[var(--text)]">
              Gentle visual drift
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Slow, low-contrast shapes designed for quiet focus — no flashing or rapid motion.
            </p>
            <div
              className="relative mx-auto mt-5 h-56 w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--border)]"
              style={{
                background:
                  'radial-gradient(60% 70% at 25% 30%, var(--sage-soft), transparent 72%), radial-gradient(60% 70% at 80% 65%, var(--lavender-soft), transparent 72%), radial-gradient(50% 60% at 50% 90%, var(--peach-soft), transparent 70%), var(--bg)',
              }}
            >
              <div
                className={`absolute top-1/2 left-1/3 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 ${
                  isReduced ? '' : 'orb-lobe-a'
                }`}
                style={{ background: 'radial-gradient(circle, var(--orb-a), transparent 72%)' }}
              />
              <div
                className={`absolute top-1/2 left-2/3 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-65 ${
                  isReduced ? '' : 'orb-lobe-b'
                }`}
                style={{ background: 'radial-gradient(circle, var(--orb-b), transparent 72%)' }}
              />
            </div>
          </div>
        )}

        {/* D. Gentle Muscle Relaxation */}
        {tab === 'muscle' && (
          <div className="mx-auto max-w-lg text-left">
            <h2 className="font-display text-center text-xl font-normal text-[var(--text)]">
              Gentle muscle release
            </h2>
            <p className="mt-1 text-center text-xs text-[var(--text-muted)]">
              Do not tense or stretch injured or painful areas. Skip any region freely — this is
              general relaxation guidance, not medical treatment.
            </p>
            <div className="mt-5 space-y-2.5">
              {MUSCLE_AREAS.map((area) => {
                const isSkipped = skippedAreas.has(area.id);
                const isChecked = checkedAreas.has(area.id);
                return (
                  <div
                    key={area.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 ${
                      isSkipped
                        ? 'border-[var(--border)] bg-[var(--bg-soft)]/50 opacity-65'
                        : isChecked
                          ? 'border-[var(--sage)] bg-[var(--sage-soft)]/55'
                          : 'border-[var(--border)] bg-[var(--bg)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--text)]">{area.label}</p>
                      <p className="text-xs text-[var(--text-muted)]">{area.note}</p>
                    </div>
                    <div className="flex gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setCheckedAreas((prev) => new Set(prev).add(area.id));
                          setSkippedAreas((prev) => {
                            const n = new Set(prev);
                            n.delete(area.id);
                            return n;
                          });
                        }}
                        className="cursor-pointer rounded-full border border-[var(--sage)]/60 bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text)]"
                      >
                        {isChecked ? 'Done' : 'Softened'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSkippedAreas((prev) => new Set(prev).add(area.id));
                          setCheckedAreas((prev) => {
                            const n = new Set(prev);
                            n.delete(area.id);
                            return n;
                          });
                        }}
                        className="cursor-pointer rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--text-subtle)]"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* E. Quiet Reflection Timer */}
        {tab === 'timer' && (
          <div className="mx-auto max-w-sm py-4">
            <h2 className="font-display text-xl font-normal text-[var(--text)]">
              Quiet reflection timer
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              A minimal pause with no streaks or goals.
            </p>

            <p className="font-display mt-6 text-5xl font-normal text-[var(--text)]">
              {formatTime(reflectLeft)}
            </p>
            {reflectDone && (
              <p className="mt-2 text-xs text-[var(--sage)]">Timer complete — gently return whenever ready.</p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              {[1, 3, 5, 10].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setReflectMinutes(m);
                    setReflectLeft(m * 60);
                    setReflectRunning(false);
                    setReflectDone(false);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 ${
                    reflectMinutes === m
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)] font-medium'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={reflectChime}
                onChange={(e) => setReflectChime(e.target.checked)}
                className="accent-[var(--sage)]"
              />
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Optional gentle chime at end</span>
            </label>

            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setReflectDone(false);
                  if (reflectLeft === 0) setReflectLeft(reflectMinutes * 60);
                  setReflectRunning((r) => !r);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
              >
                {reflectRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{reflectRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReflectRunning(false);
                  setReflectDone(false);
                  setReflectLeft(reflectMinutes * 60);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-4 py-2 text-xs font-medium text-[var(--text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
