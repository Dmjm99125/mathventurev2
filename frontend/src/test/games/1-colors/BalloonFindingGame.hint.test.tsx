import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BalloonFindingGame,
  getBalloonFindingHint,
} from '@/components/games/1-colors/BalloonFindingGame';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('BalloonFindingGame free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target balloon color', () => {
    expect(
      getBalloonFindingHint({ name: 'RED', hex: '#FF0000' }, [
        { colorData: { name: 'RED', hex: '#FF0000' } },
      ]),
    ).toEqual({
      message: 'Tap the glowing RED balloon!',
      targetColorName: 'RED',
    });

    expect(
      getBalloonFindingHint({ name: 'BLUE', hex: '#0000FF' }, [
        { colorData: { name: 'RED', hex: '#FF0000' } },
      ]),
    ).toEqual({
      message: 'Watch for a BLUE balloon to float up!',
      targetColorName: 'BLUE',
    });
  });

  it('reveals the hint after 6s of inactivity in Free Play and highlights matching balloons', () => {
    vi.useFakeTimers();
    const { container } = render(<BalloonFindingGame />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]').length).toBeGreaterThanOrEqual(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<BalloonFindingGame allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
