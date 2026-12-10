import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTinyBuilderRulerHint, TinyBuilderRuler } from '@/components/games/7-measurement/TinyBuilderRuler';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('TinyBuilderRuler free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for measuring the block length', () => {
    expect(getTinyBuilderRulerHint(4)).toEqual({
      message: 'Count to the 4-inch mark where the block ends.',
      targetChoice: 4,
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<TinyBuilderRuler />);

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
    render(<TinyBuilderRuler allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
