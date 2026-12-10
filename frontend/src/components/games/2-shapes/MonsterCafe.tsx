import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const ITEMS = [
    { id: 1, name: "clock", emoji: "🕒", shape: "circle" },
    { id: 2, name: "ball", emoji: "⚽", shape: "circle" },
    { id: 3, name: "window", emoji: "🪟", shape: "square" },
    { id: 4, name: "box", emoji: "📦", shape: "square" },
    { id: 5, name: "triangle", emoji: "🔺", shape: "triangle" },
    { id: 6, name: "tent", emoji: "⛺", shape: "triangle" },
];

const SHAPES = ["circle", "square", "triangle"];
const QUIZ_ROUNDS = 10;
const SHAPE_EMOJI: Record<string, string> = {
    circle: "⚪",
    square: "🟦",
    triangle: "🔺",
};

export interface MonsterCafeHint {
  message: string;
  targetShape: string;
}

export function getMonsterCafeHint(
  currentShape: string,
  choices: { name: string; shape: string }[],
): MonsterCafeHint {
  const match = choices.find((item) => item.shape === currentShape);
  return {
    message: match
      ? `Feed the monster the ${match.name} — it has a ${currentShape} shape!`
      : `Find the food shaped like a ${currentShape}!`,
    targetShape: currentShape,
  };
}

export function MonsterCafe({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  const [currentShape, setCurrentShape] = useState('circle');
  const [choices, setChoices] = useState<typeof ITEMS>([]);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [completedItems, setCompletedItems] = useState(0);
  const [gameState, setGameState] = useState<'playing'|'correct'|'wrong'|'completed'>('playing');
  const [roundId, setRoundId] = useState(0); // to force remount of items
  
  const quizAdvanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintEnabled = allowSkip !== false && gameState === 'playing';
  const hintDetails = getMonsterCafeHint(currentShape, choices);
  const hint = useFreePlayHint({
    autoReveal: true,
    enabled: hintEnabled,
    resetKey: roundId,
  });

  const startRound = () => {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    setCurrentShape(shape);
    
    const correctItems = ITEMS.filter(i => i.shape === shape);
    const correctItem = correctItems[Math.floor(Math.random() * correctItems.length)];
    
    const wrongItems = ITEMS.filter(i => i.shape !== shape)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    setChoices([correctItem, ...wrongItems].sort(() => Math.random() - 0.5));
    setGameState('playing');
    setRoundId(prev => prev + 1);
  };

  useEffect(() => {
    startRound();

    return () => {
      if (quizAdvanceTimeoutRef.current) {
        clearTimeout(quizAdvanceTimeoutRef.current);
      }
    };
  }, []);

  const handleItemClick = (item: typeof ITEMS[0]) => {
    if (gameState !== 'playing') return;

    if (allowSkip === false) {
      const isCorrect = item.shape === currentShape;
      const newAttempts = attempts + 1;
      const newScore = score + (isCorrect ? 1 : 0);
      const newCompletedItems = completedItems + 1;

      setAttempts(newAttempts);
      setCompletedItems(newCompletedItems);
      setScore(newScore);
      setGameState(newCompletedItems >= QUIZ_ROUNDS ? 'completed' : isCorrect ? 'correct' : 'wrong');

      if (isCorrect) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }

      if (newCompletedItems < QUIZ_ROUNDS) {
        quizAdvanceTimeoutRef.current = setTimeout(() => {
          quizAdvanceTimeoutRef.current = null;
          startRound();
        }, 800);
      }

      return;
    }

    setAttempts(currentAttempts => currentAttempts + 1);
    if (item.shape === currentShape) {
      const newScore = score + 1;
      setScore(newScore);
      setGameState('correct');
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    } else {
      setGameState('wrong');
    }
  };

  return (
    <div {...hint.containerProps} className="w-full max-w-md mx-auto bg-[#3b2b22] p-4 md:p-6 rounded-[3rem] shadow-2xl flex flex-col items-center relative overflow-hidden shrink-0 h-fit">
      
      {/* Game Card Container */}
      <div className="w-full bg-[#fdeacb] p-4 md:p-6 rounded-[2rem] flex flex-col items-center flex-1 h-full shadow-inner relative mt-4 md:mt-0">
        
        {/* Top Header Row */}
        <div className="w-full flex justify-between items-center mb-4 flex-wrap gap-4">
          <h2 className="text-2xl md:text-3xl font-bold font-display text-orange-800">👾 Monster Cafe</h2>
          
          <div className="flex w-full flex-col items-stretch gap-3 md:w-auto md:flex-row md:items-center">
            <div className="text-lg md:text-xl font-bold text-gray-700 bg-white/60 px-4 py-2 rounded-full shadow-sm border border-orange-200">
               Score: <span className="text-orange-600">{score}</span>
            </div>
            {onComplete && allowSkip !== false && (
              <Button 
                variant="outline" 
                className="bg-white/80 border-2 border-orange-300 text-orange-800 font-bold hover:bg-orange-100 rounded-xl w-full justify-center md:w-auto"
                onClick={() => onComplete?.()}
              >
                Next Game ➡️
              </Button>
            )}
          </div>
        </div>

        <p className="text-lg md:text-xl font-bold text-gray-800 flex items-center justify-center gap-3 mb-6 bg-orange-100 px-6 py-3 rounded-2xl border-2 border-orange-200 shadow-sm w-full md:w-auto text-center flex-col sm:flex-row">
          <span className="text-5xl">{SHAPE_EMOJI[currentShape]}</span> 
          <span>Feed me this shape!</span>
        </p>

        {/* Monster */}
        <div className="flex flex-col items-center mb-8 relative">
          <div className="text-[5rem] mb-2 animate-bounce">👀</div>
          <div
            className={`w-36 h-20 rounded-b-[5rem] transition-colors duration-300 shadow-inner relative flex items-center justify-center
              ${gameState === 'correct' ? 'bg-green-400' : gameState === 'wrong' ? 'bg-red-400' : 'bg-black'}`}
          >
            {gameState === 'wrong' && <span className="text-4xl">😢</span>}
            {gameState === 'correct' && <span className="text-4xl">😋</span>}
          </div>
          
          <div className={`mt-4 text-2xl font-bold transition-all ${gameState === 'playing' ? 'text-orange-900/60' : gameState === 'correct' ? 'text-green-600 scale-110' : 'text-red-600 scale-110'}`}>
            {gameState === 'playing' ? 'Click an item to feed me!' : gameState === 'correct' ? 'YUM! 😋' : 'Oops! 😢'}
          <FreePlayHint
            showHintText={false}
            enabled={hintEnabled}
            hintReady={hint.hintReady}
            hintVisible={hint.hintVisible}
            hintText={hintDetails.message}
            onReveal={hint.revealHint}
            onDismiss={hint.dismissHint}
            className="mt-3"
          />
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-2 gap-4 w-full px-2 md:px-6 z-10" key={roundId}>
          {choices.map((item, idx) => {
            const isHinted = hint.hintVisible && item.shape === hintDetails.targetShape;
            return (
            <motion.div
              key={`${roundId}-${idx}`}
              data-hint-highlighted={isHinted ? 'true' : undefined}
              onClick={() => handleItemClick(item)}
              whileTap={{ scale: 0.95 }}
              className={`bg-[#fee1b5] border-b-4 border-[#e6b87c] p-4 rounded-2xl flex flex-col items-center cursor-pointer ${gameState !== 'playing' ? 'opacity-50 pointer-events-none' : 'hover:-translate-y-1'} ${isHinted ? 'ring-4 ring-amber-400 animate-pulse scale-105' : ''}`}

            >
              <span className="text-[4rem] mb-2 pointer-events-none drop-shadow-sm">{item.emoji}</span>
              <span className="font-bold text-orange-900 capitalize pointer-events-none">{item.name}</span>
            </motion.div>
          );
          })}
        </div>

        {/* Next Round */}
        <div className="h-20 flex items-center justify-center mt-6 w-full">
          {allowSkip !== false && gameState !== 'playing' && gameState !== 'completed' && (
            <Button
              size="lg"
              className={`w-full font-bold text-xl py-8 rounded-2xl shadow-[0_6px_0_0_rgba(0,0,0,0.2)] animate-in slide-in-from-bottom-4 active:translate-y-1 active:shadow-none transition-all ${
                  gameState === 'correct' ? 'bg-green-500 hover:bg-green-600' : 'bg-orange-500 hover:bg-orange-600'
              }`}
              onClick={startRound}
            >
              {gameState === 'correct' ? 'Next Customer' : 'Try Again'}
            </Button>
          )}
          {gameState === 'completed' && onComplete && (
            <Button
              size="lg"
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold text-xl py-8 rounded-2xl shadow-[0_6px_0_0_rgba(0,0,0,0.2)] animate-in slide-in-from-bottom-4 active:translate-y-1 active:shadow-none transition-all"
              onClick={() => onComplete?.(score, QUIZ_ROUNDS)}
            >
              Continue
            </Button>
          )}
        </div>

      </div>

    </div>
  );
}
