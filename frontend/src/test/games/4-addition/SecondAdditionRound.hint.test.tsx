import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getSecondAdditionRoundHint,
  SecondAdditionRound,
} from '@/components/games/4-addition/SecondAdditionRound';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('SecondAdditionRound free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for counting red and blue dots', () => {
    expect(getSecondAdditionRoundHint(3, 2)).toEqual({
      message: 'Count 3 red dots and 2 blue dots: 3 + 2 = 5!',
      targetChoice: 5,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<SecondAdditionRound />);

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
    render(<SecondAdditionRound allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
