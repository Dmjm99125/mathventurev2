import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FruitSubtraction, getFruitSubtractionHint } from '@/components/games/5-subtraction/FruitSubtraction';

describe('FruitSubtraction free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the number of fruit remaining', () => {
    expect(getFruitSubtractionHint(7, 3)).toEqual({
      message: 'Subtract 3 from 7: 7 - 3 = 4.',
      targetAnswer: 4,
    });
  });

  it('reveals the hint after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<FruitSubtraction />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<FruitSubtraction allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
