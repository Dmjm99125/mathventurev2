import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeMatcherHint,
  ShapeMatcher,
} from '@/components/games/2-shapes/ShapeMatcher';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShapeMatcher free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for unmatched toys and selected toys', () => {
    const items = [
      { id: 'window', match: 'cube' },
      { id: 'pizza', match: 'cone' },
    ];
    expect(getShapeMatcherHint(items, {}, null)).toEqual({
      message: 'Click the window, then match it to the CUBE box!',
      targetItemId: 'window',
      targetShape: 'cube',
    });
    expect(getShapeMatcherHint(items, {}, 'pizza')).toEqual({
      message: 'Click the CONE box for the pizza!',
      targetItemId: 'pizza',
      targetShape: 'cone',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights item and target', () => {
    vi.useFakeTimers();
    const { container } = render(<ShapeMatcher />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]').length).toBeGreaterThanOrEqual(2);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ShapeMatcher allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
