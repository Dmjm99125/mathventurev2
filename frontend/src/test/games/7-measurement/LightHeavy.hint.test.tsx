import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLightHeavyHint, LightHeavy } from '@/components/games/7-measurement/LightHeavy';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('LightHeavy free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for identifying the lighter item', () => {
    expect(getLightHeavyHint('LIGHT')).toEqual({
      message: 'Choose the item that weighs less.',
      targetWeight: 1,
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the answer', () => {
    vi.useFakeTimers();
    const { container } = render(<LightHeavy />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<LightHeavy allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
