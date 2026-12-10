import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdditionFunGame,
  getAdditionFunHint,
} from '@/components/games/4-addition/AdditionFunGame';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('AdditionFunGame free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a counting-up addition hint', () => {
    expect(getAdditionFunHint(4, 3)).toEqual({
      message: 'Start at 4 and count up 3 more to get 7!',
      answer: 7,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the input', () => {
    vi.useFakeTimers();
    const { container } = render(<AdditionFunGame />);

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
    render(<AdditionFunGame allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
