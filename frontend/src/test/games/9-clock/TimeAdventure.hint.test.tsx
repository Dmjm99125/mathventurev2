import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeAdventure } from '@/components/games/9-clock/TimeAdventure';
import { getTimeAdventureHint } from '@/components/games/9-clock/timeAdventureHint';

vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: import('react').ReactNode }) => <>{children}</>,
  };
});

describe('TimeAdventure free-play idle hints', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('targets the option that matches the current clock hour', () => {
    expect(getTimeAdventureHint(7)).toEqual({
      message: 'Choose 7:00 from the answers.',
      targetOption: '7:00',
    });
  });

  it('reveals a hint after 6s of inactivity and highlights the matching answer', () => {
    vi.useFakeTimers();
    const { container } = render(<TimeAdventure allowSkip={true} />);
    fireEvent.click(screen.getByRole('button', { name: /Start Game/ }));

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    fireEvent.click(screen.getByTestId('free-play-hint-button'));

    expect(screen.getByTestId('free-play-hint-banner')).toHaveTextContent('Hint:');
    expect(container.querySelectorAll('[data-hint-highlighted="true"]')).toHaveLength(1);
  });

  it('does not show hints in assigned quiz mode', () => {
    vi.useFakeTimers();
    render(<TimeAdventure allowSkip={false} />);
    fireEvent.click(screen.getByRole('button', { name: /Start Game/ }));

    act(() => {
      vi.advanceTimersByTime(15000);
    });

    expect(screen.queryByTestId('free-play-hint-button')).not.toBeInTheDocument();
  });
});
