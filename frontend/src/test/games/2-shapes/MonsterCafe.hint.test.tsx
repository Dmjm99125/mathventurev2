import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getMonsterCafeHint,
  MonsterCafe,
} from '@/components/games/2-shapes/MonsterCafe';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('MonsterCafe free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the requested shape', () => {
    expect(
      getMonsterCafeHint('circle', [
        { name: 'ball', shape: 'circle' },
        { name: 'window', shape: 'square' },
      ]),
    ).toEqual({
      message: 'Feed the monster the ball — it has a circle shape!',
      targetShape: 'circle',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the matching food', () => {
    vi.useFakeTimers();
    const { container } = render(<MonsterCafe />);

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
    render(<MonsterCafe allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
