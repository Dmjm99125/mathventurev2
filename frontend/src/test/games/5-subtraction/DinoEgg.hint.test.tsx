import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDinoEggHint } from '@/components/games/5-subtraction/DinoEgg';
import { DinoEgg } from '@/components/games/5-subtraction/DinoEgg';

describe('DinoEgg free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the nest with the target egg count', () => {
    expect(getDinoEggHint(4)).toEqual({
      message: 'Look for the nest with 4 eggs.',
      targetCount: 4,
    });
  });

  it('reveals the hint after 6s of inactivity in Free Play and highlights the target nest', () => {
    vi.useFakeTimers();
    const { container } = render(<DinoEgg />);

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
    render(<DinoEgg allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
