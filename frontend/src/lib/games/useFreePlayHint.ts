import { useCallback, useEffect, useState } from 'react';
import type React from 'react';

export const FREE_PLAY_HINT_IDLE_MS = 6000;

export interface UseFreePlayHintOptions {
  enabled: boolean;
  resetKey: string | number;
  idleMs?: number;
  autoReveal?: boolean;
}

export interface FreePlayHintState {
  hintReady: boolean;
  hintVisible: boolean;
  revealHint: () => void;
  dismissHint: () => void;
  registerActivity: () => void;
  containerProps: {
    onPointerDownCapture: (event: React.PointerEvent) => void;
    onTouchStartCapture: (event: React.TouchEvent) => void;
    onClickCapture: (event: React.MouseEvent) => void;
    onKeyDownCapture: (event: React.KeyboardEvent) => void;
    onDragStartCapture: (event: React.DragEvent) => void;
  };
}

function isHintTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('[data-free-play-hint="true"]'));
}

/**
 * Tracks player inactivity in Free Play mode and unlocks a round-specific hint
 * after `idleMs` (default 6000ms) of no interaction. When `autoReveal` is true,
 * the hint becomes visible as soon as the idle timer expires.
 */
export function useFreePlayHint({
  enabled,
  resetKey,
  idleMs = FREE_PLAY_HINT_IDLE_MS,
  autoReveal = false,
}: UseFreePlayHintOptions): FreePlayHintState {
  const [hintReady, setHintReady] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [activityTick, setActivityTick] = useState(0);

  const registerActivity = useCallback(() => {
    setHintReady(false);
    setHintVisible(false);
    setActivityTick((tick) => tick + 1);
  }, []);

  const revealHint = useCallback(() => {
    if (!enabled) return;
    setHintVisible(true);
  }, [enabled]);

  const dismissHint = useCallback(() => {
    setHintVisible(false);
    setHintReady(false);
    setActivityTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    setHintReady(false);
    setHintVisible(false);

    if (!enabled) return;

    const timer = window.setTimeout(() => {
      setHintReady(true);
      if (autoReveal) setHintVisible(true);
    }, idleMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [enabled, resetKey, activityTick, idleMs, autoReveal]);

  const handleInteraction = useCallback(
    (target: EventTarget | null) => {
      if (!enabled || isHintTarget(target)) return;
      registerActivity();
    },
    [enabled, registerActivity],
  );

  return {
    hintReady: enabled && hintReady,
    hintVisible: enabled && hintReady && hintVisible,
    revealHint,
    dismissHint,
    registerActivity,
    containerProps: {
      onPointerDownCapture: (event) => handleInteraction(event.target),
      onTouchStartCapture: (event) => handleInteraction(event.target),
      onClickCapture: (event) => handleInteraction(event.target),
      onKeyDownCapture: (event) => handleInteraction(event.target),
      onDragStartCapture: (event) => handleInteraction(event.target),
    },
  };
}
