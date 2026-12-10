import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getRainbowColorCatcherHint,
  RainbowColorCatcher,
} from '@/components/games/1-colors/RainbowColorCatcher';

describe('RainbowColorCatcher free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target color', () => {
    expect(getRainbowColorCatcherHint({ name: 'GREEN', value: '#22c55e' })).toEqual({
      message: 'Tap the glowing GREEN color square!',
      targetColorName: 'GREEN',
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the target square', () => {
    vi.useFakeTimers();
    const { container } = render(<RainbowColorCatcher />);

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
    render(<RainbowColorCatcher allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
