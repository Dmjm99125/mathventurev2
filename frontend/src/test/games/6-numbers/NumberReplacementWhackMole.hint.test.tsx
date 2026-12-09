import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getNumberReplacementWhackMoleHint,
  NumberReplacementWhackMole,
} from '@/components/games/6-numbers/NumberReplacementWhackMole';

describe('NumberReplacementWhackMole free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a themed number matching hint', () => {
    expect(getNumberReplacementWhackMoleHint(5)).toBe('Choose 5 to match the circles!');
  });

  it('reveals the themed hint after 6s of inactivity and highlights the matching number', () => {
    vi.useFakeTimers();
    const { container } = render(<NumberReplacementWhackMole />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent(/Choose \d+ to match the circles!/);
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<NumberReplacementWhackMole allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
