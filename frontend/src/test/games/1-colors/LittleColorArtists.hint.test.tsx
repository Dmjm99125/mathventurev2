import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getLittleColorArtistsHint,
  LittleColorArtists,
} from '@/components/games/1-colors/LittleColorArtists';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('LittleColorArtists free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds progressive art hints based on used colors', () => {
    expect(getLittleColorArtistsHint({ hasDrawing: false, usedColors: [] })).toEqual({
      message: 'Draw or stamp on the canvas using at least 3 different colors!',
      targetColorValue: '#ef3434',
      highlightFinish: false,
    });

    expect(getLittleColorArtistsHint({ hasDrawing: true, usedColors: ['#ef3434'] }).message).toContain(
      '2 more colors needed',
    );
    expect(
      getLittleColorArtistsHint({
        hasDrawing: true,
        usedColors: ['#ef3434', '#ff8b23', '#ffdf24'],
      }).highlightFinish,
    ).toBe(true);
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights a color', () => {
    vi.useFakeTimers();
    const { container } = render(<LittleColorArtists />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]').length).toBeGreaterThanOrEqual(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<LittleColorArtists allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
