import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  PlusCircle,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  MellowApiError,
  createSession,
  deleteSession,
  fetchHealth,
  recordActivityDecision,
  sendChatMessage,
  submitActivityFeedback,
  updateSessionEmotions,
} from '../../api/mellowApi';
import { MOOD_OPTIONS } from '../../data/phaseFeatures';
import { useMellowStore } from '../../store/useMellowStore';
import type {
  ActivityFeedbackValue,
  ChatMessageItem,
  EmotionHypothesis,
  LanguagePreference,
  SessionMode,
  SupportIntent,
} from '../../types/mellow';
import { AmbientOrb } from '../home/AmbientOrb';
import { AccessCodeGate } from '../auth/AccessCodeGate';
import { ActivityRecommendationList } from './ActivityRecommendationList';
import { EmotionChips } from './EmotionChips';
import { SupportResourceCard } from './SupportResourceCard';

const LANGUAGE_OPTIONS: { value: LanguagePreference; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'te', label: 'తెలుగు' },
  { value: 'te-roman', label: 'Roman Telugu' },
  { value: 'mixed', label: 'Mixed' },
];

const INTENT_OPTIONS: { value: SupportIntent; label: string }[] = [
  { value: 'listen', label: 'Just listen' },
  { value: 'advice', label: 'Gentle ideas' },
  { value: 'distraction', label: 'Quiet breather' },
];

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CompanionView() {
  const { selectedMoods, openHome, activeSession, setActiveSession, accessLocked, requireUnlock } = useMellowStore();
  const isRemoteBackend = Boolean((import.meta.env.VITE_API_BASE_URL ?? '').trim());

  const initialMoodLabels = useMemo(
    () =>
      MOOD_OPTIONS.filter((m) => selectedMoods.includes(m.id)).map((m) => m.label),
    [selectedMoods],
  );

  // Ephemeral in-memory session state (NEVER persisted to localStorage or URLs)
  const [mode, setMode] = useState<SessionMode>('demo');
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [language, setLanguage] = useState<LanguagePreference>('auto');
  const [supportIntent, setSupportIntent] = useState<SupportIntent | undefined>(undefined);

  const [sessionId, setSessionId] = useState<string | null>(() => activeSession?.sessionId ?? null);
  const [sessionToken, setSessionToken] = useState<string | null>(() => activeSession?.sessionToken ?? null);
  const [activeEmotions, setActiveEmotions] = useState<EmotionHypothesis[]>([]);
  const [declinedActivityIds, setDeclinedActivityIds] = useState<Set<string>>(new Set());
  const [acceptedActivityIds, setAcceptedActivityIds] = useState<Set<string>>(new Set());
  const [activityFeedback, setActivityFeedback] = useState<Record<string, ActivityFeedbackValue>>({});
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const [draft, setDraft] = useState('');
  const [initializing, setInitializing] = useState(false);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    code?: string;
    retryText?: string;
  } | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  const startNewSession = useCallback(
    async (requestedMode: SessionMode, passInitialMoods = true) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setInitializing(true);
      setErrorBanner(null);
      setStatusNote(null);

      try {
        const res = await createSession(
          {
            mode: requestedMode,
            language,
            region: 'IN',
            initialMoods: passInitialMoods ? initialMoodLabels : [],
          },
          controller.signal,
        );
        setSessionId(res.session_id);
        setSessionToken(res.session_token);
        setActiveSession({ sessionId: res.session_id, sessionToken: res.session_token });
        setMode(res.mode);
        setActiveEmotions(res.initial_emotions);
        setDeclinedActivityIds(new Set());
        setAcceptedActivityIds(new Set());
        setActivityFeedback({});
        setMessages([]);
        setStatusNote(
          res.is_demo
            ? 'Demo Mode active — responses are deterministic prototype replies, not live AI.'
            : 'Live Gemini session active — API errors never silently switch to Demo Mode.',
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const apiErr = err instanceof MellowApiError ? err : null;
        if (apiErr?.code === 'access_denied' || apiErr?.code === 'access_control_not_configured') {
          requireUnlock();
          return;
        }
        setSessionId(null);
        setSessionToken(null);
        setErrorBanner({
          code: apiErr?.code,
          message:
            apiErr?.message ??
            'Could not start a conversation session right now. Please try again.',
        });
      } finally {
        setInitializing(false);
      }
    },
    [initialMoodLabels, language, requireUnlock, setActiveSession],
  );

  useEffect(() => {
    const controller = new AbortController();
    const hasUnlockedSession = Boolean(activeSession?.sessionId && activeSession?.sessionToken);

    // Do NOT auto-call protected backend endpoints before user unlocks on hosted deployments
    if ((isRemoteBackend || accessLocked) && !hasUnlockedSession) {
      return () => {
        controller.abort();
      };
    }

    fetchHealth(controller.signal)
      .then((health) => {
        setAiAvailable(health.ai_enabled);
        const preferred = health.default_mode;
        setMode(preferred);
        if (hasUnlockedSession) {
          setStatusNote(
            preferred === 'demo'
              ? 'Demo Mode active — responses are deterministic prototype replies, not live AI.'
              : 'Live Gemini session active — API errors never silently switch to Demo Mode.',
          );
          return undefined;
        }
        return startNewSession(preferred, true);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!hasUnlockedSession) {
          setErrorBanner({
            message:
              err instanceof MellowApiError
                ? err.message
                : 'Unable to reach the Mellow backend right now. Local spaces (Music, Calm, Play, and Journal) still work offline.',
          });
        }
      });

    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const handleModeSwitch = async (nextMode: SessionMode) => {
    if (nextMode === mode && sessionId) return;
    // Cleanly delete old session if present (explicit mode switch requires new session)
    if (sessionId && sessionToken) {
      deleteSession({ sessionId, sessionToken }).catch(() => {
        // Ignore cleanup failure on switch
      });
    }
    await startNewSession(nextMode, activeEmotions.length > 0 || initialMoodLabels.length > 0);
  };

  const handleDeleteConversation = async () => {
    abortRef.current?.abort();
    if (!sessionId || !sessionToken) {
      setMessages([]);
      setActiveEmotions([]);
      return;
    }
    setDeleting(true);
    setErrorBanner(null);
    try {
      await deleteSession({ sessionId, sessionToken });
      setSessionId(null);
      setSessionToken(null);
      setActiveSession(null);
      setMessages([]);
      setActiveEmotions([]);
      setDeclinedActivityIds(new Set());
      setAcceptedActivityIds(new Set());
      setActivityFeedback({});
      setStatusNote('Conversation deleted from server memory and cleared from this tab.');
    } catch (err) {
      const apiErr = err instanceof MellowApiError ? err : null;
      setErrorBanner({
        message: apiErr?.message ?? 'Could not delete the session on the server.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || inFlightRef.current || initializing) return;

    if (!sessionId || !sessionToken) {
      setErrorBanner({
        message: 'Start a new session before sending a message.',
      });
      return;
    }

    inFlightRef.current = true;
    setSending(true);
    setErrorBanner(null);
    if (!textOverride) setDraft('');

    const userMsg: ChatMessageItem = {
      id: makeId(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    if (!textOverride) {
      setMessages((prev) => [...prev, userMsg]);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await sendChatMessage(
        {
          sessionId,
          sessionToken,
          message: text,
          mode,
          language: language === 'auto' ? undefined : language,
          supportIntent,
        },
        controller.signal,
      );

      const assistantMsg: ChatMessageItem = {
        id: makeId(),
        role: 'assistant',
        content: res.message || res.reply,
        createdAt: res.created_at,
        isDemo: res.is_demo,
        modelUsed: res.model_used,
        possibleEmotions: res.possible_emotions,
        emotionalIntensity: res.emotional_intensity,
        possibleTrigger: res.possible_trigger,
        needsConfirmation: res.needs_confirmation,
        conversationStrategy: res.conversation_strategy,
        suggestedActions: res.suggested_actions,
        safetyRoute: res.safety_route,
        supportResources: res.safety.support_resources,
        disclaimer: res.disclaimer,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const apiErr = err instanceof MellowApiError ? err : null;
      if (apiErr?.code === 'access_denied' || apiErr?.code === 'access_control_not_configured') {
        requireUnlock();
        return;
      }
      const isExpired = apiErr?.code === 'session_expired' || apiErr?.status === 401;
      setErrorBanner({
        code: apiErr?.code,
        message: isExpired
          ? 'Your session has expired. Start a new session to continue.'
          : apiErr?.message ?? 'Could not send your message. Please try again.',
        retryText: isExpired ? undefined : text,
      });
    } finally {
      inFlightRef.current = false;
      setSending(false);
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleConfirmEmotions = async (labels: string[]) => {
    if (!sessionId || !sessionToken) return;
    try {
      const res = await updateSessionEmotions({
        sessionId,
        sessionToken,
        confirmedEmotions: labels,
      });
      setActiveEmotions(res.active_emotions);
    } catch {
      setErrorBanner({ message: 'Could not update your feeling confirmation right now.' });
    }
  };

  const handleDismissEmotion = async (label: string) => {
    if (!sessionId || !sessionToken) return;
    try {
      const res = await updateSessionEmotions({
        sessionId,
        sessionToken,
        dismissedEmotions: [label],
      });
      setActiveEmotions(res.active_emotions);
      setMessages((prev) =>
        prev.map((m) =>
          m.possibleEmotions
            ? {
                ...m,
                possibleEmotions: m.possibleEmotions.filter(
                  (e) => e.label.toLowerCase() !== label.toLowerCase(),
                ),
              }
            : m,
        ),
      );
    } catch {
      setErrorBanner({ message: 'Could not dismiss that suggestion right now.' });
    }
  };

  const handleCorrectEmotions = async (labels: string[]) => {
    if (!sessionId || !sessionToken) return;
    try {
      const res = await updateSessionEmotions({
        sessionId,
        sessionToken,
        correctedEmotions: labels,
      });
      setActiveEmotions(res.active_emotions);
      setStatusNote(`Updated to what you shared: ${labels.join(', ')}.`);
    } catch {
      setErrorBanner({ message: 'Could not save your correction right now.' });
    }
  };

  const handleAcceptActivity = async (activityId: string) => {
    if (!sessionId || !sessionToken) return;
    try {
      const res = await recordActivityDecision({
        sessionId,
        sessionToken,
        activityId,
        decision: 'accept',
      });
      setAcceptedActivityIds(new Set(res.accepted_activities));
      setDeclinedActivityIds(new Set(res.declined_activities));
    } catch {
      setErrorBanner({ message: 'Could not record your choice right now.' });
    }
  };

  const handleDeclineActivity = async (activityId: string) => {
    if (!sessionId || !sessionToken) return;
    try {
      const res = await recordActivityDecision({
        sessionId,
        sessionToken,
        activityId,
        decision: 'decline',
      });
      setAcceptedActivityIds(new Set(res.accepted_activities));
      setDeclinedActivityIds(new Set(res.declined_activities));
    } catch {
      setErrorBanner({ message: 'Could not record your choice right now.' });
    }
  };

  const handleActivityFeedback = async (
    activityId: string,
    feedback: ActivityFeedbackValue,
  ) => {
    if (!sessionId || !sessionToken) return;
    try {
      await submitActivityFeedback({
        sessionId,
        sessionToken,
        activityId,
        feedback,
      });
      setActivityFeedback((prev) => ({ ...prev, [activityId]: feedback }));
    } catch {
      setErrorBanner({ message: 'Could not save your optional feedback right now.' });
    }
  };

  if ((isRemoteBackend || accessLocked) && !sessionId) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-6">
        <AccessCodeGate
          initialMoods={initialMoodLabels}
          onCancel={openHome}
          onUnlocked={(sess) => {
            setSessionId(sess.sessionId);
            setSessionToken(sess.sessionToken);
            setMode('demo');
            setStatusNote(
              'Demo Mode active — responses are deterministic prototype replies, not live AI.',
            );
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pt-4 pb-24 sm:px-6 md:pb-8">
      {/* Companion Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openHome}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>
          <div>
            <h1 className="font-display text-xl font-normal text-[var(--text)] sm:text-2xl">
              Companion
            </h1>
          </div>
        </div>

        {/* Explicit Mode Switch + Session Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Conversation mode"
            className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => void handleModeSwitch('demo')}
              aria-pressed={mode === 'demo'}
              className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
                mode === 'demo'
                  ? 'bg-[var(--lavender-soft)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              Demo Mode
            </button>
            <button
              type="button"
              onClick={() => void handleModeSwitch('live')}
              aria-pressed={mode === 'live'}
              title={aiAvailable ? 'Use live Gemini AI' : 'Live Gemini requires backend API key'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 font-medium transition-colors ${
                mode === 'live'
                  ? 'bg-[var(--sage-soft)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Live AI</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void startNewSession(mode, false)}
            disabled={initializing || sending}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-50"
            title="Start a new conversation"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">New</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDeleteConversation()}
            disabled={deleting || (!sessionId && messages.length === 0)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--peach)] hover:text-[var(--peach)] disabled:opacity-40"
            title="End and delete this conversation"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">End &amp; delete</span>
          </button>
        </div>
      </div>

      {/* Preferences Row (Language + Support Intent + Confirmed Feelings) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="mellow-lang-select" className="text-[var(--text-subtle)]">
            Language:
          </label>
          <select
            id="mellow-lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguagePreference)}
            className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text)] focus:border-[var(--sage)] focus:outline-none"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Preferred support style"
            className="ml-1 flex flex-wrap items-center gap-1"
          >
            {INTENT_OPTIONS.map((opt) => {
              const active = supportIntent === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setSupportIntent((prev) => (prev === opt.value ? undefined : opt.value))
                  }
                  className={`cursor-pointer rounded-full border px-2.5 py-1 font-medium transition-colors ${
                    active
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            mode === 'demo'
              ? 'border-[var(--lavender)]/50 bg-[var(--lavender-soft)] text-[var(--text)]'
              : 'border-[var(--sage)]/60 bg-[var(--sage-soft)] text-[var(--text)]'
          }`}
        >
          {mode === 'demo' ? 'Demo Mode (deterministic)' : 'Live AI (Gemini)'}
        </span>
      </div>

      {/* User-confirmed active emotion pills */}
      {activeEmotions.length > 0 && (
        <div
          className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs"
          aria-label="Feelings confirmed by you"
        >
          <span className="text-[var(--text-subtle)]">Shared by you:</span>
          {activeEmotions.map((emotion) => (
            <span
              key={emotion.label}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--sage)]/60 bg-[var(--sage-soft)] px-2.5 py-0.5 font-medium text-[var(--text)]"
            >
              <span>{emotion.label}</span>
              <span className="text-[10px] text-[var(--text-subtle)]">confirmed</span>
            </span>
          ))}
        </div>
      )}

      {/* Honest status banner */}
      {statusNote && (
        <p className="mt-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-3 py-2 text-xs text-[var(--text-muted)]">
          {statusNote}
        </p>
      )}

      {/* Error banner with retry or explicit Demo Mode choice */}
      {errorBanner && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--peach)]/70 bg-[var(--peach-soft)]/80 px-4 py-3 text-xs text-[var(--text)]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--peach)]" aria-hidden="true" />
            <span>{errorBanner.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {errorBanner.retryText && (
              <button
                type="button"
                onClick={() => void handleSend(errorBanner.retryText)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--text)] px-3 py-1 font-medium text-[var(--bg)]"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
            {!sessionId && (
              <button
                type="button"
                onClick={() => void startNewSession('demo', true)}
                className="cursor-pointer rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 font-medium text-[var(--text)]"
              >
                Use Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {/* Conversation Canvas */}
      <div
        className="mt-4 flex flex-1 flex-col gap-4 overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)]/70 p-4 sm:p-6"
        style={{ boxShadow: 'var(--shadow-soft)', minHeight: '22rem' }}
        aria-live="polite"
        aria-label="Conversation messages"
      >
        {messages.length === 0 && (
          <div className="my-auto flex flex-col items-center py-4 text-center">
            <div className="scale-75">
              <AmbientOrb />
            </div>
            <h2 className="font-display mt-1 text-2xl font-normal text-[var(--text)]">
              A quiet space to talk
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
              Share as little or as much as you like in English, Telugu, or Roman Telugu.
              Conversations stay in memory for this session only and can be deleted anytime.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
              {[
                'I just want someone to listen for a minute.',
                'I feel stressed about my studies today.',
                'Ivala konchem tired ga undi.',
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={!sessionId || sending || initializing}
                  onClick={() => void handleSend(starter)}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-soft)]/70 px-3 py-1.5 text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-40"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isSafetyUrgent = msg.safetyRoute === 'safety_escalation';
          const showSafetyCard =
            !isUser && msg.supportResources && msg.supportResources.length > 0;
          const showEmotionChips =
            !isUser &&
            !isSafetyUrgent &&
            msg.safetyRoute !== 'injection_refusal' &&
            msg.possibleEmotions &&
            msg.possibleEmotions.length > 0;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                  isUser
                    ? 'bg-[var(--sage-soft)] text-[var(--text)] border border-[var(--sage)]/40'
                    : 'bg-[var(--bg)] text-[var(--text)] border border-[var(--border)]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>

                {!isUser && msg.disclaimer && (
                  <p className="mt-2 border-t border-[var(--border)] pt-1.5 text-[11px] text-[var(--text-subtle)]">
                    {msg.isDemo ? 'Demo Mode' : 'Live AI'}
                    {msg.modelUsed ? ` · ${msg.modelUsed}` : ''}
                    {' · Not a medical or therapy service'}
                  </p>
                )}

                {showSafetyCard && msg.supportResources && (
                  <SupportResourceCard
                    resources={msg.supportResources}
                    isUrgent={isSafetyUrgent}
                  />
                )}

                {!isUser &&
                  !isSafetyUrgent &&
                  msg.safetyRoute !== 'injection_refusal' &&
                  msg.suggestedActions &&
                  msg.suggestedActions.length > 0 && (
                    <ActivityRecommendationList
                      recommendations={msg.suggestedActions}
                      declinedIds={declinedActivityIds}
                      acceptedIds={acceptedActivityIds}
                      feedbackById={activityFeedback}
                      onAccept={(id) => void handleAcceptActivity(id)}
                      onDecline={(id) => void handleDeclineActivity(id)}
                      onFeedback={(id, fb) => void handleActivityFeedback(id, fb)}
                      onRequestAnother={() =>
                        void handleSend('Could you suggest a different calm option?')
                      }
                      disabled={sending}
                    />
                  )}

                {showEmotionChips && msg.possibleEmotions && (
                  <EmotionChips
                    hypotheses={msg.possibleEmotions}
                    activeEmotions={activeEmotions}
                    possibleTrigger={msg.possibleTrigger}
                    needsConfirmation={msg.needsConfirmation}
                    onConfirm={handleConfirmEmotions}
                    onDismiss={handleDismissEmotion}
                    onCorrect={handleCorrectEmotions}
                    disabled={sending}
                  />
                )}
              </div>
            </div>
          );
        })}

        {(sending || initializing) && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--sage)]" aria-hidden="true" />
            <span>{initializing ? 'Preparing a quiet session…' : 'Listening and replying…'}</span>
          </div>
        )}

        <div ref={endOfMessagesRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="mt-3 flex items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2"
        style={{ boxShadow: 'var(--shadow-pill)' }}
      >
        <label htmlFor="mellow-composer" className="sr-only">
          Write a message to Mellow
        </label>
        <textarea
          id="mellow-composer"
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleComposerKeyDown}
          disabled={!sessionId || initializing}
          placeholder="Write what feels comfortable…"
          title="Press Enter to send, Shift+Enter for a newline"
          maxLength={2000}
          className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || !sessionId || sending || initializing}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--text)] text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </form>
    </div>
  );
}
