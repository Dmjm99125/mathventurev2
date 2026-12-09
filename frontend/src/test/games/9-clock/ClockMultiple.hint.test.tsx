import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClockMultiple, getClockMultipleHint } from '@/components/games/9-clock/ClockMultiple';

describe('ClockMultiple free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('names and targets the requested clock hour', () => {
    expect(getClockMultipleHint(3)).toEqual({
      message: "Choose the clock showing three o'clock.",
      targetHour: 3,
    });
  });

  it('reveals a hint after 6s of inactivity and highlights the correct clock', () => {
    vi.useFakeTimers();
    const { container } = render(<ClockMultiple allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ClockMultiple allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
