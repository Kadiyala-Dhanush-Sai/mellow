import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import MusicSanctuaryView from '../components/music/MusicSanctuaryView';
import CalmSpaceView from '../components/calm/CalmSpaceView';
import PlaySpaceView from '../components/play/PlaySpaceView';
import { generateSolvableBoard } from '../components/play/SlidingPuzzleGame';
import { CURATED_MUSIC_CATALOGUE } from '../data/musicCatalogue';
import { TRUSTED_ACTIVITY_REGISTRY } from '../data/activityRegistry';
import { MellowProvider } from '../store/useMellowStore';

function isSolvable3x3(board: number[]): boolean {
  const arr = board.filter((v) => v !== 0);
  let inv = 0;
  for (let i = 0; i < arr.length; i += 1) {
    for (let j = i + 1; j < arr.length; j += 1) {
      if (arr[i] > arr[j]) inv += 1;
    }
  }
  return inv % 2 === 0;
}

describe('Phase 5 Sanctuary Spaces', () => {
  it('validates curated music catalogue and activity registry availability', () => {
    const langs = new Set(CURATED_MUSIC_CATALOGUE.map((t) => t.language));
    expect(langs.has('Telugu')).toBe(true);
    expect(langs.has('Hindi')).toBe(true);
    expect(langs.has('English')).toBe(true);
    expect(CURATED_MUSIC_CATALOGUE.every((t) => t.externalUrl.startsWith('https://www.youtube.com/'))).toBe(true);
    expect(TRUSTED_ACTIVITY_REGISTRY.music_calm_ambience.availability).toBe('available');
    expect(TRUSTED_ACTIVITY_REGISTRY.game_bubble_pop.availability).toBe('available');
    expect(TRUSTED_ACTIVITY_REGISTRY.journal_free_write.availability).toBe('available');
  });

  it('renders Music Sanctuary filters and ambient mixer controls with zero autoplay', async () => {
    const user = userEvent.setup();
    render(
      <MellowProvider>
        <MusicSanctuaryView />
      </MellowProvider>,
    );
    expect(screen.getByRole('heading', { name: /music sanctuary/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /stop all/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Telugu' }));
    expect(screen.getByText(/Vennelave Vennelave/i)).toBeInTheDocument();
  });

  it('renders Calm Space tabs including breathing, grounding, and reflection timer', async () => {
    const user = userEvent.setup();
    render(
      <MellowProvider>
        <CalmSpaceView />
      </MellowProvider>,
    );
    expect(screen.getByRole('heading', { name: /calm space/i })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /5–4–3–2–1 grounding/i }));
    expect(screen.getByText('See')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next step/i }));
    expect(screen.getByText('Feel')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /quiet timer/i }));
    expect(screen.getByText('3:00')).toBeInTheDocument();
  });

  it('renders all seven non-competitive mini-games, verifies mechanics, and generates solvable puzzles', async () => {
    for (let i = 0; i < 10; i += 1) {
      expect(isSolvable3x3(generateSolvableBoard(3, 24))).toBe(true);
    }

    const user = userEvent.setup();
    render(
      <MellowProvider>
        <PlaySpaceView />
      </MellowProvider>,
    );
    const tabs = [
      'Bubble popping',
      'Colour matching',
      'Memory cards',
      'Free drawing',
      'Virtual garden',
      'Simple puzzle',
      'Pattern maker',
    ];
    for (const label of tabs) {
      await user.click(screen.getByRole('tab', { name: label }));
      expect(screen.getByRole('heading', { name: label })).toBeInTheDocument();
    }

    // Verify bubble-popping mechanic works (not just opening tab)
    await user.click(screen.getByRole('tab', { name: 'Bubble popping' }));
    const beforeBubbles = screen.getAllByRole('button', { name: 'Pop soft bubble' }).length;
    await user.click(screen.getAllByRole('button', { name: 'Pop soft bubble' })[0]);
    expect(screen.getAllByRole('button', { name: 'Pop soft bubble' }).length).toBe(beforeBubbles - 1);

    // Verify virtual garden planting mechanic works
    await user.click(screen.getByRole('tab', { name: 'Virtual garden' }));
    await user.click(screen.getByRole('button', { name: 'Empty plot 1' }));
    expect(screen.getByRole('button', { name: /Plot 1: Sprout/i })).toBeInTheDocument();
  });
});
