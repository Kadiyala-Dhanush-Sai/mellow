import type {
  ActivityFeedbackValue,
  ChatResponse,
  CreateSessionResponse,
  EmotionConfirmationResponse,
  HealthResponse,
  LanguagePreference,
  SessionMode,
  SupportIntent,
} from '../types/mellow';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

// Purely in-memory access code (NEVER persisted to localStorage, Vite env, URLs, or logs)
let runtimeAccessCode = '';

export function setRuntimeAccessCode(code: string): void {
  runtimeAccessCode = code.trim();
}

export function clearRuntimeAccessCode(): void {
  runtimeAccessCode = '';
}

export class MellowApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'MellowApiError';
    this.code = code;
    this.status = status;
  }
}

const DEFAULT_TIMEOUT_MS = 25000;

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const extraHeaders: Record<string, string> = {};
  if (runtimeAccessCode) {
    extraHeaders['X-Access-Code'] = runtimeAccessCode;
  }

  const timeoutController = new AbortController();
  let timedOut = false;
  const timerId = window.setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, timeoutMs);

  const externalSignal = options.signal;
  const onExternalAbort = () => timeoutController.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timerId);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: timeoutController.signal,
      headers: {
        'Content-Type': 'application/json',
        ...extraHeaders,
        ...(options.headers ?? {}),
      },
    });
  } catch (err) {
    if (timedOut) {
      throw new MellowApiError(
        'timeout_error',
        'The backend did not respond in time (it may be waking up from free-tier sleep). Please try again shortly.',
        0,
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new MellowApiError(
      'network_error',
      'Could not connect to the Mellow backend. Check your internet connection, CORS policy, or whether the backend service is running.',
      0,
    );
  } finally {
    window.clearTimeout(timerId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    const errObj =
      data && typeof data === 'object'
        ? (data as { code?: string; message?: string })
        : {};
    throw new MellowApiError(
      errObj.code ?? 'request_failed',
      errObj.message ?? 'The request could not be completed. Please try again.',
      response.status,
    );
  }

  return data as T;
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/v1/health', { method: 'GET', signal });
}

export function createSession(
  params: {
    mode: SessionMode;
    language: LanguagePreference;
    region?: string;
    initialMoods?: string[];
  },
  signal?: AbortSignal,
): Promise<CreateSessionResponse> {
  return requestJson<CreateSessionResponse>('/api/v1/sessions', {
    method: 'POST',
    signal,
    body: JSON.stringify({
      mode: params.mode,
      language: params.language,
      region: params.region ?? 'IN',
      initial_moods: params.initialMoods ?? [],
    }),
  });
}

export function sendChatMessage(
  params: {
    sessionId: string;
    sessionToken: string;
    message: string;
    mode: SessionMode;
    language?: LanguagePreference;
    supportIntent?: SupportIntent;
  },
  signal?: AbortSignal,
): Promise<ChatResponse> {
  return requestJson<ChatResponse>('/api/v1/chat', {
    method: 'POST',
    signal,
    headers: {
      'X-Session-Token': params.sessionToken,
    },
    body: JSON.stringify({
      session_id: params.sessionId,
      message: params.message,
      mode: params.mode,
      language: params.language,
      support_intent: params.supportIntent,
    }),
  });
}

export function updateSessionEmotions(
  params: {
    sessionId: string;
    sessionToken: string;
    confirmedEmotions?: string[];
    dismissedEmotions?: string[];
    correctedEmotions?: string[];
    possibleTrigger?: string | null;
    supportIntent?: SupportIntent;
  },
  signal?: AbortSignal,
): Promise<EmotionConfirmationResponse> {
  return requestJson<EmotionConfirmationResponse>(
    `/api/v1/sessions/${encodeURIComponent(params.sessionId)}/emotions`,
    {
      method: 'POST',
      signal,
      headers: {
        'X-Session-Token': params.sessionToken,
      },
      body: JSON.stringify({
        confirmed_emotions: params.confirmedEmotions ?? [],
        dismissed_emotions: params.dismissedEmotions ?? [],
        corrected_emotions: params.correctedEmotions ?? [],
        possible_trigger: params.possibleTrigger ?? null,
        support_intent: params.supportIntent,
      }),
    },
  );
}

export function recordActivityDecision(
  params: {
    sessionId: string;
    sessionToken: string;
    activityId: string;
    decision: 'accept' | 'decline';
  },
  signal?: AbortSignal,
): Promise<{
  session_id: string;
  activity_id: string;
  decision: 'accept' | 'decline';
  accepted_activities: string[];
  declined_activities: string[];
  message: string;
}> {
  return requestJson(
    `/api/v1/sessions/${encodeURIComponent(params.sessionId)}/activities/decision`,
    {
      method: 'POST',
      signal,
      headers: { 'X-Session-Token': params.sessionToken },
      body: JSON.stringify({
        activity_id: params.activityId,
        decision: params.decision,
      }),
    },
  );
}

export function submitActivityFeedback(
  params: {
    sessionId: string;
    sessionToken: string;
    activityId: string;
    feedback: ActivityFeedbackValue;
  },
  signal?: AbortSignal,
): Promise<{
  session_id: string;
  activity_id: string;
  feedback: ActivityFeedbackValue;
  message: string;
}> {
  return requestJson(
    `/api/v1/sessions/${encodeURIComponent(params.sessionId)}/activities/feedback`,
    {
      method: 'POST',
      signal,
      headers: { 'X-Session-Token': params.sessionToken },
      body: JSON.stringify({
        activity_id: params.activityId,
        feedback: params.feedback,
      }),
    },
  );
}

export interface JournalReflectionResponse {
  reflection: string;
  reflection_questions: string[];
  mode: SessionMode;
  is_demo: boolean;
  model_used: string | null;
  language: LanguagePreference;
  safety_route: string;
  safety: {
    risk_level: string;
    action: string;
    support_resources: Array<{
      name: string;
      contact: string;
      availability: string;
      region: string;
      description: string;
      source_type: 'government_official' | 'verified_directory';
    }>;
  };
  disclaimer: string;
  stored_on_server: false;
}

export function reflectOnJournal(
  params: {
    sessionId: string;
    sessionToken: string;
    selectedText: string;
    explicitConsent: boolean;
    mode: SessionMode;
    language: LanguagePreference;
  },
  signal?: AbortSignal,
): Promise<JournalReflectionResponse> {
  return requestJson<JournalReflectionResponse>('/api/v1/journal/reflect', {
    method: 'POST',
    signal,
    headers: { 'X-Session-Token': params.sessionToken },
    body: JSON.stringify({
      session_id: params.sessionId,
      selected_text: params.selectedText,
      explicit_consent: params.explicitConsent,
      mode: params.mode,
      language: params.language,
    }),
  });
}

export function deleteSession(
  params: {
    sessionId: string;
    sessionToken: string;
  },
  signal?: AbortSignal,
): Promise<{ session_id: string; deleted: boolean; message: string }> {
  return requestJson<{ session_id: string; deleted: boolean; message: string }>(
    `/api/v1/sessions/${encodeURIComponent(params.sessionId)}`,
    {
      method: 'DELETE',
      signal,
      headers: {
        'X-Session-Token': params.sessionToken,
      },
    },
  );
}
