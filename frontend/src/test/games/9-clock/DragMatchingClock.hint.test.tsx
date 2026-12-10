import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DragMatchingClock } from '@/components/games/9-clock/DragMatchingClock';
import { getDragMatchingClockHint } from '@/components/games/9-clock/dragMatchingClockHint';

describe('DragMatchingClock free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('names and targets the clock with the requested hour', () => {
    expect(getDragMatchingClockHint(6)).toEqual({
      message: 'Drag or tap the clock showing 6:00.',
      targetHour: 6,
    });
  });

  it('reveals a hint after 6s of inactivity and highlights the matching clock', () => {
    vi.useFakeTimers();
    const { container } = render(<DragMatchingClock allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<DragMatchingClock allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
