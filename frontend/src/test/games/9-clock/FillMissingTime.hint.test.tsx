import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FillMissingTime } from '@/components/games/9-clock/FillMissingTime';
import { getFillMissingTimeHint } from '@/components/games/9-clock/fillMissingTimeHint';

describe('FillMissingTime free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('names and targets the missing hour', () => {
    expect(getFillMissingTimeHint(6)).toEqual({
      message: 'Place 6 in the missing time.',
      targetHour: 6,
    });
  });

  it('reveals a hint after 6s of inactivity and highlights the number and blank', () => {
    vi.useFakeTimers();
    const { container } = render(<FillMissingTime allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(2);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<FillMissingTime allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
