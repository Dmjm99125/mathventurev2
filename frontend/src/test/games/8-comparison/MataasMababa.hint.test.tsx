import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMataasMababaHint, MataasMababa } from '@/components/games/8-comparison/MataasMababa';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('MataasMababa free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for choosing the higher friend', () => {
    expect(getMataasMababaHint(true, 'right')).toEqual({
      message: 'Choose the friend higher in the sky.',
      targetSide: 'right',
    });
    expect(getMataasMababaHint(false, 'left')).toEqual({
      message: 'Choose the friend lower in the sky.',
      targetSide: 'left',
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the target friend', () => {
    vi.useFakeTimers();
    const { container } = render(<MataasMababa />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<MataasMababa allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
