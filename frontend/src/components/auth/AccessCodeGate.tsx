import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import {
  MellowApiError,
  clearRuntimeAccessCode,
  createSession,
  setRuntimeAccessCode,
} from '../../api/mellowApi';
import { useMellowStore } from '../../store/useMellowStore';
import { AmbientOrb } from '../home/AmbientOrb';

interface AccessCodeGateProps {
  title?: string;
  subtitle?: string;
  initialMoods?: string[];
  onUnlocked?: (session: { sessionId: string; sessionToken: string }) => void;
  onCancel?: () => void;
  cancelLabel?: string;
  compact?: boolean;
}

function mapAccessError(err: unknown): { title: string; detail: string } {
  if (err instanceof MellowApiError) {
    if (err.code === 'access_denied' || err.status === 401) {
      return {
        title: 'Incorrect access code',
        detail: 'Please check your access code and try again.',
      };
    }
    if (err.code === 'rate_limit_exceeded' || err.status === 429) {
      return {
        title: 'Too many attempts',
        detail: 'Please wait a minute before trying another access code.',
      };
    }
    if (err.code === 'access_control_not_configured') {
      return {
        title: 'Access protection unavailable',
        detail: 'The server access code is not configured right now.',
      };
    }
    if (err.code === 'session_expired') {
      return {
        title: 'Session expired',
        detail: 'Enter your access code again to start a fresh session.',
      };
    }
    if (err.code === 'timeout_error') {
      return {
        title: 'Backend timed out',
        detail:
          'The request timed out (free-tier hosting may be waking up). Please try again in a moment.',
      };
    }
    if (err.code === 'network_error' || err.status === 0) {
      return {
        title: 'Connection blocked or unreachable',
        detail:
          'The browser could not complete the request. This may be a network issue, CORS preflight rejection, or CSP restriction — local features still work offline.',
      };
    }
    return {
      title: 'Could not unlock feature',
      detail: err.message,
    };
  }
  return {
    title: 'Could not unlock feature',
    detail: 'An unexpected error occurred. Please try again.',
  };
}

export function AccessCodeGate({
  title = 'Unlock Companion',
  subtitle = 'Enter your access code to start a controlled Demo Mode session. Local spaces (Music, Calm, Play, and local Journal) work anytime without a code.',
  initialMoods = [],
  onUnlocked,
  onCancel,
  cancelLabel = 'Back to Sanctuary',
  compact = false,
}: AccessCodeGateProps) {
  const { unlockWithSession } = useMellowStore();
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{ title: string; detail: string } | null>(null);
  const inFlightRef = useRef(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || inFlightRef.current) return;

    inFlightRef.current = true;
    setSubmitting(true);
    setErrorInfo(null);

    try {
      setRuntimeAccessCode(trimmed);
      const res = await createSession({
        mode: 'demo',
        language: 'auto',
        region: 'IN',
        initialMoods,
      });
      setCode('');
      const info = {
        sessionId: res.session_id,
        sessionToken: res.session_token,
        mode: res.mode,
        isDemo: res.is_demo,
      };
      unlockWithSession(info);
      onUnlocked?.({ sessionId: res.session_id, sessionToken: res.session_token });
    } catch (err) {
      clearRuntimeAccessCode();
      setErrorInfo(mapAccessError(err));
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`mx-auto flex w-full max-w-md flex-col items-center text-center ${
        compact ? 'py-2' : 'px-4 py-8'
      }`}
    >
      {!compact && (
        <div className="mb-1 flex justify-center">
          <div className="scale-75">
            <AmbientOrb />
          </div>
        </div>
      )}

      <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-1 text-xs font-medium text-[var(--text-subtle)]">
        <Lock className="h-3 w-3 text-[var(--sage)]" aria-hidden="true" />
        <span>Controlled-access prototype · Demo Mode</span>
      </p>

      <h2 className="font-display mt-3 text-2xl font-normal tracking-tight text-[var(--text)] sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
        {subtitle}
      </p>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mt-5 w-full rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 p-5 text-left"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <label
          htmlFor="mellow-access-code"
          className="block text-xs font-medium text-[var(--text)]"
        >
          Access code
        </label>
        <div className="relative mt-2">
          <input
            id="mellow-access-code"
            type={showCode ? 'text' : 'password'}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (errorInfo) setErrorInfo(null);
            }}
            autoComplete="off"
            spellCheck={false}
            disabled={submitting}
            placeholder="Enter prototype access code"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] py-2.5 pr-11 pl-4 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--sage)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => setShowCode((prev) => !prev)}
            aria-label={showCode ? 'Hide access code' : 'Show access code'}
            className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--text)]"
          >
            {showCode ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {errorInfo && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-2xl border border-[var(--peach)]/60 bg-[var(--peach-soft)]/70 px-3.5 py-2.5 text-xs text-[var(--text)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--peach)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">{errorInfo.title}</p>
              <p className="mt-0.5 text-[var(--text-muted)]">{errorInfo.detail}</p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!code.trim() || submitting}
          className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--text)] px-4 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? 'Verifying…' : 'Unlock'}</span>
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-transparent px-4 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cancelLabel}</span>
          </button>
        )}

        <p className="mt-3 text-center text-[11px] leading-relaxed text-[var(--text-subtle)]">
          Stored in memory for this tab only. Never saved to browser storage.
        </p>
      </form>
    </div>
  );
}
