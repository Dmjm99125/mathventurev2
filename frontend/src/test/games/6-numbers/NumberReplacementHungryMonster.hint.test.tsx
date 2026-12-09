import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getNumberReplacementHungryMonsterHint,
  NumberReplacementHungryMonster,
} from '@/components/games/6-numbers/NumberReplacementHungryMonster';

describe('NumberReplacementHungryMonster free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a themed snack count hint', () => {
    expect(getNumberReplacementHungryMonsterHint(4)).toBe('Give the monster 4 snacks!');
  });

  it('reveals the themed hint after 6s of inactivity and highlights the matching number', () => {
    vi.useFakeTimers();
    const { container } = render(<NumberReplacementHungryMonster />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent(/Give the monster \d+ snacks!/);
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<NumberReplacementHungryMonster allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
