import type React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShapeWizardHint,
  ShapeWizard,
} from '@/components/games/2-shapes/ShapeWizard';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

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
    fireEvent.click(screen.getByText('CONTINUE'));
    fireEvent.click(screen.getByText('GO!'));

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
    render(<ShapeWizard allowSkip={false} />);

    fireEvent.click(screen.getByText('PLAY!'));
    fireEvent.click(screen.getByText('CONTINUE'));
    fireEvent.click(screen.getByText('GO!'));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
