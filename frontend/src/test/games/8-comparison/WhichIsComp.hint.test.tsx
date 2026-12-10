import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWhichIsCompHint, WhichIsComp } from '@/components/games/8-comparison/WhichIsComp';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('WhichIsComp free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for choosing the heavier sea item', () => {
    expect(getWhichIsCompHint(true, [{ weight: 2 }, { weight: 50 }])).toEqual({
      message: 'Choose the heavier sea item.',
      targetIndex: 1,
    });
    expect(getWhichIsCompHint(false, [{ weight: 100 }, { weight: 2 }])).toEqual({
      message: 'Choose the lighter sea item.',
      targetIndex: 1,
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<WhichIsComp />);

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
    render(<WhichIsComp allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
