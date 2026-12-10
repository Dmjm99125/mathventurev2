import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BuildClock, getBuildClockHint } from '@/components/games/9-clock/BuildClock';

describe('BuildClock free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('targets the next available number and its empty clock position', () => {
    expect(getBuildClockHint({}, [4, 1, 2])).toEqual({
      message: 'Place 4 in its clock position.',
      targetNumber: 4,
    });
    expect(getBuildClockHint({ 1: 1 }, [2, 3]).targetNumber).toBe(2);
  });

  it('reveals a hint after 6s of Free Play inactivity and highlights the tile and slot', () => {
    vi.useFakeTimers();
    const { container } = render(<BuildClock allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(2);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<BuildClock allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
