import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui';
import confetti from 'canvas-confetti';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const ITEMS = [
    { id: "window", emoji: "🪟", match: "cube" },
    { id: "candy", emoji: "🍬", match: "cylinder" },
    { id: "ball", emoji: "🏀", match: "sphere" },
    { id: "pizza", emoji: "🍕", match: "cone" },
    { id: "earth", emoji: "🌍", match: "sphere" }
];

const TARGETS = [
    { shape: "cube", name: "CUBE", icon: "🟩" },
    { shape: "cone", name: "CONE", icon: "📐" },
    { shape: "cylinder", name: "CYLINDER", icon: "🏮" },
    { shape: "sphere", name: "SPHERE", icon: "🔵" }
];
const QUIZ_ITEMS = ITEMS.length;

export interface ShapeMatcherHint {
  message: string;
  targetItemId: string | null;
  targetShape: string | null;
}

export function getShapeMatcherHint(
  items: { id: string; match: string }[],
  matches: Record<string, string>,
  selectedItemId: string | null,
): ShapeMatcherHint | null {
  const remaining = items.filter((item) => !matches[item.id]);
  if (remaining.length === 0) return null;

  const active = (selectedItemId && remaining.find((item) => item.id === selectedItemId)) || remaining[0];
  return {
    message: selectedItemId
      ? `Click the ${active.match.toUpperCase()} box for the ${active.id}!`
      : `Click the ${active.id}, then match it to the ${active.match.toUpperCase()} box!`,
    targetItemId: active.id,
    targetShape: active.match,
  };
}

export function ShapeMatcher({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const [shuffledItems, setShuffledItems] = useState(ITEMS);
  const [shuffledTargets, setShuffledTargets] = useState(TARGETS);
  const [answeredItems, setAnsweredItems] = useState<Record<string, boolean>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    resetGame();
  }, []);

  const resetGame = () => {
    setMatches({});
    setAttempts(0);
    setMessage('');
    setShuffledItems([...ITEMS].sort(() => Math.random() - 0.5));
    setShuffledTargets([...TARGETS].sort(() => Math.random() - 0.5));
    setAnsweredItems({});
    setSelectedItemId(null);
  };

  const isWon = Object.keys(matches).length === ITEMS.length;
  const isQuizComplete = allowSkip === false
    ? Object.keys(answeredItems).length === QUIZ_ITEMS
    : isWon;
  const hintDetails = getShapeMatcherHint(shuffledItems, matches, selectedItemId);
  const hintEnabled = allowSkip !== false && !isQuizComplete && Boolean(hintDetails);
  const hint = useFreePlayHint({
    autoReveal: true,
    enabled: hintEnabled,
    resetKey: `${selectedItemId ?? 'none'}-${Object.keys(matches).length}`,
  });
  const hintedItemId = hint.hintVisible ? hintDetails?.targetItemId : null;
  const hintedTargetShape = hint.hintVisible ? hintDetails?.targetShape : null;

  const handleItemClick = (itemId: string) => {
    if (isQuizComplete || answeredItems[itemId]) return;
    setSelectedItemId(current => current === itemId ? null : itemId);
    setMessage('');
  };

  const handleTargetClick = (targetShape: string) => {
    if (!selectedItemId || Object.keys(matches).length === QUIZ_ITEMS || answeredItems[selectedItemId]) return;

    const item = ITEMS.find(candidate => candidate.id === selectedItemId);
    if (!item) {
      setSelectedItemId(null);
      return;
    }

    setAttempts(currentAttempts => currentAttempts + 1);
    const nextAnsweredItems = { ...answeredItems, [item.id]: true };
    if (allowSkip === false) setAnsweredItems(nextAnsweredItems);

    if (targetShape === item.match) {
      setMatches(prev => {
        const next = { ...prev, [item.id]: targetShape };
        if (allowSkip !== false && Object.keys(next).length === ITEMS.length) {
          setMessage("HOORAY! You matched them all! 🎉");
          confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        } else {
          setMessage("Correct! 🌟");
        }
        return next;
      });
    } else if (allowSkip === false) {
      setMessage("Wrong answer");
    } else {
      setMessage("Try another one! ❌");
      setTimeout(() => {
        setMessage(prev => prev === "Try another one! ❌" ? "" : prev);
      }, 1500);
    }

    setSelectedItemId(null);
  };

  return (
    <div {...hint.containerProps} className="w-full max-w-5xl mx-auto bg-[#fdf5e6] p-4 md:p-8 rounded-[3rem] shadow-xl flex flex-col items-center relative overflow-hidden shrink-0 h-fit min-h-[600px] border-4 border-[#ffd8a8]">
      
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-6 flex-wrap gap-4 bg-white/60 p-5 rounded-3xl shadow-sm border border-orange-100">
        <div className="flex flex-col">
          <h1 className="text-3xl md:text-4xl font-display font-bold text-[#ff4500] drop-shadow-sm mb-1 tracking-wide">Shape Matcher!</h1>
          <p className="text-lg text-gray-700 font-bold">Click a toy, then click its matching shape box!</p>
        </div>
        {onComplete && allowSkip !== false && (
          <Button 
            variant="outline" 
            className="border-2 border-orange-300 text-orange-700 font-bold hover:bg-orange-100 rounded-xl bg-white shadow-sm w-full justify-center md:w-auto"
            onClick={() => onComplete?.()}
          >
            Next Game ➡️
          </Button>
        )}
      </div>

      {/* Message Area */}
      <div className="h-12 mb-4 flex items-center justify-center w-full">
        <p className={`text-2xl md:text-3xl font-bold transition-all ${message.includes('Wrong') || message.includes('❌') ? 'text-red-500 animate-bounce' : isQuizComplete ? 'text-green-600 scale-110 drop-shadow-sm' : 'text-green-500'}`}>
          {message}
        </p>
      </div>

      <FreePlayHint
        showHintText={false}
        enabled={hintEnabled}
        hintReady={hint.hintReady}
        hintVisible={hint.hintVisible}
        hintText={hintDetails?.message ?? ''}
        onReveal={hint.revealHint}
        onDismiss={hint.dismissHint}
        className="mb-4"
      />
      <div className="flex flex-col md:flex-row gap-8 w-full justify-center items-start flex-1 mb-8 px-2 md:px-8 z-10">
        
        {/* Selectable Items Column */}
        <div className="flex flex-row flex-wrap md:flex-col gap-4 justify-center items-center w-full md:w-32 bg-white/50 p-4 rounded-3xl border-2 border-[#ffcc80] shadow-sm min-h-[120px]">
          <AnimatePresence mode="popLayout">
            {shuffledItems.map(item => !matches[item.id] && !answeredItems[item.id] && (
              <motion.div
                key={item.id}
                layoutId={`item-${item.id}`}
                data-hint-highlighted={hintedItemId === item.id ? 'true' : undefined}
                onClick={() => handleItemClick(item.id)}
                whileTap={{ scale: 0.95 }}
                className={`w-20 h-20 md:w-24 md:h-24 bg-white border-4 border-[#4da6ff] rounded-[2rem] flex justify-center items-center text-5xl md:text-6xl cursor-pointer shadow-[0_6px_0_0_#3388dd] active:shadow-none active:translate-y-1 transition-all
                  ${selectedItemId === item.id ? 'ring-4 ring-[#ff9900] scale-105' : hintedItemId === item.id ? 'ring-4 ring-amber-400 animate-pulse scale-105' : ''}`}
              >
                {item.emoji}
              </motion.div>
            ))}
            {isQuizComplete && (
               <div className="text-green-600 font-bold text-center w-full my-4">All done! ✨</div>
            )}
          </AnimatePresence>
        </div>

        {/* Targets Grid */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 w-full max-w-lg">
          {shuffledTargets.map(target => {
            const hasMatches = Object.values(matches).includes(target.shape);
            
            return (
              <div
                key={target.shape}
                data-hint-highlighted={hintedTargetShape === target.shape ? 'true' : undefined}
                onClick={() => handleTargetClick(target.shape)}
                className={`flex flex-col items-center p-4 min-h-[160px] md:min-h-[180px] border-4 border-dashed rounded-3xl transition-colors duration-300 relative cursor-pointer
                  ${hasMatches ? 'bg-[#bfffbf] border-[#008000] border-solid shadow-inner' : 'bg-[#fff9ef] border-[#ff9900]'} ${hintedTargetShape === target.shape ? 'ring-4 ring-amber-400 animate-pulse' : ''}`}
              >
                <div className="text-xl md:text-2xl font-bold text-[#d2691e] mb-2 z-0 uppercase tracking-widest">{target.name}</div>
                {hasMatches ? null : <div className="text-5xl md:text-6xl z-0 mb-4 opacity-40">{target.icon}</div>}
                
                {/* Matched Items Container */}
                <div className="flex-1 flex items-center justify-center gap-2 flex-wrap w-full z-10">
                  {shuffledItems.filter(item => matches[item.id] === target.shape).map(item => (
                    <motion.div
                      key={item.id}
                      layoutId={`item-${item.id}`}
                      className="text-5xl md:text-6xl drop-shadow-md"
                    >
                      {item.emoji}
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isQuizComplete && (
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          {allowSkip !== false && (
          <Button
            size="lg"
            className="bg-[#ff4500] hover:bg-[#cc3700] text-white font-bold text-2xl py-8 px-12 rounded-full shadow-[0_6px_0_0_#a02d00] animate-in slide-in-from-bottom-8 active:translate-y-2 active:shadow-none transition-all"
            onClick={resetGame}
          >
            Play Again! 🔄
          </Button>
          )}
          {allowSkip === false && onComplete && (
            <Button
              size="lg"
              className="bg-green-500 hover:bg-green-600 text-white font-bold text-2xl py-8 px-12 rounded-full shadow-[0_6px_0_0_#2e7d32] animate-in slide-in-from-bottom-8 active:translate-y-2 active:shadow-none transition-all"
              onClick={() => onComplete?.(Object.keys(matches).length, QUIZ_ITEMS)}
            >
              Continue
            </Button>
          )}
        </div>
      )}

    </div>
  );
}
