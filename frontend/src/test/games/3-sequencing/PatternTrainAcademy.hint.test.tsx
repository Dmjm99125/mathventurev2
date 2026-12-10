import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getPatternTrainAcademyHint,
  PatternTrainAcademy,
} from '@/components/games/3-sequencing/PatternTrainAcademy';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('PatternTrainAcademy free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the active missing train car', () => {
    expect(getPatternTrainAcademyHint(['🍎', '🍐', '🍎', '🍐'], 2)).toEqual({
      message: 'Follow the repeating pattern — tap 🍎 for the active car!',
      targetChoice: '🍎',
    });
    expect(getPatternTrainAcademyHint(['🍎', '🍐'], null)).toBeNull();
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the matching choice', () => {
    vi.useFakeTimers();
    const { container } = render(<PatternTrainAcademy allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(150);
    });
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
    render(<PatternTrainAcademy allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
