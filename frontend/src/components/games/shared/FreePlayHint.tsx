import { Lightbulb, X } from 'lucide-react';
import { Button } from '@/components/ui';

export interface FreePlayHintProps {
  enabled: boolean;
  hintReady: boolean;
  hintVisible: boolean;
  hintText: string;
  showHintText?: boolean;
  onReveal: () => void;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Renders the Free Play idle hint trigger and optional clue banner.
 * Stays hidden in assigned quiz mode (`enabled === false`) and before idle threshold.
 */
export function FreePlayHint({
  enabled,
  hintReady,
  hintVisible,
  hintText,
  showHintText = true,
  onReveal,
  onDismiss,
  className = '',
}: FreePlayHintProps) {
  if (!enabled || !hintReady || !hintText) {
    return null;
  }

  if (!hintVisible) {
    return (
      <div
        data-free-play-hint="true"
        className={`flex justify-center animate-in fade-in zoom-in-95 duration-300 ${className}`.trim()}
      >
        <Button
          type="button"
          data-free-play-hint="true"
          data-testid="free-play-hint-button"
          aria-label="Show hint"
          onClick={onReveal}
          className="gap-2 rounded-full border-2 border-amber-500 bg-amber-300 px-5 py-2 font-black text-amber-950 shadow-[0_4px_0_0_#d97706] hover:bg-amber-400 active:translate-y-0.5"
        >
          <Lightbulb className="h-4 w-4 fill-amber-500 text-amber-900" aria-hidden="true" />
          Hint
        </Button>
      </div>
    );
  }

  if (!showHintText) {
    return null;
  }

  return (
    <div
      role="status"
      data-free-play-hint="true"
      data-testid="free-play-hint-banner"
      className={`flex max-w-xl items-center gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50/95 px-4 py-2.5 text-sm font-bold text-amber-950 shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 md:text-base ${className}`.trim()}
    >
      <Lightbulb className="h-5 w-5 shrink-0 fill-amber-400 text-amber-600" aria-hidden="true" />
      <span className="flex-1 text-left">
        <span className="font-black uppercase tracking-wide text-amber-700">Hint: </span>
        {hintText}
      </span>
      {onDismiss && (
        <button
          type="button"
          data-free-play-hint="true"
          aria-label="Close hint"
          onClick={onDismiss}
          className="rounded-full p-1 text-amber-700 transition-colors hover:bg-amber-200/70"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
