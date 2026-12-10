import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SkyExplorer } from '@/components/games/8-comparison/SkyExplorer';
import { getSkyExplorerHint } from '@/components/games/8-comparison/skyExplorerHint';

describe('SkyExplorer free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('points to the card matching the requested time of day', () => {
    expect(getSkyExplorerHint(true, true)).toEqual({
      message: 'Choose the picture that belongs to daytime.',
      targetSide: 'left',
    });
    expect(getSkyExplorerHint(true, false).targetSide).toBe('right');
    expect(getSkyExplorerHint(false, true).targetSide).toBe('right');
    expect(getSkyExplorerHint(false, false).targetSide).toBe('left');
  });

  it('shows a hint after 6s of inactivity in Free Play and highlights the matching card', () => {
    vi.useFakeTimers();
    const { container } = render(<SkyExplorer allowSkip={true} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();

    expect(screen.queryByTestId('free-play-hint-banner')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<SkyExplorer allowSkip={false} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
