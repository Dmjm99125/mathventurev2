import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSubtractionBalloonHint, SubtractionBalloon } from '@/components/games/5-subtraction/SubtractionBalloon';

describe('SubtractionBalloon free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the balloon with the answer', () => {
    expect(getSubtractionBalloonHint(8, 3)).toEqual({
      message: 'Subtract 3 from 8: 8 - 3 = 5.',
      targetAnswer: 5,
    });
  });

  it('reveals the hint after 6s of inactivity in Free Play and highlights the answer balloon', () => {
    vi.useFakeTimers();
    const { container } = render(<SubtractionBalloon />);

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
    render(<SubtractionBalloon allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
