import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FindTheShape,
  getFindTheShapeHint,
} from '@/components/games/2-shapes/FindTheShape';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('FindTheShape free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target shape', () => {
    expect(getFindTheShapeHint('🔺')).toEqual({
      message: 'Look for the glowing 🔺 shape below!',
      targetShape: '🔺',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the matching choice', () => {
    vi.useFakeTimers();
    const { container } = render(<FindTheShape />);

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
    render(<FindTheShape allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
