import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DailyRoutineTime } from '@/components/games/9-clock/DailyRoutineTime';
import { getDailyRoutineTimeHint } from '@/components/games/9-clock/dailyRoutineTimeHint';

vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: import('react').ReactNode }) => <>{children}</>,
  };
});

describe('DailyRoutineTime free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('points to advancing the hour or setting the alarm at the target hour', () => {
    expect(getDailyRoutineTimeHint(12, 8)).toEqual({
      message: 'Tap +1 Hour until the clock shows 8:00.',
      targetControl: 'add-hour',
    });
    expect(getDailyRoutineTimeHint(8, 8)).toEqual({
      message: 'The clock matches 8:00. Set the alarm.',
      targetControl: 'set-alarm',
    });
  });

  it('reveals a hint after 6s of Free Play inactivity and highlights the next control', () => {
    vi.useFakeTimers();
    const { container } = render(<DailyRoutineTime allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<DailyRoutineTime allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
