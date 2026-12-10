import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getMuntingEksploradorHint,
  MuntingEksplorador,
} from '@/components/games/2-shapes/MuntingEksplorador';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('MuntingEksplorador free-play idle hints', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('builds a hint pointing to the odd-one-out choice', () => {
    expect(getMuntingEksploradorHint({ answerIndex: 2 })).toEqual({
      message: 'Hanapin ang hugis na naiiba — tingnan ang Pagpipilian #3!',
      targetIndex: 2,
    });
  });

  it('shows the hint only after 6s of inactivity in Free Play and highlights the target card', () => {
    vi.useFakeTimers();
    const { container } = render(<MuntingEksplorador allowSkip={true} />);

    fireEvent.click(screen.getByRole('button', { name: /Magsimula/i }));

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
    render(<MuntingEksplorador allowSkip={false} />);

    fireEvent.click(screen.getByRole('button', { name: /Magsimula/i }));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
