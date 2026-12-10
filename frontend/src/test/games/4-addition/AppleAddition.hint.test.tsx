import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppleAddition,
  getAppleAdditionHint,
} from '@/components/games/4-addition/AppleAddition';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('AppleAddition free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for counting left and right apple groups', () => {
    expect(getAppleAdditionHint(3, 2)).toEqual({
      message: 'Count 3 apples on the left and 2 on the right: 3 + 2 = 5!',
      answer: 5,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the input', () => {
    vi.useFakeTimers();
    const { container } = render(<AppleAddition />);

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
    render(<AppleAddition allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
