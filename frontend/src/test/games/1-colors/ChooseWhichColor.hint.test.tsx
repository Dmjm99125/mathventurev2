import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ChooseWhichColor,
  getChooseWhichColorHint,
} from '@/components/games/1-colors/ChooseWhichColor';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ChooseWhichColor free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint identifying the correct option', () => {
    expect(
      getChooseWhichColorHint({
        prompt: 'I click kung alin sa mga larawan ang kulay&nbspred/pula',
        options: [{ isCorrect: false }, { isCorrect: true }],
      }),
    ).toEqual({
      message: 'Look at the glowing picture (red/pula) — option #2!',
      targetOptionIndex: 1,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<ChooseWhichColor />);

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
    render(<ChooseWhichColor allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
