import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FarmHideSeek, getFarmHideSeekHint } from '@/components/games/5-subtraction/FarmHideSeek';

describe('FarmHideSeek free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the number of animals remaining in the grass', () => {
    expect(getFarmHideSeekHint(7, 3)).toEqual({
      message: 'Count 7 animals; 3 hide, leaving 4 in the grass.',
      targetCount: 4,
    });
  });

  it('reveals the hint after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<FarmHideSeek />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<FarmHideSeek allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
