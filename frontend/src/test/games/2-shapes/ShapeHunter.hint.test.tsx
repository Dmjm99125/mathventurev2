import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeHunterHint,
  ShapeHunter,
} from '@/components/games/2-shapes/ShapeHunter';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShapeHunter free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a shape clue for each target shape', () => {
    expect(getShapeHunterHint('Triangle')).toEqual({
      message: 'Look for the shape with 3 sides and 3 corners!',
      targetShape: 'Triangle',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the matching shape', () => {
    vi.useFakeTimers();
    const { container } = render(<ShapeHunter />);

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
    render(<ShapeHunter allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
