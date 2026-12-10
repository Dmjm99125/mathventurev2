import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BarnyardBalance, getBarnyardBalanceHint } from '@/components/games/8-comparison/BarnyardBalance';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('BarnyardBalance free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for choosing the heavier animal card', () => {
    expect(getBarnyardBalanceHint(true, false)).toEqual({
      message: 'Choose the heavier item.',
      targetSide: 'right',
    });
    expect(getBarnyardBalanceHint(false, true)).toEqual({
      message: 'Choose the lighter item.',
      targetSide: 'right',
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the target card', () => {
    vi.useFakeTimers();
    const { container } = render(<BarnyardBalance />);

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
    render(<BarnyardBalance allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
