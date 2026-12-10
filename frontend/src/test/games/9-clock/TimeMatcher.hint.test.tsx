import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeMatcher } from '@/components/games/9-clock/TimeMatcher';
import { getTimeMatcherHint } from '@/components/games/9-clock/timeMatcherHint';

describe('TimeMatcher free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('names and targets the hour shown on the current clock', () => {
    expect(getTimeMatcherHint(9)).toEqual({
      message: 'Choose 9:00.',
      targetHour: 9,
    });
  });

  it('reveals a hint after 6s of inactivity and highlights the matching answer', () => {
    vi.useFakeTimers();
    const { container } = render(<TimeMatcher allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<TimeMatcher allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
