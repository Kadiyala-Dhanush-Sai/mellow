import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import JournalView from '../components/journal/JournalView';
import PrivacyAndPrefsView from '../components/settings/PrivacyAndPrefsView';
import { MellowProvider } from '../store/useMellowStore';

describe('Phase 6 Private Journal, Consent-Gated Reflection & Privacy Centre', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows shared-device warning, supports temporary writing, XSS-safe rendering, and requires explicit consent before AI reflection', async () => {
    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/health')) {
        return new Response(
          JSON.stringify({
            status: 'ok',
            phase: '6',
            service: 'mellow-backend',
            ai_enabled: true,
            default_mode: 'demo',
            configured_model: 'gemini-3.5-flash-lite',
            message: 'ok',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/api/v1/sessions')) {
        return new Response(
          JSON.stringify({
            session_id: 'mly_j1',
            session_token: 'tok_j1',
            mode: 'demo',
            is_demo: true,
            language: 'en',
            region: 'IN',
            initial_emotions: [],
            expires_at: '2026-12-27T10:00:00Z',
            notice: 'Demo',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/api/v1/journal/reflect')) {
        return new Response(
          JSON.stringify({
            reflection: '[Demo Mode reflection] Gentle acknowledgement.',
            reflection_questions: ['What feels kindest today?'],
            mode: 'demo',
            is_demo: true,
            model_used: 'mellow-demo-deterministic',
            language: 'en',
            safety_route: 'standard',
            safety: { risk_level: 'none', action: 'allow', support_resources: [] },
            disclaimer: 'Demo reflection',
            stored_on_server: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchSpy);

    const user = userEvent.setup();
    render(
      <MellowProvider>
        <JournalView />
      </MellowProvider>,
    );

    // Shared-device privacy warning shown first
    expect(screen.getByRole('region', { name: /shared-device privacy notice/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /write temporarily/i }));

    // Write fictional text including an XSS-like string — rendered safely as text
    const bodyInput = screen.getByLabelText(/write your journal entry/i);
    await user.type(bodyInput, 'Calm evening <img src=x onerror=alert(1)>');
    await user.click(screen.getByRole('button', { name: /keep temporarily/i }));

    expect(screen.getByText(/Calm evening <img src=x onerror=alert\(1\)>/)).toBeInTheDocument();

    // Open Reflect with AI dialog — button MUST be disabled until explicit consent checked
    await user.type(bodyInput, 'A quiet pause after work.');
    await user.click(screen.getByRole('button', { name: /reflect with ai/i }));
    const sendBtn = screen.getByRole('button', { name: /share & reflect/i });
    expect(sendBtn).toBeDisabled();
    // Verify ZERO reflection request was sent before consent
    expect(fetchSpy.mock.calls.some(([u]) => String(u).includes('/journal/reflect'))).toBe(false);

    // Check explicit consent and send
    await user.click(screen.getByRole('checkbox'));
    expect(sendBtn).toBeEnabled();
    await user.click(sendBtn);

    await waitFor(() => {
      expect(screen.getByText(/gentle acknowledgement/i)).toBeInTheDocument();
    });
  });

  it('persists and resets personalization preferences in Privacy Centre', async () => {
    const user = userEvent.setup();
    render(
      <MellowProvider>
        <PrivacyAndPrefsView />
      </MellowProvider>,
    );

    expect(screen.getByRole('heading', { name: /preferences & privacy centre/i })).toBeInTheDocument();
    const langSelect = screen.getByLabelText(/preferred language/i);
    await user.selectOptions(langSelect, 'te-roman');
    expect(window.localStorage.getItem('mellow.preferences.v1')).toContain('te-roman');

    await user.click(screen.getByRole('button', { name: /reset preferences/i }));
    expect(langSelect).toHaveValue('auto');
  });
});
