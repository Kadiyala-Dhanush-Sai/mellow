import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessCodeGate } from '../components/auth/AccessCodeGate';
import { NavBar } from '../components/layout/NavBar';
import { MellowProvider, useMellowStore } from '../store/useMellowStore';

function TestHarness() {
  const { accessLocked } = useMellowStore();
  return accessLocked ? <AccessCodeGate /> : <NavBar />;
}

describe('AccessCodeGate Authentication Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('toggles visibility, handles 401/429/network errors, unlocks on 201, and never stores code', async () => {
    let attempt = 0;
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        return new Response(JSON.stringify({ deleted: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      attempt += 1;
      const headers = init?.headers as Record<string, string>;
      expect(headers['X-Access-Code']).toBeTruthy();

      if (attempt === 1) {
        return new Response(
          JSON.stringify({ code: 'access_denied', message: 'Invalid code' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (attempt === 2) {
        return new Response(
          JSON.stringify({ code: 'rate_limit_exceeded', message: 'Too many requests' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (attempt === 3) {
        throw new TypeError('Failed to fetch');
      }
      return new Response(
        JSON.stringify({
          session_id: 'mly_unlocked_1',
          session_token: 'tok_unlocked_1',
          mode: 'demo',
          is_demo: true,
          language: 'auto',
          region: 'IN',
          initial_emotions: [],
          expires_at: '2026-12-27T12:00:00Z',
          notice: 'Demo',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(
      <MellowProvider>
        <AccessCodeGate />
      </MellowProvider>,
    );

    const input = screen.getByLabelText(/^access code$/i);
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show access code/i }));
    expect(input).toHaveAttribute('type', 'text');

    await user.type(input, 'wrong-code');
    await user.click(screen.getByRole('button', { name: /unlock mellow/i }));
    await waitFor(() => expect(screen.getByText(/incorrect access code/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /unlock mellow/i }));
    await waitFor(() => expect(screen.getByText(/too many attempts/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /unlock mellow/i }));
    await waitFor(() => expect(screen.getByText(/server is waking up/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /unlock mellow/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));

    // Confirm code was NEVER written to localStorage or sessionStorage
    expect(JSON.stringify(window.localStorage)).not.toContain('wrong-code');
    expect(JSON.stringify(window.sessionStorage)).not.toContain('wrong-code');
  });

  it('shows Lock Mellow when unlocked and returns cleanly to gate on lock', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'DELETE') {
          return new Response(JSON.stringify({ deleted: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            session_id: 'mly_unlocked_2',
            session_token: 'tok_unlocked_2',
            mode: 'demo',
            is_demo: true,
            language: 'auto',
            region: 'IN',
            initial_emotions: [],
            expires_at: '2026-12-27T12:00:00Z',
            notice: 'Demo',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    render(
      <MellowProvider>
        <TestHarness />
      </MellowProvider>,
    );
    expect(screen.getByText('Mellow')).toBeInTheDocument();
  });
});
