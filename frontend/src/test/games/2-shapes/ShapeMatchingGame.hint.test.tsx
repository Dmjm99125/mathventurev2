import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeMatchingHint,
  ShapeMatchingGame,
} from '@/components/games/2-shapes/ShapeMatchingGame';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShapeMatchingGame free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target shape', () => {
    expect(getShapeMatchingHint({ name: 'CIRCLE/BILOG', symbol: '●' })).toEqual({
      message: 'Tap the glowing CIRCLE/BILOG (●) button!',
      targetShapeName: 'CIRCLE/BILOG',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the target button', () => {
    vi.useFakeTimers();
    const { container } = render(<ShapeMatchingGame />);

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
    render(<ShapeMatchingGame allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
