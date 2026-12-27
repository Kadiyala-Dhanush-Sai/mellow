import { AlertCircle, Eye, EyeOff, Loader2, Lock, Moon, Sun } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import {
  MellowApiError,
  clearRuntimeAccessCode,
  createSession,
  setRuntimeAccessCode,
} from '../../api/mellowApi';
import { useMellowStore } from '../../store/useMellowStore';
import { AmbientOrb } from '../home/AmbientOrb';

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
    if (err.code === 'network_error' || err.status === 0) {
      return {
        title: 'Server is waking up',
        detail:
          'Unable to reach the backend right now. On free-tier hosting it may take 30–60 seconds to wake up — please retry.',
      };
    }
    return {
      title: 'Could not unlock Mellow',
      detail: err.message,
    };
  }
  return {
    title: 'Could not unlock Mellow',
    detail: 'An unexpected error occurred. Please try again.',
  };
}

export function AccessCodeGate() {
  const { theme, toggleTheme, unlockWithSession } = useMellowStore();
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
      });
      setCode('');
      unlockWithSession({
        sessionId: res.session_id,
        sessionToken: res.session_token,
        mode: res.mode,
        isDemo: res.is_demo,
      });
    } catch (err) {
      clearRuntimeAccessCode();
      setErrorInfo(mapAccessError(err));
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="sanctuary-canvas relative flex min-h-svh flex-col items-center justify-center px-4 py-10">
      {/* Subtle organic background shapes matching Sanctuary Home */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.35]"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1440 900"
      >
        <path
          d="M-80 260 C160 120, 420 340, 620 220 C840 90, 1080 280, 1520 140 L1520 0 L-80 0 Z"
          fill="var(--sage-soft)"
          opacity="0.55"
        />
        <circle cx="1260" cy="720" r="260" fill="var(--lavender-soft)" opacity="0.45" />
        <ellipse cx="160" cy="790" rx="280" ry="180" fill="var(--peach-soft)" opacity="0.5" />
      </svg>

      {/* Theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      >
        {theme === 'light' ? (
          <Moon className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Sun className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      <main className="relative z-10 w-full max-w-md text-center">
        <div className="mx-auto flex justify-center">
          <div className="scale-90">
            <AmbientOrb />
          </div>
        </div>

        <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-1 text-xs font-medium text-[var(--text-subtle)]">
          <Lock className="h-3 w-3 text-[var(--sage)]" aria-hidden="true" />
          <span>Controlled-access prototype · Demo Mode</span>
        </p>

        <h1 className="font-display mt-3 text-3xl font-normal tracking-tight text-[var(--text)] sm:text-4xl">
          Welcome to Mellow
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          Enter your access code to continue. Your code stays in memory for this tab only and is
          never saved to browser storage.
        </p>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 p-5 text-left"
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
            <span>{submitting ? 'Verifying…' : 'Unlock Mellow'}</span>
          </button>

          <p className="mt-3 text-center text-[11px] leading-relaxed text-[var(--text-subtle)]">
            For authorized adult testers using fictional scenarios. Demo Mode is active — Live AI
            is disabled on this deployment.
          </p>
        </form>
      </main>
    </div>
  );
}
