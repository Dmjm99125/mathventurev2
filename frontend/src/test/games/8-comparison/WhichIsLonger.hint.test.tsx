import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWhichIsLongerHint, WhichIsLonger } from '@/components/games/8-comparison/WhichIsLonger';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('WhichIsLonger free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for finding the longer caterpillar', () => {
    expect(getWhichIsLongerHint(3, 6)).toEqual({
      message: 'Choose the longer caterpillar.',
      targetIndex: 1,
    });
    expect(getWhichIsLongerHint(7, 2).targetIndex).toBe(0);
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the longer caterpillar', () => {
    vi.useFakeTimers();
    const { container } = render(<WhichIsLonger />);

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
    render(<WhichIsLonger allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
