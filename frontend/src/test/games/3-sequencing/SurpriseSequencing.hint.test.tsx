import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getSurpriseSequencingHint,
  SurpriseSequencing,
} from '@/components/games/3-sequencing/SurpriseSequencing';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('SurpriseSequencing free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the next sequence item', () => {
    expect(getSurpriseSequencingHint(['🍎', '🍊', '🍋'], 1)).toEqual({
      message: 'Tap the next item in the sequence: 🍊!',
      targetItem: '🍊',
    });
    expect(getSurpriseSequencingHint(['🍎', '🍊', '🍋'], 3)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the next item', () => {
    vi.useFakeTimers();
    const { container } = render(<SurpriseSequencing allowSkip={true} />);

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
    render(<SurpriseSequencing allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
