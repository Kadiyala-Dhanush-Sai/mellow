import { ArrowLeft, Download, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteSession } from '../../api/mellowApi';
import {
  clearAllJournalEntries,
  downloadJsonFile,
  listJournalEntries,
} from '../../storage/journalDb';
import {
  clearAllMellowLocalData,
  loadPreferences,
  resetPreferences,
  savePreferences,
  type MellowPreferences,
} from '../../storage/preferences';
import { useMellowStore } from '../../store/useMellowStore';
import type { LanguagePreference } from '../../types/mellow';

export default function PrivacyAndPrefsView() {
  const { openHome, animationIntensity, setAnimationIntensity, activeSession, setActiveSession } = useMellowStore();
  const [prefs, setPrefs] = useState<MellowPreferences>(() => loadPreferences());
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const updatePref = <K extends keyof MellowPreferences>(key: K, value: MellowPreferences[K]) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    savePreferences(next);
    setNotice('Preference saved locally.');
  };

  const handleResetPrefs = () => {
    const defaults = resetPreferences();
    setPrefs(defaults);
    setAnimationIntensity('gentle');
    setNotice('Personalization preferences reset.');
  };

  const handleExportJournal = async () => {
    try {
      const entries = await listJournalEntries();
      downloadJsonFile('mellow-journal-backup.json', { entries });
      setNotice('Journal export downloaded locally.');
    } catch {
      setNotice('Could not read local journal storage for export.');
    }
  };

  const handleClearJournal = async () => {
    await clearAllJournalEntries().catch(() => {});
    setNotice('All local journal entries deleted from this browser.');
  };

  const handleDeleteAllLocal = async () => {
    let serverWarning = '';
    if (activeSession) {
      try {
        await deleteSession({
          sessionId: activeSession.sessionId,
          sessionToken: activeSession.sessionToken,
        });
        setActiveSession(null);
      } catch {
        serverWarning =
          ' Note: the active server session could not be deleted (it may already have expired or the backend may be unreachable).';
      }
    }
    await clearAllJournalEntries().catch(() => {});
    clearAllMellowLocalData();
    setPrefs(resetPreferences());
    setConfirmClearAll(false);
    setNotice(
      `All Mellow browser-local data deleted.${serverWarning} Unrelated browser data was untouched. ` +
        'Data previously sent to an external AI provider (if you used Live AI) cannot be deleted by Mellow.',
    );
  };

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
              Preferences &amp; Privacy Centre
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Transparent control over what stays in your browser and what is ever shared.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-2xl border border-[var(--sage)]/50 bg-[var(--sage-soft)]/50 px-4 py-2.5 text-xs text-[var(--text)]">
          {notice}
        </p>
      )}

      {/* Personalization Settings */}
      <section
        aria-labelledby="prefs-heading"
        className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="prefs-heading" className="font-display text-xl font-normal text-[var(--text)]">
            Personalization
          </h2>
          <button
            type="button"
            onClick={handleResetPrefs}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset preferences</span>
          </button>
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Only your explicit choices are saved locally. Mellow never builds hidden emotional profiles.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs text-[var(--text)]">
            <span className="font-medium">Preferred language</span>
            <select
              value={prefs.language}
              onChange={(e) => updatePref('language', e.target.value as LanguagePreference)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)]"
            >
              <option value="auto">Automatic</option>
              <option value="en">English</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="te-roman">Roman Telugu</option>
              <option value="mixed">Mixed</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-[var(--text)]">
            <span className="font-medium">Animation intensity</span>
            <select
              value={animationIntensity}
              onChange={(e) =>
                setAnimationIntensity(e.target.value as 'full' | 'gentle' | 'reduced')
              }
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)]"
            >
              <option value="gentle">Gentle</option>
              <option value="full">Full</option>
              <option value="reduced">Reduced</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-[var(--text)]">
            <span className="font-medium">Default audio volume ({Math.round(prefs.defaultVolume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={prefs.defaultVolume}
              onChange={(e) => updatePref('defaultVolume', Number(e.target.value))}
              className="accent-[var(--sage)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-[var(--text)]">
            <span className="font-medium">Default support style</span>
            <select
              value={prefs.supportStyle}
              onChange={(e) =>
                updatePref(
                  'supportStyle',
                  e.target.value as MellowPreferences['supportStyle'],
                )
              }
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)]"
            >
              <option value="ask">Ask each time</option>
              <option value="listen">Just listen</option>
              <option value="advice">Gentle ideas</option>
              <option value="distraction">Quiet breather</option>
            </select>
          </label>
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text)]">
          <input
            type="checkbox"
            checked={prefs.soundEffectsEnabled}
            onChange={(e) => updatePref('soundEffectsEnabled', e.target.checked)}
            className="accent-[var(--sage)]"
          />
          <span>Allow optional gentle sound effects (never autoplay)</span>
        </label>
      </section>

      {/* Privacy Centre */}
      <section
        aria-labelledby="privacy-heading"
        className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--sage)]" aria-hidden="true" />
          <h2 id="privacy-heading" className="font-display text-xl font-normal text-[var(--text)]">
            Privacy Centre
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-semibold text-[var(--text)]">Session memory only</p>
            <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
              Conversations, session tokens, confirmed moods, and activity feedback stay in memory
              and clear on deletion, expiry, or server restart.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-semibold text-[var(--text)]">Stored in this browser</p>
            <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
              Theme, animation preference, explicit settings, and optional journal entries
              (IndexedDB, unencrypted). Not synced to any cloud database.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-semibold text-[var(--text)]">Sent to Gemini (Live AI only)</p>
            <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
              Only messages you send in Live AI mode, or journal excerpts you explicitly consent to
              reflect on. Demo Mode sends nothing to external AI providers.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-semibold text-[var(--text)]">Never collected</p>
            <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
              No camera, microphone, biometrics, ads, analytics, hidden profiles, or server-side
              journal storage.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => void handleExportJournal()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3.5 py-2 font-medium text-[var(--text)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export journal data</span>
          </button>
          <button
            type="button"
            onClick={() => void handleClearJournal()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-[var(--text-muted)] hover:border-[var(--peach)] hover:text-[var(--peach)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete all journal entries</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--peach)] px-4 py-2 font-medium text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete all Mellow data</span>
          </button>
        </div>
      </section>

      {confirmClearAll && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <h2 className="font-display text-lg text-[var(--text)]">Delete all local Mellow data?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              This clears Mellow&apos;s IndexedDB journal and local preferences without touching
              unrelated browser data. Mellow cannot delete data previously sent to external AI providers.
            </p>
            <div className="mt-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="cursor-pointer rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[var(--text-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteAllLocal()}
                className="cursor-pointer rounded-full bg-[var(--peach)] px-3.5 py-1.5 font-medium text-white"
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
