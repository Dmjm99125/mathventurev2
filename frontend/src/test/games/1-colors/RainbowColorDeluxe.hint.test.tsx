import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getRainbowColorDeluxeHint,
  RainbowColorDeluxe,
} from '@/components/games/1-colors/RainbowColorDeluxe';

describe('RainbowColorDeluxe free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the target color hex', () => {
    expect(getRainbowColorDeluxeHint('#3b82f6')).toEqual({
      message: 'Tap the glowing BLUE block!',
      targetColorHex: '#3b82f6',
    });
  });

  it('reveals the hint after 6s of inactivity during active Free Play gameplay', () => {
    vi.useFakeTimers();
    const { container } = render(<RainbowColorDeluxe />);

    fireEvent.click(screen.getByText('🐶'));
    fireEvent.click(screen.getByText(/Preschool Mode/));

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
    render(<RainbowColorDeluxe allowSkip={false} />);

    fireEvent.click(screen.getByText('🐶'));
    fireEvent.click(screen.getByText(/Preschool Mode/));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
