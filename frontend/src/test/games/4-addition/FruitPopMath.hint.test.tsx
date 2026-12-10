import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FruitPopMath,
  getFruitPopMathHint,
} from '@/components/games/4-addition/FruitPopMath';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('FruitPopMath free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for counting top and bottom fruits', () => {
    expect(getFruitPopMathHint(2, 4, '🍓')).toEqual({
      message: 'Count 2 🍓 on top and 4 🍓 on bottom: 2 + 4 = 6!',
      answer: 6,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the input', () => {
    vi.useFakeTimers();
    const { container } = render(<FruitPopMath />);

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
    render(<FruitPopMath allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
