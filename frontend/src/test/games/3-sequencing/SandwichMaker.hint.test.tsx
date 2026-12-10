import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getSandwichMakerHint,
  SandwichMaker,
} from '@/components/games/3-sequencing/SandwichMaker';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('SandwichMaker free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the next sandwich ingredient', () => {
    expect(getSandwichMakerHint(['bread', 'cheese', 'bread'], 1)).toEqual({
      message: 'Pick Cheese (🧀) for layer #2!',
      targetIngredient: 'cheese',
    });
    expect(getSandwichMakerHint(['bread', 'cheese', 'bread'], 3)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the ingredient', () => {
    vi.useFakeTimers();
    const { container } = render(<SandwichMaker allowSkip={true} />);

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
    render(<SandwichMaker allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
