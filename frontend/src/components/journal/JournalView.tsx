import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  MellowApiError,
  createSession,
  deleteSession,
  fetchHealth,
  reflectOnJournal,
  type JournalReflectionResponse,
} from '../../api/mellowApi';
import { JOURNAL_PROMPTS, type PromptLang } from '../../data/journalPrompts';
import { MOOD_OPTIONS } from '../../data/phaseFeatures';
import {
  JOURNAL_CONSENT_KEY,
  clearAllJournalEntries,
  deleteJournalEntry,
  downloadJsonFile,
  listJournalEntries,
  saveJournalEntry,
  type JournalEntry,
} from '../../storage/journalDb';
import { useMellowStore } from '../../store/useMellowStore';
import type { MoodId, SessionMode } from '../../types/mellow';
import { SupportResourceCard } from '../companion/SupportResourceCard';

function makeEntryId(): string {
  return `jrnl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function JournalView() {
  const { openHome, openCompanion } = useMellowStore();

  // Persistent storage opt-in (shared-device privacy warning shown first)
  const [storageAck, setStorageAck] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(JOURNAL_CONSENT_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [temporaryMode, setTemporaryMode] = useState(false);

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [promptLang, setPromptLang] = useState<PromptLang>('en');
  const [showPrompts, setShowPrompts] = useState(false);

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedMoods, setSelectedMoods] = useState<MoodId[]>([]);
  const [promptUsed, setPromptUsed] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Confirmation dialogs for destructive actions
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Consent-gated AI Reflection state
  const [reflectOpen, setReflectOpen] = useState(false);
  const [reflectExcerpt, setReflectExcerpt] = useState('');
  const [reflectConsentChecked, setReflectConsentChecked] = useState(false);
  const [reflectMode, setReflectMode] = useState<SessionMode>('demo');
  const [reflectLoading, setReflectLoading] = useState(false);
  const [reflectError, setReflectError] = useState<string | null>(null);
  const [reflectionResult, setReflectionResult] = useState<JournalReflectionResponse | null>(null);

  useEffect(() => {
    if (!storageAck || temporaryMode) return;
    listJournalEntries()
      .then((items) => {
        setEntries(items);
        setStorageError(null);
      })
      .catch(() => {
        setStorageError(
          'Local browser storage could not be opened. You can still write temporarily in memory.',
        );
      });
  }, [storageAck, temporaryMode]);

  const handleAcceptLocalStorage = () => {
    try {
      window.localStorage.setItem(JOURNAL_CONSENT_KEY, 'true');
    } catch {
      // Proceed gracefully
    }
    setTemporaryMode(false);
    setStorageAck(true);
  };

  const resetEditor = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setSelectedMoods([]);
    setPromptUsed(null);
  };

  const handleSave = async () => {
    if (!body.trim()) return;
    const now = new Date().toISOString();
    const entry: JournalEntry = {
      id: editingId ?? makeEntryId(),
      title: title.trim() || 'Untitled reflection',
      body: body.trim(),
      moods: selectedMoods,
      promptUsed,
      createdAt:
        editingId ? entries.find((e) => e.id === editingId)?.createdAt ?? now : now,
      updatedAt: now,
      schemaVersion: 1,
    };

    if (temporaryMode || !storageAck) {
      setEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
      setSaveNotice('Kept temporarily in memory only — will clear when this tab closes.');
      resetEditor();
      return;
    }

    try {
      await saveJournalEntry(entry);
      setEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
      setStorageError(null);
      setSaveNotice('Saved locally in this browser (not encrypted or uploaded).');
      resetEditor();
    } catch {
      setStorageError('Could not save locally. Your text is still here in the editor.');
    }
  };

  const handleEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setBody(entry.body);
    setSelectedMoods(entry.moods);
    setPromptUsed(entry.promptUsed);
    setSaveNotice(null);
  };

  const handleDeleteEntry = async (id: string) => {
    if (!temporaryMode && storageAck) {
      await deleteJournalEntry(id).catch(() => {});
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (editingId === id) resetEditor();
    setConfirmDeleteId(null);
  };

  const handleClearAll = async () => {
    await clearAllJournalEntries().catch(() => {});
    setEntries([]);
    resetEditor();
    setConfirmClearAll(false);
    setSaveNotice('All local journal entries deleted.');
  };

  const openReflectDialog = () => {
    setReflectExcerpt(body.trim());
    setReflectConsentChecked(false);
    setReflectError(null);
    setReflectionResult(null);
    setReflectOpen(true);
    fetchHealth()
      .then((h) => setReflectMode(h.default_mode))
      .catch(() => {});
  };

  const handleRunReflection = async () => {
    if (!reflectConsentChecked || !reflectExcerpt.trim()) return;
    setReflectLoading(true);
    setReflectError(null);
    setReflectionResult(null);

    let tempSession: { session_id: string; session_token: string } | null = null;
    try {
      const sess = await createSession({
        mode: reflectMode,
        language: promptLang,
        region: 'IN',
      });
      tempSession = { session_id: sess.session_id, session_token: sess.session_token };
      const res = await reflectOnJournal({
        sessionId: sess.session_id,
        sessionToken: sess.session_token,
        selectedText: reflectExcerpt.trim(),
        explicitConsent: true,
        mode: reflectMode,
        language: promptLang,
      });
      setReflectionResult(res);
    } catch (err) {
      const apiErr = err instanceof MellowApiError ? err : null;
      setReflectError(
        apiErr?.message ?? 'Could not complete reflection right now. No fallback was applied.',
      );
    } finally {
      if (tempSession) {
        deleteSession({
          sessionId: tempSession.session_id,
          sessionToken: tempSession.session_token,
        }).catch(() => {});
      }
      setReflectLoading(false);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.body.toLowerCase().includes(q),
    );
  }, [entries, searchQuery]);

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
              Private Journal
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Local-first notebook — zero streaks, zero automatic AI analysis.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={() => downloadJsonFile('mellow-journal-all.json', { entries })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--text-muted)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export all</span>
          </button>
          <button
            type="button"
            onClick={openCompanion}
            className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            Companion
          </button>
        </div>
      </div>

      {/* Shared-device privacy warning before enabling persistent IndexedDB storage */}
      {!storageAck && !temporaryMode && (
        <div
          role="region"
          aria-label="Shared-device privacy notice"
          className="mt-5 rounded-3xl border border-[var(--peach)]/60 bg-[var(--peach-soft)]/70 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--peach)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text)]">
                Before saving entries in this browser
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Saved entries stay on this device in browser-local IndexedDB storage — they are
                never uploaded automatically. However, browser-local storage is{' '}
                <strong>not encrypted</strong>. On a shared or unlocked device, someone with access
                to this browser profile may be able to read them.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleAcceptLocalStorage}
                  className="cursor-pointer rounded-full bg-[var(--text)] px-4 py-1.5 font-medium text-[var(--bg)]"
                >
                  Save locally on this device
                </button>
                <button
                  type="button"
                  onClick={() => setTemporaryMode(true)}
                  className="cursor-pointer rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-1.5 font-medium text-[var(--text)]"
                >
                  Write temporarily (do not save)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {storageError && (
        <p role="alert" className="mt-4 rounded-2xl border border-[var(--peach)]/60 bg-[var(--peach-soft)]/60 px-4 py-2.5 text-xs text-[var(--text)]">
          {storageError}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Editorial Writing Canvas */}
        <section
          aria-label="Journal entry editor"
          className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-2"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional title…"
              maxLength={120}
              className="font-display min-w-0 flex-1 bg-transparent text-xl font-normal text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPrompts((p) => !p)}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {showPrompts ? 'Hide prompts' : 'Guided prompts'}
            </button>
          </div>

          {showPrompts && (
            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--text)]">Optional reflection prompts</p>
                <div className="flex gap-1 text-[11px]">
                  {(['en', 'te', 'te-roman'] as PromptLang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setPromptLang(l)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
                        promptLang === l
                          ? 'bg-[var(--lavender-soft)] font-medium text-[var(--text)]'
                          : 'text-[var(--text-subtle)]'
                      }`}
                    >
                      {l === 'en' ? 'EN' : l === 'te' ? 'తెలుగు' : 'Roman TE'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {JOURNAL_PROMPTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPromptUsed(p.text[promptLang])}
                    className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-left text-xs hover:border-[var(--lavender)]"
                  >
                    <p className="text-[10px] font-semibold tracking-wide text-[var(--text-subtle)] uppercase">
                      {p.categoryLabel}
                    </p>
                    <p className="mt-1 leading-relaxed text-[var(--text)]">{p.text[promptLang]}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {promptUsed && (
            <div className="mt-3 flex items-start justify-between gap-2 rounded-xl bg-[var(--lavender-soft)]/50 px-3 py-2 text-xs text-[var(--text-muted)]">
              <span>Prompt: {promptUsed}</span>
              <button
                type="button"
                aria-label="Remove prompt"
                onClick={() => setPromptUsed(null)}
                className="cursor-pointer text-[var(--text-subtle)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <label htmlFor="journal-body" className="sr-only">
            Write your journal entry
          </label>
          <textarea
            id="journal-body"
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write freely at your own pace. Nothing is sent anywhere unless you explicitly ask to reflect with AI…"
            className="mt-4 w-full resize-y rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--sage)] focus:outline-none"
          />

          {/* Optional mood tags */}
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Optional moods for this entry">
            {MOOD_OPTIONS.slice(0, 6).map((m) => {
              const active = selectedMoods.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setSelectedMoods((prev) =>
                      prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                    )
                  }
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    active
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {saveNotice && (
            <p className="mt-3 text-xs text-[var(--sage)]">{saveNotice}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!body.trim()}
                onClick={() => void handleSave()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{editingId ? 'Update entry' : temporaryMode ? 'Keep temporarily' : 'Save locally'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetEditor}
                  className="cursor-pointer rounded-full border border-[var(--border)] px-3.5 py-2 text-xs text-[var(--text-muted)]"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={!body.trim()}
              onClick={openReflectDialog}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--lavender)]/60 bg-[var(--lavender-soft)] px-4 py-2 text-xs font-medium text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reflect with AI</span>
            </button>
          </div>
        </section>

        {/* Saved Entries Sidebar */}
        <aside className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5" style={{ boxShadow: 'var(--shadow-soft)' }}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-normal text-[var(--text)]">
              Entries ({entries.length})
            </h2>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="cursor-pointer text-[11px] font-medium text-[var(--peach)] hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search entries locally…"
              aria-label="Search journal entries"
              className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-1.5 pr-3 pl-8 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--sage)] focus:outline-none"
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredEntries.length === 0 && (
              <p className="py-6 text-center text-xs text-[var(--text-subtle)]">
                No entries yet. Everything you write stays private to this browser unless you choose to share an excerpt.
              </p>
            )}
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left"
              >
                <p className="text-xs font-semibold text-[var(--text)]">{entry.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{entry.body}</p>
                <p className="mt-1.5 text-[10px] text-[var(--text-subtle)]">
                  {new Date(entry.updatedAt).toLocaleString()}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleEdit(entry)}
                    className="cursor-pointer font-medium text-[var(--sage)] hover:underline"
                  >
                    Open / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadJsonFile(`mellow-entry-${entry.id}.json`, entry)}
                    className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(entry.id)}
                    className="cursor-pointer text-[var(--peach)] hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Delete entry confirmation */}
      {confirmDeleteId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <h2 className="font-display text-lg text-[var(--text)]">Delete this entry?</h2>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              This removes the entry permanently from this browser.
            </p>
            <div className="mt-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="cursor-pointer rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[var(--text-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteEntry(confirmDeleteId)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--peach)] px-3.5 py-1.5 font-medium text-white"
              >
                <Trash2 className="h-3 w-3" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear all confirmation */}
      {confirmClearAll && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <h2 className="font-display text-lg text-[var(--text)]">Clear all journal entries?</h2>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Export first if you want a backup. This deletes all Mellow journal entries from this browser.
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
                onClick={() => void handleClearAll()}
                className="cursor-pointer rounded-full bg-[var(--peach)] px-3.5 py-1.5 font-medium text-white"
              >
                Clear all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Consent-Gated AI Reflection Modal */}
      {reflectOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="reflect-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 id="reflect-title" className="font-display text-xl text-[var(--text)]">
                  Consent-gated AI reflection
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Edit or redact the text below. Only this exact excerpt is sent — never other entries or chat history.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close reflection dialog"
                onClick={() => setReflectOpen(false)}
                className="cursor-pointer rounded-full bg-[var(--bg-soft)] p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex gap-2 text-xs">
              {(['demo', 'live'] as SessionMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setReflectMode(m)}
                  className={`cursor-pointer rounded-full border px-3 py-1 font-medium ${
                    reflectMode === m
                      ? 'border-[var(--lavender)] bg-[var(--lavender-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  {m === 'demo' ? 'Demo Mode' : 'Live AI (Gemini)'}
                </button>
              ))}
            </div>

            <label htmlFor="reflect-excerpt" className="mt-3 block text-xs font-medium text-[var(--text)]">
              Text to share for this single reflection
            </label>
            <textarea
              id="reflect-excerpt"
              rows={4}
              value={reflectExcerpt}
              onChange={(e) => setReflectExcerpt(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs leading-relaxed text-[var(--text)] focus:border-[var(--lavender)] focus:outline-none"
            />

            <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-xl bg-[var(--bg-soft)]/70 p-3 text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={reflectConsentChecked}
                onChange={(e) => setReflectConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[var(--sage)]"
              />
              <span>
                I explicitly consent to sending <strong>only the excerpt above</strong> for this
                one reflection request.{' '}
                {reflectMode === 'live'
                  ? 'It will be processed by Google Gemini under external provider data policies.'
                  : 'Demo Mode runs deterministically without calling Gemini.'}
              </span>
            </label>

            {reflectError && (
              <p role="alert" className="mt-3 rounded-xl border border-[var(--peach)]/60 bg-[var(--peach-soft)]/70 px-3 py-2 text-xs text-[var(--text)]">
                {reflectError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setReflectOpen(false)}
                className="cursor-pointer rounded-full border border-[var(--border)] px-4 py-2 text-[var(--text-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reflectConsentChecked || !reflectExcerpt.trim() || reflectLoading}
                onClick={() => void handleRunReflection()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 font-medium text-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {reflectLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Share &amp; reflect</span>
              </button>
            </div>

            {reflectionResult && (
              <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs">
                <p className="font-semibold text-[var(--text)]">
                  {reflectionResult.is_demo ? 'Demo Mode Reflection' : 'Live AI Reflection'}
                </p>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[var(--text)]">
                  {reflectionResult.reflection}
                </p>
                {reflectionResult.reflection_questions.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-muted)]">
                    {reflectionResult.reflection_questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                )}
                {reflectionResult.safety.support_resources.length > 0 && (
                  <SupportResourceCard
                    resources={reflectionResult.safety.support_resources}
                    isUrgent={reflectionResult.safety_route === 'safety_escalation'}
                  />
                )}
                <p className="mt-2 text-[11px] text-[var(--text-subtle)]">
                  {reflectionResult.disclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
