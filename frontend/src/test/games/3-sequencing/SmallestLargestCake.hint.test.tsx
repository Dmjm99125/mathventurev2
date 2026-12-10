import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getSmallestLargestCakeHint,
  SmallestLargestCake,
} from '@/components/games/3-sequencing/SmallestLargestCake';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('SmallestLargestCake free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the smallest remaining cake', () => {
    expect(getSmallestLargestCakeHint(0)).toEqual({
      message: 'Tap the smallest cake left (1 layer)!',
      targetSize: 1,
    });
    expect(getSmallestLargestCakeHint(2)).toEqual({
      message: 'Tap the smallest cake left (3 layers)!',
      targetSize: 3,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the next cake', () => {
    vi.useFakeTimers();
    const { container } = render(<SmallestLargestCake allowSkip={true} />);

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
    render(<SmallestLargestCake allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
