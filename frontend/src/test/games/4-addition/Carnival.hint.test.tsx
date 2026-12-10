import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Carnival,
  getCarnivalHint,
} from '@/components/games/4-addition/Carnival';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('Carnival free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for counting carnival balloons', () => {
    expect(getCarnivalHint(3, 5, '🎈', '🔵')).toEqual({
      message: 'Count 3 🎈 and 5 🔵 balloons: 3 + 5 = 8!',
      targetChoice: 8,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<Carnival />);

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
    render(<Carnival allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
