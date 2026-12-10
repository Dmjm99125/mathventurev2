import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPaghahambing1Hint, Paghahambing1 } from '@/components/games/8-comparison/Paghahambing1';

describe('Paghahambing1 free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('names and targets the requested length', () => {
    expect(getPaghahambing1Hint('long')).toEqual({
      message: 'Piliin ang MAHABA na guhit.',
      targetId: 'long',
    });
    expect(getPaghahambing1Hint('longer').targetId).toBe('longer');
    expect(getPaghahambing1Hint('longest').targetId).toBe('longest');
  });

  it('shows a hint after 6s of inactivity in Free Play and highlights the requested length', () => {
    vi.useFakeTimers();
    const { container } = render(<Paghahambing1 allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<Paghahambing1 allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
