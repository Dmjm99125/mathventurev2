import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DragCorrectNumber, getDragCorrectNumberHint } from '@/components/games/6-numbers/DragCorrectNumber';

describe('DragCorrectNumber free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for counting the apples and selecting the number', () => {
    expect(getDragCorrectNumberHint(7)).toEqual({
      message: 'Count the apples and choose 7.',
      targetChoice: 7,
    });
  });

  it('reveals the hint after 6s of inactivity and highlights the matching number', () => {
    vi.useFakeTimers();
    const { container } = render(<DragCorrectNumber />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Count the apples and choose');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in Assigned Quiz mode', () => {
    vi.useFakeTimers();
    render(<DragCorrectNumber allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
