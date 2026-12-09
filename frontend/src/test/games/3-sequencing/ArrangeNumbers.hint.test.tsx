import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArrangeNumbers,
  getArrangeNumbersHint,
} from '@/components/games/3-sequencing/ArrangeNumbers';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ArrangeNumbers free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the next number in sequence', () => {
    expect(getArrangeNumbersHint(0)).toEqual({
      message: 'Tap the next lowest number: 1!',
      targetNum: 1,
    });
    expect(getArrangeNumbersHint(3)).toEqual({
      message: 'Tap the next lowest number: 4!',
      targetNum: 4,
    });
    expect(getArrangeNumbersHint(5)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the next number', () => {
    vi.useFakeTimers();
    const { container } = render(<ArrangeNumbers allowSkip={true} />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));
    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Tap the next lowest number: 1!');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ArrangeNumbers allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
