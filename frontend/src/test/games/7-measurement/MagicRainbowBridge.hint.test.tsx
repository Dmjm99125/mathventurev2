import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMagicRainbowBridgeHint, MagicRainbowBridge } from '@/components/games/7-measurement/MagicRainbowBridge';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('MagicRainbowBridge free-play idle hints', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('builds a hint for measuring the bridge to the castle', () => {
    expect(getMagicRainbowBridgeHint(250)).toEqual({
      message: 'Hold until the bridge reaches the castle, then let go.',
      targetWidth: 180,
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the hold control', () => {
    vi.useFakeTimers();
    const { container } = render(<MagicRainbowBridge />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /HOLD TO BUILD/ })).toHaveAttribute('data-hint-highlighted', 'true');
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<MagicRainbowBridge allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
