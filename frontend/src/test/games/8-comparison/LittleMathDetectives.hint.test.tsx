import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getLittleMathDetectivesHint, LittleMathDetectives } from '@/components/games/8-comparison/LittleMathDetectives';
import { MATH_DETECTIVE_QUESTIONS } from '@/lib/games/math-detectives';

describe('LittleMathDetectives free-play idle hints', () => {
  beforeEach(() => {
    vi.stubGlobal('Audio', class {
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      preload = 'auto';
      play() {
        this.onended?.();
        return Promise.resolve();
      }
      pause() {}
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('builds a clue and target answer for the current statement', () => {
    expect(getLittleMathDetectivesHint(MATH_DETECTIVE_QUESTIONS[0])).toEqual({
      message: 'Compare the statement with the groups you counted.',
      targetAnswer: true,
    });
    expect(getLittleMathDetectivesHint(MATH_DETECTIVE_QUESTIONS[1]).targetAnswer).toBe(false);
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the matching answer', () => {
    vi.useFakeTimers();
    const { container } = render(<LittleMathDetectives allowSkip={true} />);

    fireEvent.click(screen.getByRole('button', { name: 'Magsimula' }));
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
    render(<LittleMathDetectives allowSkip={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Magsimula' }));
    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
