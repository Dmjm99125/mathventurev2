import type React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getHungryDragonHint,
  HungryDragon,
} from '@/components/games/2-shapes/HungryDragon';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

describe('HungryDragon free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint showing remaining shapes needed', () => {
    expect(getHungryDragonHint({ targetShape: 'circle', targetAmount: 3, foundCount: 1 })).toEqual({
      message: 'Tap 2 more glowing CIRCLEs to feed the dinosaur!',
      targetShape: 'circle',
    });
  });

  it('shows the hint only after 6s of inactivity during active Free Play gameplay', () => {
    vi.useFakeTimers();
    const { container } = render(<HungryDragon />);

    fireEvent.click(screen.getByText('START FEEDING'));

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]').length).toBeGreaterThanOrEqual(2);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<HungryDragon allowSkip={false} />);

    fireEvent.click(screen.getByText('START FEEDING'));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
