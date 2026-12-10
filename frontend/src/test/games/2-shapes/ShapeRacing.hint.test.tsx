import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeRacingHint,
  ShapeRacing,
} from '@/components/games/2-shapes/ShapeRacing';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShapeRacing free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target racer', () => {
    expect(getShapeRacingHint('Rectangle')).toEqual({
      message: 'Tap the glowing Rectangle racer on the track!',
      targetShape: 'Rectangle',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the target car', () => {
    vi.useFakeTimers();
    const { container } = render(<ShapeRacing />);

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
    render(<ShapeRacing allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
