import {
  CloudRain,
  ExternalLink,
  Music2,
  Pause,
  Play,
  Square,
  Trees,
  Volume2,
  Waves,
  Wind,
  ArrowLeft,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AmbientAudioEngine, type AmbientLayerId } from '../../audio/ambientEngine';
import {
  CURATED_MUSIC_CATALOGUE,
  type ListeningExperience,
  type MusicLanguage,
} from '../../data/musicCatalogue';
import { useMellowStore } from '../../store/useMellowStore';

const AMBIENT_LAYERS: {
  id: AmbientLayerId;
  label: string;
  description: string;
  icon: typeof CloudRain;
}[] = [
  { id: 'rain', label: 'Rain', description: 'Soft pink-noise rainfall', icon: CloudRain },
  { id: 'ocean', label: 'Ocean waves', description: 'Slow, rhythmic shore swell', icon: Waves },
  { id: 'forest', label: 'Forest ambience', description: 'Gentle breeze through leaves', icon: Trees },
  { id: 'instrumental', label: 'Gentle instrumental', description: 'Warm, quiet chord drone', icon: Music2 },
  { id: 'white_noise', label: 'White noise', description: 'Smoothed soft-band stillness', icon: Wind },
];

const LANGUAGES: ('All' | MusicLanguage)[] = ['All', 'Telugu', 'Hindi', 'English'];
const EXPERIENCES: ('all' | ListeningExperience)[] = [
  'all',
  'comforting',
  'calming',
  'uplifting',
  'energetic',
];

export default function MusicSanctuaryView() {
  const { openHome, openCompanion } = useMellowStore();
  const engineRef = useRef<AmbientAudioEngine | null>(null);

  const [selectedLang, setSelectedLang] = useState<'All' | MusicLanguage>('All');
  const [selectedExp, setSelectedExp] = useState<'all' | ListeningExperience>('all');
  const [activeLayers, setActiveLayers] = useState<Record<AmbientLayerId, boolean>>({
    rain: false,
    ocean: false,
    forest: false,
    instrumental: false,
    white_noise: false,
  });
  const [volumes, setVolumes] = useState<Record<AmbientLayerId, number>>({
    rain: 0.55,
    ocean: 0.5,
    forest: 0.45,
    instrumental: 0.4,
    white_noise: 0.35,
  });
  const [masterVolume, setMasterVolume] = useState(0.65);
  const [timerMinutes, setTimerMinutes] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    engineRef.current = new AmbientAudioEngine();
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      engineRef.current?.stopAll();
      setActiveLayers({
        rain: false,
        ocean: false,
        forest: false,
        instrumental: false,
        white_noise: false,
      });
      setRemainingSeconds(null);
      return;
    }
    const id = window.setTimeout(() => setRemainingSeconds((s) => (s !== null ? s - 1 : null)), 1000);
    return () => window.clearTimeout(id);
  }, [remainingSeconds]);

  const anyPlaying = Object.values(activeLayers).some(Boolean);

  const toggleLayer = (id: AmbientLayerId) => {
    const engine = engineRef.current;
    if (!engine) return;
    setActiveLayers((prev) => {
      const nextState = !prev[id];
      if (nextState) {
        engine.startLayer(id, volumes[id]);
        if (timerMinutes > 0 && remainingSeconds === null) {
          setRemainingSeconds(timerMinutes * 60);
        }
      } else {
        engine.stopLayer(id);
      }
      return { ...prev, [id]: nextState };
    });
  };

  const handleLayerVolume = (id: AmbientLayerId, vol: number) => {
    setVolumes((prev) => ({ ...prev, [id]: vol }));
    engineRef.current?.setLayerVolume(id, vol);
  };

  const handleMasterVolume = (vol: number) => {
    setMasterVolume(vol);
    engineRef.current?.setMasterVolume(vol);
  };

  const handleStopAll = () => {
    engineRef.current?.stopAll();
    setActiveLayers({
      rain: false,
      ocean: false,
      forest: false,
      instrumental: false,
      white_noise: false,
    });
    setRemainingSeconds(null);
  };

  const filteredTracks = useMemo(
    () =>
      CURATED_MUSIC_CATALOGUE.filter((item) => {
        if (selectedLang !== 'All' && item.language !== selectedLang) return false;
        if (selectedExp !== 'all' && item.experience !== selectedExp) return false;
        return true;
      }),
    [selectedLang, selectedExp],
  );

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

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
              Music Sanctuary
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Zero autoplay. Audio starts only when you choose.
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

      {/* Ambient Soundscapes Mixer */}
      <section
        aria-labelledby="ambient-heading"
        className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ambient-heading" className="font-display text-xl font-normal text-[var(--text)]">
              Ambient soundscapes
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Original procedural Web Audio layers generated locally — no downloads or external tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Optional relaxation timer"
              value={timerMinutes}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTimerMinutes(v);
                setRemainingSeconds(v > 0 && anyPlaying ? v * 60 : null);
              }}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-1.5 text-xs text-[var(--text)]"
            >
              <option value={0}>No timer</option>
              <option value={5}>5 min fade-out</option>
              <option value={10}>10 min fade-out</option>
              <option value={20}>20 min fade-out</option>
            </select>
            {remainingSeconds !== null && (
              <span className="rounded-full bg-[var(--sage-soft)] px-2.5 py-1 text-xs font-medium text-[var(--text)]">
                {formatTimer(remainingSeconds)}
              </span>
            )}
            <button
              type="button"
              onClick={handleStopAll}
              disabled={!anyPlaying}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Square className="h-3 w-3" aria-hidden="true" />
              <span>Stop all</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--bg-soft)]/70 px-4 py-2.5">
          <Volume2 className="h-4 w-4 text-[var(--sage)]" aria-hidden="true" />
          <label htmlFor="master-vol" className="text-xs font-medium text-[var(--text)]">
            Master volume
          </label>
          <input
            id="master-vol"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={masterVolume}
            onChange={(e) => handleMasterVolume(Number(e.target.value))}
            className="flex-1 accent-[var(--sage)]"
          />
          <span className="w-9 text-right text-xs text-[var(--text-subtle)]">
            {Math.round(masterVolume * 100)}%
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AMBIENT_LAYERS.map((layer) => {
            const Icon = layer.icon;
            const active = activeLayers[layer.id];
            return (
              <div
                key={layer.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  active
                    ? 'border-[var(--sage)] bg-[var(--sage-soft)]/45'
                    : 'border-[var(--border)] bg-[var(--bg)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-soft)] text-[var(--sage)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text)]">{layer.label}</p>
                      <p className="text-[11px] text-[var(--text-subtle)]">{layer.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLayer(layer.id)}
                    aria-pressed={active}
                    aria-label={`${active ? 'Pause' : 'Play'} ${layer.label}`}
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border ${
                      active
                        ? 'border-[var(--sage)] bg-[var(--sage)] text-[var(--bg-elevated)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text)]'
                    }`}
                  >
                    {active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <label htmlFor={`vol-${layer.id}`} className="sr-only">
                    {layer.label} volume
                  </label>
                  <input
                    id={`vol-${layer.id}`}
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volumes[layer.id]}
                    onChange={(e) => handleLayerVolume(layer.id, Number(e.target.value))}
                    className="flex-1 accent-[var(--sage)]"
                  />
                  <span className="w-8 text-right text-[11px] text-[var(--text-subtle)]">
                    {Math.round(volumes[layer.id] * 100)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curated Music Catalogue */}
      <section aria-labelledby="curated-music-heading" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="curated-music-heading"
              className="font-display text-xl font-normal text-[var(--text)]"
            >
              Curated Telugu, Hindi &amp; English listening
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Music discovery links open YouTube search results in a new tab only when you click — third-party privacy policies apply there.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLang(lang)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium ${
                  selectedLang === lang
                    ? 'border-[var(--peach)] bg-[var(--peach-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXPERIENCES.map((exp) => (
            <button
              key={exp}
              type="button"
              onClick={() => setSelectedExp(exp)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs capitalize ${
                selectedExp === exp
                  ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)] font-medium'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
              }`}
            >
              {exp === 'all' ? 'All moods' : exp}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTracks.map((track) => (
            <div
              key={track.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
                  <span className="rounded-full bg-[var(--bg-soft)] px-2 py-0.5 text-[var(--text-subtle)]">
                    {track.language}
                  </span>
                  <span className="rounded-full bg-[var(--peach-soft)] px-2 py-0.5 text-[var(--text)] capitalize">
                    {track.experience}
                  </span>
                </div>
                <h3 className="mt-2.5 text-sm font-semibold text-[var(--text)]">{track.title}</h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{track.artist}</p>
                <p className="mt-1.5 text-[11px] text-[var(--text-subtle)]">{track.note}</p>
              </div>
              <a
                href={track.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text)] no-underline hover:border-[var(--peach)]"
              >
                <span>Discovery link (YouTube)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
