import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { FREE_PLAY_HINT_IDLE_MS, useFreePlayHint } from '@/lib/games/useFreePlayHint';

function HintHarness({
  enabled = true,
  showHintText = true,
  autoReveal = false,
}: { enabled?: boolean; showHintText?: boolean; autoReveal?: boolean }) {
  const [round, setRound] = useState(0);
  const hint = useFreePlayHint({ enabled, resetKey: round, autoReveal });

  return (
    <div {...hint.containerProps}>
      <button type="button" onClick={() => setRound((value) => value + 1)}>
        Next round
      </button>
      <button type="button">Interact</button>
      <button type="button" data-testid="hint-target" data-hint-highlighted={hint.hintVisible ? 'true' : undefined}>
        Target
      </button>
      <FreePlayHint
        enabled={enabled}
        hintReady={hint.hintReady}
        hintVisible={hint.hintVisible}
        hintText={`Round ${round} clue`}
        showHintText={showHintText}
        onReveal={hint.revealHint}
        onDismiss={hint.dismissHint}
      />
    </div>
  );
}

describe('useFreePlayHint and FreePlayHint', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('reveals the hint button only after 6 seconds of inactivity in Free Play', () => {
    vi.useFakeTimers();
    render(<HintHarness enabled={true} />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(FREE_PLAY_HINT_IDLE_MS - 4999);
    });
    expect(screen.getByTestId('free-play-hint-button')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('free-play-hint-button'));
    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Round 0 clue');
  });

  it('reveals the target glow without a banner when hint text is disabled', () => {
    vi.useFakeTimers();
    render(<HintHarness showHintText={false} />);

    act(() => {
      vi.advanceTimersByTime(FREE_PLAY_HINT_IDLE_MS);
    });

    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('hint-target')).toHaveAttribute('data-hint-highlighted', 'true');
  });

  it('automatically reveals the target glow after 6 seconds without a button', () => {
    vi.useFakeTimers();
    render(<HintHarness showHintText={false} autoReveal />);

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.getByTestId('hint-target')).not.toHaveAttribute('data-hint-highlighted', 'true');

    act(() => {
      vi.advanceTimersByTime(FREE_PLAY_HINT_IDLE_MS - 1);
    });
    expect(screen.getByTestId('hint-target')).not.toHaveAttribute('data-hint-highlighted', 'true');

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('hint-target')).toHaveAttribute('data-hint-highlighted', 'true');
  });

  it('resets the idle timer on user interaction or round changes', () => {
    vi.useFakeTimers();
    render(<HintHarness enabled={true} />);

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Interact' }));

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId('free-play-hint-button')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });

  it('never shows hints when disabled (assigned quiz mode)', () => {
    vi.useFakeTimers();
    render(<HintHarness enabled={false} />);

    act(() => {
      vi.advanceTimersByTime(20000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
  });
});
