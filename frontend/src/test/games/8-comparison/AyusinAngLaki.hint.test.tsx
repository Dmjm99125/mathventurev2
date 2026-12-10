import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AyusinAngLaki, getAyusinAngLakiHint } from '@/components/games/8-comparison/AyusinAngLaki';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('AyusinAngLaki free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for the next item in the size order', () => {
    expect(getAyusinAngLakiHint(true, [null, null, null])).toEqual({
      message: 'Place the small item next, then continue from smallest to largest.',
      targetSize: 'small',
    });
    expect(getAyusinAngLakiHint(false, ['large', null, null])).toEqual({
      message: 'Place the medium item next, then continue from largest to smallest.',
      targetSize: 'medium',
    });
  });

  it('shows the hint after 6s of inactivity in Free Play and highlights the next item', () => {
    vi.useFakeTimers();
    const { container } = render(<AyusinAngLaki />);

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
    render(<AyusinAngLaki allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
