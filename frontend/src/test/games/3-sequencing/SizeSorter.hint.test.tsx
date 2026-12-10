import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getSizeSorterHint,
  SizeSorter,
} from '@/components/games/3-sequencing/SizeSorter';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('SizeSorter free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for smallest-to-biggest and biggest-to-smallest modes', () => {
    expect(getSizeSorterHint([50, 80, 110], 0, 'smallToBig')).toEqual({
      message: 'Tap the glowing SMALLEST circle left!',
      targetSize: 50,
    });
    expect(getSizeSorterHint([170, 140, 110], 1, 'bigToSmall')).toEqual({
      message: 'Tap the glowing BIGGEST circle left!',
      targetSize: 140,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the next circle', () => {
    vi.useFakeTimers();
    const { container } = render(<SizeSorter allowSkip={true} />);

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
    render(<SizeSorter allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
