import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShortestLongestHint,
  ShortestLongest,
} from '@/components/games/3-sequencing/ShortestLongest';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShortestLongest free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the shortest remaining caterpillar', () => {
    expect(getShortestLongestHint(0)).toEqual({
      message: 'Tap the shortest remaining caterpillar (3 segments)!',
      targetSize: 3,
    });
    expect(getShortestLongestHint(4)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the caterpillar', () => {
    vi.useFakeTimers();
    const { container } = render(<ShortestLongest allowSkip={true} />);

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
    render(<ShortestLongest allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
