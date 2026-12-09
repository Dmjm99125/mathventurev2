import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getNumberMonsterHint, NumberMonster } from '@/components/games/6-numbers/NumberMonster';

describe('NumberMonster free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the snack pile with the target count', () => {
    expect(getNumberMonsterHint(6)).toEqual({
      message: 'Choose the pile with 6 snacks.',
      targetChoice: 6,
    });
  });

  it('reveals the hint after 6s of inactivity and highlights the matching snack pile', () => {
    vi.useFakeTimers();
    const { container } = render(<NumberMonster />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent(/Choose the pile with \d+ snacks\./);
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<NumberMonster allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
