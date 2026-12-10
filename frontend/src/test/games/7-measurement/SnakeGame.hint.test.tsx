import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSnakeGameHint, SnakeGame } from '@/components/games/7-measurement/SnakeGame';

const oscillator = {
  frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
};
const gain = {
  gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  connect: vi.fn(),
};

describe('SnakeGame free-play idle hints', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      roundRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    vi.stubGlobal('AudioContext', class {
      currentTime = 0;
      destination = {};
      createOscillator() { return oscillator; }
      createGain() { return gain; }
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('builds a hint for guiding the inchworm to food', () => {
    expect(getSnakeGameHint()).toEqual({
      message: 'Guide the inchworm toward the red food to grow longer.',
      target: 'canvas',
    });
    expect(getSnakeGameHint(true)).toEqual({
      message: 'Press Play Again, then guide the inchworm toward the red food.',
      target: 'restart',
    });
  });

  it('shows the hint after 6s of inactivity and highlights the restart control after a crash', () => {
    vi.useFakeTimers();
    const { container } = render(<SnakeGame />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2800);
    });
    expect(screen.getByText('Oh no! Bumped!')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Play Again/ })).toHaveAttribute('data-hint-highlighted', 'true');
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<SnakeGame allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
