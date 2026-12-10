import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArrangeLetters,
  getArrangeLettersHint,
} from '@/components/games/3-sequencing/ArrangeLetters';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ArrangeLetters free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the next letter in order', () => {
    expect(getArrangeLettersHint(['C', 'D', 'E', 'F'], 1)).toEqual({
      message: 'Tap the next letter in alphabetical order: D!',
      targetLetter: 'D',
    });
    expect(getArrangeLettersHint(['C', 'D', 'E', 'F'], 4)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the next letter', () => {
    vi.useFakeTimers();
    const { container } = render(<ArrangeLetters allowSkip={true} />);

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
    render(<ArrangeLetters allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
