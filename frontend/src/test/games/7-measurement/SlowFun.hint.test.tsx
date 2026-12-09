import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSlowFunHint, SlowFun } from '@/components/games/7-measurement/SlowFun';

const oscillator = {
  frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
};
const gain = {
  gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
  connect: vi.fn(),
};

describe('SlowFun free-play idle hints', () => {
  beforeEach(() => {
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

  it('builds a hint for finding the target size', () => {
    expect(getSlowFunHint('BIG')).toEqual({
      message: 'Find the BIG mole and tap it.',
      targetSize: 'BIG',
    });
    expect(getSlowFunHint('SMALL')).toEqual({
      message: 'Find the SMALL mole and tap it.',
      targetSize: 'SMALL',
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the current goal', () => {
    vi.useFakeTimers();
    const { container } = render(<SlowFun />);

    fireEvent.click(screen.getByRole('button', { name: /START/ }));
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent(/Find the (BIG|SMALL) mole and tap it\./);
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<SlowFun allowSkip={false} />);

    fireEvent.click(screen.getByRole('button', { name: /START/ }));
    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
