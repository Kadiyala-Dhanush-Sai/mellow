import { render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('Mellow Phase 1 Home Experience', () => {
  it('renders branding, tagline, mood prompt, and AI disclosure', () => {
    render(<App />);
    expect(screen.getByText('Mellow')).toBeInTheDocument();
    expect(
      screen.getByText('A little space for everything you feel.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /how are you feeling today/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not a therapist or medical service/i),
    ).toBeInTheDocument();
  });

  it('supports selecting multiple moods and resetting them', async () => {
    const user = userEvent.setup();
    render(<App />);

    const moodGroup = screen.getByRole('group', {
      name: /select one or more feelings/i,
    });
    const calmBtn = within(moodGroup).getByRole('button', { name: 'Calm' });
    const tiredBtn = within(moodGroup).getByRole('button', {
      name: 'Emotionally exhausted',
    });

    await user.click(calmBtn);
    await user.click(tiredBtn);

    expect(calmBtn).toHaveAttribute('aria-pressed', 'true');
    expect(tiredBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Calm, Emotionally exhausted/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(calmBtn).toHaveAttribute('aria-pressed', 'false');
    expect(tiredBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('allows skipping mood selection gracefully', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /skip mood selection for now/i }),
    );
    expect(
      screen.getByText(/skipped for now — that is completely welcome/i),
    ).toBeInTheDocument();
  });

  it('toggles light and dark themes and updates document data-theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    const initialTheme = document.documentElement.getAttribute('data-theme');
    const toggleBtn = screen.getByRole('button', {
      name: /switch to (dark|light) theme/i,
    });
    await user.click(toggleBtn);
    const nextTheme = document.documentElement.getAttribute('data-theme');
    expect(nextTheme).not.toBe(initialTheme);
  });

  it('opens an honest phase preview dialog for unfinished features', async () => {
    const user = userEvent.setup();
    render(<App />);

    const exploreSection = screen.getByRole('region', {
      name: /spaces inside mellow/i,
    });
    await user.click(
      within(exploreSection).getByRole('button', { name: /^Private journal/i }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getAllByText(/Coming in Phase 6/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /return to home/i }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
