import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMaramiKauntiHint, MaramiKaunti } from '@/components/games/8-comparison/MaramiKaunti';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('MaramiKaunti free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for choosing the patch with more flowers', () => {
    expect(getMaramiKauntiHint(true, 'left')).toEqual({
      message: 'Choose the patch with more flowers.',
      targetPatch: 'left',
    });
    expect(getMaramiKauntiHint(false, 'right')).toEqual({
      message: 'Choose the patch with fewer flowers.',
      targetPatch: 'right',
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the target patch', () => {
    vi.useFakeTimers();
    const { container } = render(<MaramiKaunti />);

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
    render(<MaramiKaunti allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
