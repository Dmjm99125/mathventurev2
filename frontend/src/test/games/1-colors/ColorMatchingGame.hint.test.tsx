import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ColorMatchingGame,
  getColorMatchingHint,
} from '@/components/games/1-colors/ColorMatchingGame';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ColorMatchingGame free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a contextual hint for unselected and selected items', () => {
    const items = [
      { id: 'red-0', label: 'red strawberry', color: 'red', matched: false, quizWrong: false },
      { id: 'blue-1', label: 'blue fish', color: 'blue', matched: false, quizWrong: false },
    ];

    expect(getColorMatchingHint(items, null)).toEqual({
      message: 'Click the red strawberry, then match it to RED!',
      targetItemId: 'red-0',
      targetColorId: 'red',
    });

    expect(getColorMatchingHint(items, 'blue-1')).toEqual({
      message: 'Click the BLUE box for the blue fish!',
      targetItemId: 'blue-1',
      targetColorId: 'blue',
    });
  });

  it('shows the hint only after 6 seconds of inactivity in Free Play and highlights targets', () => {
    vi.useFakeTimers();
    const { container } = render(<ColorMatchingGame />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5500);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    const hintButton = screen.getByTestId('free-play-hint-button');
    fireEvent.click(hintButton);

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]').length).toBeGreaterThanOrEqual(2);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ColorMatchingGame allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
  });
});
