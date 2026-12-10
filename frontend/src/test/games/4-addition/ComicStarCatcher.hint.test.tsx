import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ComicStarCatcher,
  getComicStarCatcherHint,
} from '@/components/games/4-addition/ComicStarCatcher';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ComicStarCatcher free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds step-by-step fuel loading hints', () => {
    expect(getComicStarCatcherHint({ num1: 3, num2: 2, leftCount: 0, rightCount: 0 })).toEqual({
      message: 'Tap ADD GOLD to load 3 more gold stars (0/3)!',
      highlightSide: 'left',
      highlightLaunch: false,
    });
    expect(getComicStarCatcherHint({ num1: 3, num2: 2, leftCount: 3, rightCount: 1 })).toEqual({
      message: 'Tap ADD PURPLE to load 1 more purple star (1/2)!',
      highlightSide: 'right',
      highlightLaunch: false,
    });
    expect(getComicStarCatcherHint({ num1: 3, num2: 2, leftCount: 3, rightCount: 2 })).toEqual({
      message: 'Fuel loaded (3 + 2 = 5)! Tap Launch Hyperdrive!',
      highlightSide: null,
      highlightLaunch: true,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the dispenser', () => {
    vi.useFakeTimers();
    const { container } = render(<ComicStarCatcher />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ComicStarCatcher allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
