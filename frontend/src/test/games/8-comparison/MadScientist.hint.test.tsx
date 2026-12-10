import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMadScientistHint, MadScientist } from '@/components/games/8-comparison/MadScientist';

describe('MadScientist free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('points to the tube with the most or least liquid', () => {
    expect(getMadScientistHint(true, [25, 95, 60])).toEqual({
      message: 'Choose the tube with the most liquid.',
      targetIndex: 1,
    });
    expect(getMadScientistHint(false, [25, 95, 60])).toEqual({
      message: 'Choose the tube with the least liquid.',
      targetIndex: 0,
    });
  });

  it('shows a hint after 6s of inactivity in Free Play and highlights the matching tube', () => {
    vi.useFakeTimers();
    const { container } = render(<MadScientist allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<MadScientist allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
