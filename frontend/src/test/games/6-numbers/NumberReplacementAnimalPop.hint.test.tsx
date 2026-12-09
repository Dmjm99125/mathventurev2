import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getNumberReplacementAnimalPopHint,
  NumberReplacementAnimalPop,
} from '@/components/games/6-numbers/NumberReplacementAnimalPop';
import { getNumberReplacementHint } from '@/components/games/6-numbers/NumberReplacementGame';

describe('NumberReplacementAnimalPop free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a replacement hint with the highlighted choice', () => {
    expect(getNumberReplacementHint(3, (target) => `Count ${target} animal friends!`)).toEqual({
      message: 'Count 3 animal friends!',
      targetChoice: 3,
    });
  });

  it('builds a themed animal count hint', () => {
    expect(getNumberReplacementAnimalPopHint(3)).toBe('Count 3 animal friends!');
  });

  it('reveals the themed hint after 6s of inactivity and highlights the matching number', () => {
    vi.useFakeTimers();
    const { container } = render(<NumberReplacementAnimalPop />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent(/Count \d+ animal friends!/);
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<NumberReplacementAnimalPop allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
