import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getIceCreamShopHint,
  IceCreamShop,
} from '@/components/games/4-addition/IceCreamShop';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('IceCreamShop free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds step-by-step scoop hints for left, right, and serve', () => {
    expect(getIceCreamShopHint({ num1: 2, num2: 3, leftCount: 0, rightCount: 0 })).toEqual({
      message: 'Tap STRAWBERRY to add 2 more scoops (0/2)!',
      highlightSide: 'left',
      highlightServe: false,
    });
    expect(getIceCreamShopHint({ num1: 2, num2: 3, leftCount: 2, rightCount: 1 })).toEqual({
      message: 'Tap MINT BLUE to add 2 more scoops (1/3)!',
      highlightSide: 'right',
      highlightServe: false,
    });
    expect(getIceCreamShopHint({ num1: 2, num2: 3, leftCount: 2, rightCount: 3 })).toEqual({
      message: 'You have 2 + 3 = 5 scoops! Tap Serve!',
      highlightSide: null,
      highlightServe: true,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the tub', () => {
    vi.useFakeTimers();
    const { container } = render(<IceCreamShop />);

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
    render(<IceCreamShop allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
