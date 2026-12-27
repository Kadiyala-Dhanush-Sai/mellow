import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CompanionView } from '../components/companion/CompanionView';
import { MellowProvider } from '../store/useMellowStore';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Phase 4 Consent-Before-Launch Recommendations & Feedback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('requires explicit consent to view steps, supports feedback, and honours decline', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/api/v1/health')) {
          return jsonResponse({
            status: 'ok',
            phase: '4',
            service: 'mellow-backend',
            ai_enabled: true,
            default_mode: 'demo',
            configured_model: 'gemini-3.5-flash-lite',
            message: 'ok',
          });
        }
        if (url.endsWith('/api/v1/sessions') && init?.method === 'POST') {
          return jsonResponse(
            {
              session_id: 'mly_p4_1',
              session_token: 'tok_p4_1',
              mode: 'demo',
              is_demo: true,
              language: 'en',
              region: 'IN',
              initial_emotions: [],
              expires_at: '2026-12-27T10:00:00Z',
              notice: 'Demo',
            },
            201,
          );
        }
        if (url.endsWith('/api/v1/chat')) {
          return jsonResponse({
            session_id: 'mly_p4_1',
            message: '[Demo Mode] Here are a couple of optional ideas.',
            reply: '[Demo Mode] Here are a couple of optional ideas.',
            mode: 'demo',
            is_demo: true,
            model_used: 'mellow-demo-deterministic',
            language: 'en',
            possible_emotions: [],
            emotional_intensity: 'light',
            possible_trigger: null,
            needs_confirmation: false,
            conversation_strategy: 'gentle_advice',
            suggested_actions: [
              {
                activity_id: 'breath_4_6_slow',
                title: 'Gentle 4–6 slow breath',
                description: 'Breathe in softly for 4 counts and out slowly for 6 counts.',
                duration_minutes: 2,
                reason: 'A gentle breathing pause with no forced breath-holding.',
                parameters: { inhale_seconds: 4, exhale_seconds: 6, hold_seconds: 0 },
                availability: 'guidance_only',
                destination: 'calm',
                required_consent: true,
                is_demo: true,
              },
              {
                activity_id: 'music_calm_ambience',
                title: 'Ambient rain & soft instrumental',
                description: 'Curated calm tracks with zero autoplay.',
                duration_minutes: 5,
                reason: 'A gentle soundscape preview.',
                parameters: { mood_profile: 'calm', autoplay: false },
                availability: 'coming_phase_5',
                destination: 'music',
                required_consent: true,
                is_demo: true,
              },
              {
                activity_id: 'untrusted_unknown_id',
                title: 'Should never render',
                description: 'Invalid ID',
                duration_minutes: 1,
                reason: 'Evil',
                parameters: {},
                availability: 'guidance_only',
                destination: 'calm',
                required_consent: true,
                is_demo: true,
              },
            ],
            tool_route: 'activity_recommendation',
            tools_used: ['select_breathing_exercise', 'recommend_music'],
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
            disclaimer: 'Demo Mode',
            created_at: '2026-12-27T07:00:00Z',
          });
        }
        if (url.endsWith('/activities/decision')) {
          const body = JSON.parse(String(init?.body));
          return jsonResponse({
            session_id: 'mly_p4_1',
            activity_id: body.activity_id,
            decision: body.decision,
            accepted_activities: body.decision === 'accept' ? [body.activity_id] : [],
            declined_activities: body.decision === 'decline' ? [body.activity_id] : [],
            message: 'ok',
          });
        }
        if (url.endsWith('/activities/feedback')) {
          const body = JSON.parse(String(init?.body));
          return jsonResponse({
            session_id: 'mly_p4_1',
            activity_id: body.activity_id,
            feedback: body.feedback,
            message: 'ok',
          });
        }
        return jsonResponse({}, 404);
      }),
    );

    const user = userEvent.setup();
    render(
      <MellowProvider>
        <CompanionView />
      </MellowProvider>,
    );

    await waitFor(() => expect(screen.getByLabelText(/write a message to mellow/i)).toBeEnabled());
    await user.type(
      screen.getByLabelText(/write a message to mellow/i),
      'Suggest calm music or breathing{Enter}',
    );

    await waitFor(() => {
      expect(screen.getByText('Gentle 4–6 slow breath')).toBeInTheDocument();
      expect(screen.getByText('Ambient rain & soft instrumental')).toBeInTheDocument();
      // Unknown activity ID is rejected by frontend trusted registry
      expect(screen.queryByText('Should never render')).not.toBeInTheDocument();
      // Steps are NOT shown before explicit consent
      expect(screen.queryByText(/gentle steps/i)).not.toBeInTheDocument();
    });

    // Accept breathing exercise -> reveals steps + optional feedback
    await user.click(screen.getByRole('button', { name: /start activity/i }));
    await waitFor(() => {
      expect(screen.getByText(/gentle steps/i)).toBeInTheDocument();
    });

    // Submit explicit feedback
    await user.click(screen.getByRole('button', { name: /helped a little/i }));
    await waitFor(() => {
      expect(screen.getByText(/noted as/i)).toBeInTheDocument();
    });

    // Decline the upcoming music activity
    await user.click(screen.getByRole('button', { name: /no thanks/i }));
    await waitFor(() => {
      expect(screen.getByText(/won't suggest it again/i)).toBeInTheDocument();
    });
  });
});
