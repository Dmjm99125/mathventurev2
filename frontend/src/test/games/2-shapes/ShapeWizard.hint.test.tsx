import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeWizardHint,
  ShapeWizard,
} from '@/components/games/2-shapes/ShapeWizard';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('ShapeWizard free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint for each wizard shape', () => {
    expect(getShapeWizardHint('circle')).toEqual({
      message: 'Cast the spell on the round CIRCLE (no corners)!',
      targetShape: 'circle',
    });
  });

  it('shows the hint only after 6s of inactivity during active Free Play gameplay', () => {
    vi.useFakeTimers();
    const { container } = render(<ShapeWizard />);

    fireEvent.click(screen.getByText('PLAY!'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.click(screen.getByText('CONTINUE'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.click(screen.getByText('GO!'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));
    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('never shows hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<ShapeWizard allowSkip={false} />);

    fireEvent.click(screen.getByText('PLAY!'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.click(screen.getByText('CONTINUE'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.click(screen.getByText('GO!'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
