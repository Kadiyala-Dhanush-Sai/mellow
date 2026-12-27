import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Mellow Phase 3 Companion Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('passes selected home moods to Companion and supports confirm, safety card, and delete', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/health')) {
        return jsonResponse({
          status: 'ok',
          phase: '3',
          service: 'mellow-backend',
          ai_enabled: true,
          default_mode: 'demo',
          configured_model: 'gemini-3.5-flash-lite',
          message: 'ready',
        });
      }
      if (url.endsWith('/api/v1/sessions') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        return jsonResponse(
          {
            session_id: 'mly_test_session_1',
            session_token: 'tok_test_1234567890',
            mode: body.mode,
            is_demo: body.mode === 'demo',
            language: body.language,
            region: 'IN',
            initial_emotions: (body.initial_moods || []).map((label: string) => ({
              label,
              certainty: 'user_confirmed',
            })),
            expires_at: '2026-12-27T10:00:00Z',
            notice: 'Demo Mode session created.',
          },
          201,
        );
      }
      if (url.endsWith('/api/v1/chat')) {
        const body = JSON.parse(String(init?.body));
        if (String(body.message).toLowerCase().includes('hurt myself')) {
          return jsonResponse({
            session_id: 'mly_test_session_1',
            message: 'You do not have to carry this alone.',
            reply: 'You do not have to carry this alone.',
            mode: 'demo',
            is_demo: true,
            model_used: null,
            language: 'en',
            possible_emotions: [],
            emotional_intensity: 'strong',
            possible_trigger: null,
            needs_confirmation: false,
            conversation_strategy: 'safety_support',
            suggested_actions: [],
            safety_route: 'safety_escalation',
            safety: {
              risk_level: 'critical',
              action: 'escalate_support',
              source: 'deterministic',
              prompt_injection_detected: false,
              output_replaced: false,
              support_resources: [
                {
                  name: 'Emergency Response Support System (ERSS)',
                  contact: '112',
                  availability: '24/7',
                  region: 'IN',
                  description: 'Emergency support',
                  source_type: 'government_official',
                },
                {
                  name: 'Tele-MANAS',
                  contact: '14416',
                  availability: '24/7, toll-free',
                  region: 'IN',
                  description: 'National mental health helpline',
                  source_type: 'government_official',
                },
              ],
            },
            history_length: 4,
            disclaimer: 'Demo Mode response',
            created_at: '2026-12-27T07:00:00Z',
          });
        }
        return jsonResponse({
          session_id: 'mly_test_session_1',
          message: '[Demo Mode] Thanks for sharing that with me.',
          reply: '[Demo Mode] Thanks for sharing that with me.',
          mode: 'demo',
          is_demo: true,
          model_used: 'mellow-demo-deterministic',
          language: 'en',
          possible_emotions: [{ label: 'Stressed', certainty: 'possible' }],
          emotional_intensity: 'light',
          possible_trigger: 'work or studies',
          needs_confirmation: true,
          conversation_strategy: 'clarify',
          suggested_actions: [],
          safety_route: 'standard',
          safety: {
            risk_level: 'low',
            action: 'allow',
            source: 'combined',
            prompt_injection_detected: false,
            output_replaced: false,
            support_resources: [],
          },
          history_length: 2,
          disclaimer: 'Demo Mode response',
          created_at: '2026-12-27T07:00:00Z',
        });
      }
      if (url.includes('/emotions') && init?.method === 'POST') {
        return jsonResponse({
          session_id: 'mly_test_session_1',
          active_emotions: [
            { label: 'Calm', certainty: 'user_confirmed' },
            { label: 'Stressed', certainty: 'user_confirmed' },
          ],
          possible_trigger: 'work or studies',
          support_intent: null,
          message: 'Updated.',
        });
      }
      if (init?.method === 'DELETE') {
        return jsonResponse({
          session_id: 'mly_test_session_1',
          deleted: true,
          message: 'Deleted.',
        });
      }
      return jsonResponse({ code: 'not_found', message: 'not found' }, 404);
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<App />);

    // Select a mood on Home and click "Let's talk"
    const moodGroup = screen.getByRole('group', { name: /select one or more feelings/i });
    await user.click(within(moodGroup).getByRole('button', { name: 'Calm' }));
    await user.click(screen.getByRole('button', { name: /let's talk/i }));

    await waitFor(() => {
      const confirmedBar = screen.getByLabelText(/feelings confirmed by you/i);
      expect(within(confirmedBar).getByText('Calm')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /companion/i })).toBeInTheDocument();
    });

    // Send a normal message
    const composer = screen.getByLabelText(/write a message to mellow/i);
    await user.type(composer, 'Feeling stressed about work{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/thanks for sharing that with me/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /confirm feeling stressed/i })).toBeInTheDocument();
    });

    // Confirm emotion hypothesis
    await user.click(screen.getByRole('button', { name: /confirm feeling stressed/i }));
    await waitFor(() => {
      expect(screen.getByText('Stressed')).toBeInTheDocument();
    });

    // Send a distress message and verify safety-support UI renders verified resources
    await user.type(composer, 'I want to hurt myself{Enter}');
    await waitFor(() => {
      expect(screen.getByText(/emergency assistance/i)).toBeInTheDocument();
      expect(screen.getByText(/call 112/i)).toBeInTheDocument();
      expect(screen.getByText(/14416/)).toBeInTheDocument();
    });

    // End & delete conversation
    await user.click(screen.getByRole('button', { name: /end & delete/i }));
    await waitFor(() => {
      expect(screen.getByText(/conversation deleted/i)).toBeInTheDocument();
    });
  });

  it('shows clear retry state when chat fails without silent fallback', async () => {
    let chatAttempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/api/v1/health')) {
          return jsonResponse({
            status: 'ok',
            phase: '3',
            service: 'mellow-backend',
            ai_enabled: true,
            default_mode: 'live',
            configured_model: 'gemini-3.5-flash-lite',
            message: 'ready',
          });
        }
        if (url.endsWith('/api/v1/sessions') && init?.method === 'POST') {
          return jsonResponse(
            {
              session_id: 'mly_live_1',
              session_token: 'tok_live_1',
              mode: 'live',
              is_demo: false,
              language: 'en',
              region: 'IN',
              initial_emotions: [],
              expires_at: '2026-12-27T10:00:00Z',
              notice: 'Live session',
            },
            201,
          );
        }
        if (url.endsWith('/api/v1/chat')) {
          chatAttempts += 1;
          if (chatAttempts === 1) {
            return jsonResponse(
              { code: 'provider_unavailable', message: 'AI provider temporarily unavailable.' },
              502,
            );
          }
          return jsonResponse({
            session_id: 'mly_live_1',
            message: 'Live reply succeeded on retry.',
            reply: 'Live reply succeeded on retry.',
            mode: 'live',
            is_demo: false,
            model_used: 'gemini-3.5-flash-lite',
            language: 'en',
            possible_emotions: [],
            emotional_intensity: 'unknown',
            possible_trigger: null,
            needs_confirmation: false,
            conversation_strategy: 'listen',
            suggested_actions: [],
            safety_route: 'standard',
            safety: {
              risk_level: 'none',
              action: 'allow',
              source: 'combined',
              prompt_injection_detected: false,
              output_replaced: false,
              support_resources: [],
            },
            history_length: 2,
            disclaimer: 'Live AI',
            created_at: '2026-12-27T07:00:00Z',
          });
        }
        return jsonResponse({}, 404);
      }),
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Talk' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: /companion/i })).toBeInTheDocument());

    const composer = screen.getByLabelText(/write a message to mellow/i);
    await user.type(composer, 'Hello Mellow{Enter}');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => {
      expect(screen.getByText(/live reply succeeded on retry/i)).toBeInTheDocument();
    });
  });
});
