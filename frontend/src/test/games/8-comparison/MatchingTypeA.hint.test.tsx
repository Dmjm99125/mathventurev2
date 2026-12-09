import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMatchingTypeAHint, MatchingTypeA, type CardData } from '@/components/games/8-comparison/MatchingTypeA';

const cards: CardData[] = [
  { id: 'upper_A', value: 'A', pair: 'a', isMatched: false },
  { id: 'lower_A', value: 'a', pair: 'A', isMatched: false },
  { id: 'upper_B', value: 'B', pair: 'b', isMatched: false },
  { id: 'lower_B', value: 'b', pair: 'B', isMatched: false },
];

describe('MatchingTypeA free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('suggests an available matching pair when no card is flipped', () => {
    expect(getMatchingTypeAHint(cards, [])).toEqual({
      message: 'Find matching uppercase and lowercase letters.',
      targetIds: ['upper_A', 'lower_A'],
    });
  });

  it('points to the matching card when one card is already flipped', () => {
    expect(getMatchingTypeAHint(cards, ['upper_B'])).toEqual({
      message: 'Find the card that matches B.',
      targetIds: ['lower_B'],
    });
  });

  it('shows a hint after 6s of inactivity in Free Play and highlights the matching pair', () => {
    vi.useFakeTimers();
    const { container } = render(<MatchingTypeA allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));
    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(2);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<MatchingTypeA allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
