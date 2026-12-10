import React, { useState, useEffect } from 'react';
import { Card, Button } from '@/components/ui';
import { CheckCircle2, Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

interface Item {
  id: string;
  emoji: string;
  color: string;
  assetSrc: string;
  label: string;
  matched: boolean;
  quizWrong: boolean;
}

interface ColorMatchingPoolItem {
  emoji: string;
  color: string;
  assetSrc: string;
  label: string;
}

export const COLOR_MATCHING_POOL: ColorMatchingPoolItem[] = [
  // Red
  { emoji: '🍓', color: 'red', assetSrc: '/assets/images/color-match-red-strawberry.png', label: 'red strawberry' },
  { emoji: '🍎', color: 'red', assetSrc: '/assets/images/color-match-red-apple.png', label: 'red apple' },
  { emoji: '🍅', color: 'red', assetSrc: '/assets/images/color-match-red-tomato.png', label: 'red tomato' },
  { emoji: '🚗', color: 'red', assetSrc: '/assets/images/color-match-red-car.png', label: 'red car' },
  { emoji: '🎈', color: 'red', assetSrc: '/assets/images/color-match-red-balloon.png', label: 'red balloon' },
  // Green
  { emoji: '🍏', color: 'green', assetSrc: '/assets/images/color-match-green-apple.png', label: 'green apple' },
  { emoji: '🌳', color: 'green', assetSrc: '/assets/images/color-match-green-tree.png', label: 'green tree' },
  { emoji: '🐸', color: 'green', assetSrc: '/assets/images/color-match-green-frog.png', label: 'green frog' },
  { emoji: '🐢', color: 'green', assetSrc: '/assets/images/color-match-green-turtle.png', label: 'green turtle' },
  { emoji: '🍃', color: 'green', assetSrc: '/assets/images/color-match-green-leaf.png', label: 'green leaf' },
  // Yellow
  { emoji: '🌞', color: 'yellow', assetSrc: '/assets/images/color-match-yellow-sun.png', label: 'yellow sun' },
  { emoji: '🍌', color: 'yellow', assetSrc: '/assets/images/color-match-yellow-banana.png', label: 'yellow banana' },
  { emoji: '🍋', color: 'yellow', assetSrc: '/assets/images/color-match-yellow-lemon.png', label: 'yellow lemon' },
  { emoji: '🧀', color: 'yellow', assetSrc: '/assets/images/color-match-yellow-cheese.png', label: 'yellow cheese' },
  { emoji: '🌻', color: 'yellow', assetSrc: '/assets/images/color-match-yellow-sunflower.png', label: 'yellow sunflower' },
  // Blue
  { emoji: '💧', color: 'blue', assetSrc: '/assets/images/color-match-blue-water-drop.png', label: 'blue water drop' },
  { emoji: '🐞', color: 'red', assetSrc: '/assets/images/color-match-red-ladybug-v2.png', label: 'red ladybug' },
  { emoji: '🐟', color: 'blue', assetSrc: '/assets/images/color-match-blue-fish.png', label: 'blue fish' },
  { emoji: '🧢', color: 'blue', assetSrc: '/assets/images/color-match-blue-cap.png', label: 'blue cap' },
  { emoji: '🧊', color: 'blue', assetSrc: '/assets/images/color-match-blue-ice-cube.png', label: 'blue ice cube' },
];

const COLORS = [
  { id: 'red', name: 'RED', hex: '#ef4444' },
  { id: 'blue', name: 'BLUE', hex: '#3b82f6' },
  { id: 'yellow', name: 'YELLOW', hex: '#eab308' },
  { id: 'green', name: 'GREEN', hex: '#22c55e' },
];

const generateRandomItems = (): Item[] => {
  // Pick 4 random items from the pool
  const shuffled = [...COLOR_MATCHING_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 4).map((item, index) => ({
    id: `${item.color}-${index}`,
    emoji: item.emoji,
    color: item.color,
    assetSrc: item.assetSrc,
    label: item.label,
    matched: false,
    quizWrong: false,
  }));
};

function MatchingItemVisual({ item }: { item: Item }) {
  const [showFallback, setShowFallback] = useState(false);

  if (showFallback) {
    return (
      <span role="img" aria-label={item.label} className="text-5xl md:text-6xl">
        {item.emoji}
      </span>
    );
  }

  return (
    <img
      src={item.assetSrc}
      alt={item.label}
      className="h-20 w-20 object-contain md:h-24 md:w-24"
      onError={() => setShowFallback(true)}
    />
  );
}

export interface ColorMatchingHint {
  message: string;
  targetItemId: string | null;
  targetColorId: string | null;
}

export function getColorMatchingHint(
  items: Pick<Item, 'id' | 'label' | 'color' | 'matched' | 'quizWrong'>[],
  selectedItemId: string | null,
): ColorMatchingHint | null {
  const remaining = items.filter((item) => !item.matched && !item.quizWrong);
  if (remaining.length === 0) return null;

  const active = (selectedItemId && remaining.find((item) => item.id === selectedItemId)) || remaining[0];
  const colorLabel = active.color.toUpperCase();

  return {
    message: selectedItemId
      ? `Click the ${colorLabel} box for the ${active.label}!`
      : `Click the ${active.label}, then match it to ${colorLabel}!`,
    targetItemId: active.id,
    targetColorId: active.color,
  };
}

interface ColorMatchingGameProps {
  onComplete?: (score?: number, maxScore?: number) => void;
  allowSkip?: boolean;
}

export function ColorMatchingGame({ onComplete, allowSkip = true }: ColorMatchingGameProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);

  // Randomize items on mount
  useEffect(() => {
    setTotalAttempts(0);
    setItems(generateRandomItems());
  }, []);

  const handleMatch = (colorId: string) => {
    if (!selectedItemId || isCompleted) return;

    const item = items.find(i => i.id === selectedItemId);
    if (!item) {
      setSelectedItemId(null);
      return;
    }
    setTotalAttempts(attempts => attempts + 1);
    if (item.color === colorId) {
      setItems(prev => prev.map(i => i.id === selectedItemId ? { ...i, matched: true } : i));
      setSelectedItemId(null);
    } else {
      if (allowSkip === false) {
        setItems(prev => prev.map(i => i.id === selectedItemId ? { ...i, quizWrong: true } : i));
      }
      setSelectedItemId(null);
    }
  };

  const allMatched = items.length > 0 && items.every(i => i.matched);
  const quizComplete = allowSkip === false && items.length > 0 && items.every(i => i.matched || i.quizWrong);
  const correctItems = items.filter(item => item.matched).length;
  const totalItems = totalAttempts;
  const hintDetails = getColorMatchingHint(items, selectedItemId);
  const hint = useFreePlayHint({
    autoReveal: true,
    enabled: allowSkip !== false && !isCompleted && Boolean(hintDetails),
    resetKey: `${progress}-${selectedItemId ?? 'none'}-${correctItems}`,
  });
  const completeGame = () => {
    if (onComplete) onComplete(correctItems, allowSkip === false ? items.length : totalItems);
  };

  useEffect(() => {
    const gameFinished = allowSkip === false ? quizComplete : allMatched;
    if (gameFinished && !isCompleted) {
      setIsCompleted(true);
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });

      if (allowSkip !== false) {
        setTimeout(() => {
          setProgress(p => p + 1);
          setTotalAttempts(0);
          setItems(generateRandomItems());
          setIsCompleted(false);
        }, 2000);
      }
    }
  }, [allMatched, allowSkip, isCompleted, quizComplete]);

  return (
    <div {...hint.containerProps} className="w-full max-w-4xl mx-auto flex flex-col items-center p-4">
      <div className="w-full flex flex-col gap-3 mb-4 px-4 md:flex-row md:items-center md:justify-between">
        <div className="bg-primary/10 text-primary px-4 py-2 rounded-full font-bold flex items-center gap-2">
          <Star className="w-5 h-5 fill-current" />
          Progress: {progress}
        </div>
        {onComplete && allowSkip !== false && (
          <Button 
            variant="default" 
            className="bg-orange-500 hover:bg-orange-600 font-bold rounded-xl shadow-[0_4px_0_0_#e68a00] text-white px-6 h-10 w-full justify-center md:w-auto"
            onClick={() => onComplete()}
          >
            Next Game ➡️
          </Button>
        )}
      </div>

      <div className="text-center mb-8">
        <h2 className="text-4xl font-display font-bold flex items-center justify-center gap-3 mb-2">
          <span className="text-4xl">🎨</span> Color Matching Game
        </h2>
        <p className="text-lg text-muted-foreground">Click an object, then click the matching color!</p>
        <FreePlayHint
          showHintText={false}
          enabled={allowSkip !== false && !isCompleted && Boolean(hintDetails)}
          hintReady={hint.hintReady}
          hintVisible={hint.hintVisible}
          hintText={hintDetails?.message ?? ''}
          onReveal={hint.revealHint}
          onDismiss={hint.dismissHint}
          className="mt-3"
        />
      </div>

      {/* Color Buckets */}
      <div className="flex flex-wrap justify-center gap-4 md:gap-6 mb-12 w-full">
        {COLORS.map(color => {
          const isHintedColor = hint.hintVisible && hintDetails?.targetColorId === color.id;
          return (
          <div
            key={color.id}
            data-hint-highlighted={isHintedColor ? 'true' : undefined}
            onClick={() => handleMatch(color.id)}
            className={`w-32 h-32 md:w-40 md:h-40 rounded-2xl flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105 active:scale-95 ${isHintedColor ? 'ring-4 ring-amber-300 ring-offset-2 animate-pulse scale-105' : ''}`}
            style={{ backgroundColor: color.hex }}
          >
            <span className="text-white font-black text-xl md:text-2xl tracking-wider drop-shadow-md">
              {color.name}
            </span>
          </div>
          );
        })}
      </div>

      <div className="w-full max-w-2xl border-t-2 border-dashed border-border mb-8"></div>

      {/* Clickable Items */}
      <div className="flex flex-wrap justify-center gap-4 md:gap-6 min-h-[100px]">
        {items.map(item => {
          if (item.matched || item.quizWrong) return null; // Hide answered items

          const isSelected = selectedItemId === item.id;
          const isHintedItem = hint.hintVisible && hintDetails?.targetItemId === item.id;

          return (
            <Card
              key={item.id}
              data-hint-highlighted={isHintedItem ? 'true' : undefined}
              onClick={() => setSelectedItemId(isSelected ? null : item.id)}
              className={`w-24 h-24 md:w-28 md:h-28 flex items-center justify-center text-5xl md:text-6xl cursor-pointer transition-all ${isSelected ? 'ring-4 ring-primary scale-110 shadow-xl' : isHintedItem ? 'ring-4 ring-amber-400 animate-pulse scale-105 shadow-xl' : 'hover:scale-105 shadow-sm'
                }`}
            >
              <MatchingItemVisual item={item} />
            </Card>
          );
        })}
      </div>

      {(allMatched || quizComplete) && (
        <div className="mt-8 text-2xl font-bold text-primary animate-bounce flex items-center gap-2">
          <CheckCircle2 className="w-8 h-8" /> {allowSkip === false ? `Quiz complete: ${correctItems}/${items.length}` : 'Great job! Next round...'}
        </div>
      )}

      {allowSkip === false && isCompleted && onComplete && (
        <Button
          size="lg"
          className="mt-6 rounded-full px-10 text-xl"
          onClick={completeGame}
        >
          Continue <CheckCircle2 className="ml-2 h-6 w-6" />
        </Button>
      )}
    </div>
  );
}
