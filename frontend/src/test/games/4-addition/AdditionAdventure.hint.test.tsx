import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdditionAdventure,
  getAdditionAdventureHint,
} from '@/components/games/4-addition/AdditionAdventure';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('AdditionAdventure free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the story addition problem', () => {
    expect(getAdditionAdventureHint(3, 4, '🍌')).toEqual({
      message: 'Count 3 🍌 and 4 more 🍌 together: 7!',
      targetChoice: 7,
    });
  });

  it('shows the hint only after 6s of inactivity during active Free Play gameplay', () => {
    vi.useFakeTimers();
    const { container } = render(<AdditionAdventure />);

    fireEvent.click(screen.getByText('🐻'));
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
    render(<AdditionAdventure allowSkip={false} />);

    fireEvent.click(screen.getByText('🐻'));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
