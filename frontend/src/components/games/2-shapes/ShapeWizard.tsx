import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Heart, Star, Trophy } from 'lucide-react';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const CHARACTERS = ['🐰', '🐼', '🦕', '🦄'];
const SHAPES = ['circle', 'square', 'triangle'];
const QUIZ_ROUNDS = 10;
const GIFTS = ['🍦', '🚁', '🚲', '🎨', '🎮', '🎸', '🏆', '💎', '👑', '🍕'];

const WORLDS = [
  { id: 'jungle', name: '🌴 Jungle', cost: 0, color: 'from-[#2ecc71] to-[#27ae60]', text: 'text-green-900' },
  { id: 'space', name: '🚀 Space', cost: 100, color: 'from-[#2c3e50] to-[#1a252f]', text: 'text-white' },
];

export interface ShapeWizardHint {
  message: string;
  targetShape: string;
}

const WIZARD_CLUES: Record<string, string> = {
  circle: 'Cast the spell on the round CIRCLE (no corners)!',
  square: 'Cast the spell on the SQUARE with 4 equal sides!',
  triangle: 'Cast the spell on the TRIANGLE with 3 pointy corners!',
};

export function getShapeWizardHint(targetShape: string): ShapeWizardHint {
  return {
    message: WIZARD_CLUES[targetShape] ?? `Tap the glowing ${targetShape}!`,
    targetShape,
  };
}

export function ShapeWizard({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  const [screen, setScreen] = useState('start');
  const [stars, setStars] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [character, setCharacter] = useState('🐰');
  const [world, setWorld] = useState(WORLDS[0]);
  const [rewards, setRewards] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(30);
  const [targetShape, setTargetShape] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [latestReward, setLatestReward] = useState('');
  const [quizScore, setQuizScore] = useState(0);
  const [completedItems, setCompletedItems] = useState(0);
  const [isRoundLocked, setIsRoundLocked] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState('');
  const quizAdvanceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintEnabled = allowSkip !== false && screen === 'game' && timeLeft > 0 && Boolean(targetShape);
  const hintDetails = getShapeWizardHint(targetShape);
  const hint = useFreePlayHint({
    autoReveal: true,
    enabled: hintEnabled,
    resetKey: `${targetShape}-${stars}`,
  });
  const hintedShape = hint.hintVisible ? hintDetails.targetShape : null;

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (allowSkip !== false && screen === 'game' && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 0.1) {
            clearInterval(interval);
            setScreen('game-over');
            return 0;
          }
          return t - 0.1;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [allowSkip, screen, timeLeft]);

  useEffect(() => {
    return () => {
      if (quizAdvanceTimeout.current) clearTimeout(quizAdvanceTimeout.current);
    };
  }, []);

  const nextRound = () => {
    const target = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    setTargetShape(target);

    const opts = [...SHAPES].sort(() => Math.random() - 0.5).slice(0, 3);
    if (!opts.includes(target)) opts[0] = target;
    setOptions(opts.sort(() => Math.random() - 0.5));
  };

  const startGame = () => {
    setScreen('game');
    setTimeLeft(30);
    setLives(3);
    if (allowSkip === false) setAttempts(0);
    setQuizScore(0);
    setCompletedItems(0);
    setIsRoundLocked(false);
    setQuizFeedback('');
    nextRound();
  };

  const handleShapeClick = (shape: string) => {
    if (screen !== 'game' || timeLeft <= 0) return;

    if (allowSkip === false) {
      if (isRoundLocked || completedItems >= QUIZ_ROUNDS) return;

      const isCorrect = shape === targetShape;
      const newAttempts = attempts + 1;
      const newScore = quizScore + (isCorrect ? 1 : 0);
      const newCompletedItems = completedItems + 1;

      setAttempts(newAttempts);
      setQuizScore(newScore);
      setCompletedItems(newCompletedItems);
      setIsRoundLocked(true);
      setQuizFeedback(isCorrect ? 'Correct!' : 'Wrong answer');

      if (isCorrect) {
        setStars((currentStars) => currentStars + 10);
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
      }

      if (newCompletedItems < QUIZ_ROUNDS) {
        quizAdvanceTimeout.current = setTimeout(() => {
          nextRound();
          setIsRoundLocked(false);
          setQuizFeedback('');
        }, 700);
      }
      return;
    }

    setAttempts((currentAttempts) => currentAttempts + 1);
    if (shape === targetShape) {
      const oldStars = stars;
      const newStars = stars + 10;
      setStars(newStars);
      setTimeLeft((t) => Math.min(t + 3, 30));

      if (Math.floor(newStars / 100) > Math.floor(oldStars / 100)) {
        setLevel((l) => l + 1);
        const reward = GIFTS[Math.floor(Math.random() * GIFTS.length)];
        setRewards((prev) => [...prev, reward]);
        setLatestReward(reward);
        setScreen('reward');
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
      } else {
        nextRound();
      }
    } else {
      setLives((currentLives) => {
        if (currentLives <= 1) {
          setScreen('game-over');
          return 0;
        }
        return currentLives - 1;
      });
    }
  };

  const getSVG = (type: string) => {
    const colors = { circle: '#e74c3c', square: '#fff', triangle: '#2ecc71' };
    if (type === 'circle') {
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <circle cx="50" cy="50" r="40" fill={colors.circle} />
        </svg>
      );
    }
    if (type === 'square') {
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <rect x="15" y="15" width="70" height="70" fill={colors.square} />
        </svg>
      );
    }
    if (type === 'triangle') {
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <polygon points="50,15 85,85 15,85" fill={colors.triangle} />
        </svg>
      );
    }
    return null;
  };

  const getScreenClasses = () => {
    return 'w-full h-full flex flex-col items-center justify-center p-4 absolute inset-0 z-10';
  };

  const getSetupScreenClasses = () => {
    return 'absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-start overflow-y-auto p-4 pt-32 pb-8 md:justify-center md:pt-24';
  };

  return (
    <div {...hint.containerProps} className={`w-full max-w-4xl mx-auto bg-gradient-to-b ${world.color} rounded-[3rem] shadow-2xl flex flex-col items-center relative overflow-hidden shrink-0 h-[600px] border-4 border-white/20 transition-colors duration-700`}>
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-col gap-3 md:flex-row md:justify-between md:items-start pointer-events-none">
        <div className="flex gap-2 md:gap-4 flex-wrap">
          <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full text-white font-bold shadow-sm pointer-events-auto">
            <Star className="text-yellow-400 fill-yellow-400 w-4 h-4 md:w-5 md:h-5" /> {stars}
          </div>
          <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full text-white font-bold shadow-sm pointer-events-auto">
            <Trophy className="text-blue-400 fill-blue-400 w-4 h-4 md:w-5 md:h-5" /> Level {level}
          </div>
          {allowSkip !== false && (
            <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full text-white font-bold shadow-sm pointer-events-auto">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 md:w-5 md:h-5 ${i < lives ? 'text-red-500 fill-red-500' : 'text-gray-500 fill-gray-500 opacity-50'}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-2 md:w-auto">
          {screen === 'game' && allowSkip !== false && (
            <Button
              variant="outline"
              className="bg-white/90 border-2 border-purple-300 text-purple-700 font-bold shadow-sm pointer-events-auto rounded-xl w-full max-w-sm justify-center md:w-auto"
              onClick={() => setScreen('world-map')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Map
            </Button>
          )}
          {onComplete && allowSkip !== false && (
            <Button
              variant="outline"
              className="bg-white/90 border-2 border-purple-300 text-purple-700 font-bold hover:bg-purple-100 shadow-sm pointer-events-auto rounded-xl w-full max-w-sm justify-center md:w-auto"
              onClick={() => onComplete?.()}
            >
              Next Game ➡️
            </Button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {screen === 'start' && (
          <motion.div key="start" className={getScreenClasses()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
            <h1 className="text-5xl md:text-7xl font-display font-extrabold text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] mb-8 tracking-widest text-center">
              Shape Wizard
            </h1>
            <Button size="lg" className="bg-[#9b59b6] hover:bg-[#8e44ad] text-white font-bold text-3xl py-8 px-16 rounded-full shadow-[0_8px_0_0_#7d3c98] active:translate-y-2 active:shadow-none transition-all" onClick={() => setScreen('char-select')}>
              PLAY!
            </Button>
          </motion.div>
        )}

        {screen === 'char-select' && (
          <motion.div key="char-select" className={getSetupScreenClasses()} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
            <div className="mb-4 mt-16 flex w-full max-w-md justify-start md:mt-0">
              <Button
                variant="outline"
                className="bg-white/90 border-2 border-purple-300 text-purple-700 font-bold shadow-sm rounded-xl"
                onClick={() => setScreen('start')}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            </div>

            <h3 className="mb-8 text-center text-3xl font-bold text-white drop-shadow-md md:text-5xl">Pick a Buddy</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-12">
              {CHARACTERS.map((char) => (
                <div
                  key={char}
                  onClick={() => setCharacter(char)}
                  className={`text-6xl md:text-8xl p-6 rounded-3xl cursor-pointer transition-all ${
                    character === char
                      ? 'bg-white/40 border-4 border-[#f1c40f] scale-110 shadow-lg'
                      : 'bg-white/20 border-4 border-transparent hover:bg-white/30 hover:scale-105'
                  }`}
                >
                  {char}
                </div>
              ))}
            </div>
            <Button size="lg" className="bg-[#9b59b6] hover:bg-[#8e44ad] text-white font-bold text-2xl py-6 px-16 rounded-full shadow-[0_6px_0_0_#7d3c98] active:translate-y-2 active:shadow-none transition-all" onClick={() => setScreen('world-map')}>
              CONTINUE
            </Button>
          </motion.div>
        )}

        {screen === 'world-map' && (
          <motion.div key="world-map" className={getSetupScreenClasses()} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <div className="mb-4 mt-16 flex w-full max-w-md justify-start md:mt-0">
              <Button
                variant="outline"
                className="bg-white/90 border-2 border-purple-300 text-purple-700 font-bold shadow-sm rounded-xl"
                onClick={() => setScreen('char-select')}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            </div>

            <div className="bg-black/40 p-4 md:p-6 rounded-3xl mb-8 w-full max-w-md border-2 border-white/20 shadow-inner backdrop-blur-sm text-center">
              <div className="text-sm md:text-base font-bold text-gray-300 mb-2 uppercase tracking-widest">My Rewards</div>
              <div className="text-3xl md:text-5xl min-h-[60px]">
                {rewards.length > 0 ? rewards.join(' ') : <span className="text-white/30 text-xl">Play to unlock rewards!</span>}
              </div>
            </div>

            <h3 className="text-3xl md:text-4xl font-bold text-white drop-shadow-md mb-8 text-center">Select World</h3>

            <div className="flex flex-col md:flex-row gap-6 w-full max-w-md justify-center">
              {WORLDS.map((currentWorld) => {
                const isUnlocked = stars >= currentWorld.cost;
                const isSelected = world.id === currentWorld.id;
                return (
                  <Button
                    key={currentWorld.id}
                    variant={isSelected ? 'default' : 'secondary'}
                    size="lg"
                    className={`flex-1 py-8 text-xl md:text-2xl font-bold rounded-2xl shadow-lg border-2 ${
                      isSelected ? 'border-[#f1c40f] ring-4 ring-[#f1c40f]/50' : 'border-transparent'
                    } ${!isUnlocked ? 'opacity-50 grayscale' : ''}`}
                    onClick={() => {
                      if (isUnlocked) setWorld(currentWorld);
                    }}
                  >
                    {isUnlocked ? currentWorld.name : `🔒 ${currentWorld.cost} Stars`}
                  </Button>
                );
              })}
            </div>

            <Button size="lg" className="mt-8 bg-[#2ecc71] hover:bg-[#27ae60] text-white font-bold text-3xl py-8 px-24 rounded-full shadow-[0_8px_0_0_#1e8449] active:translate-y-2 active:shadow-none transition-all md:mt-12" onClick={startGame}>
              GO!
            </Button>
          </motion.div>
        )}

        {screen === 'game' && (
          <motion.div key="game" className={getScreenClasses()} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <div className="bg-white/20 backdrop-blur-md px-8 py-4 rounded-full shadow-lg border border-white/30 mb-12 mt-12 md:mt-0">
              <h3 className="text-2xl md:text-4xl font-bold text-white drop-shadow-md flex items-center gap-4">
                <span className="text-4xl md:text-5xl bg-black/20 p-2 rounded-full">{character}</span>
                <span>
                  {allowSkip === false && <span className="block text-sm uppercase tracking-widest text-white/80">Question {Math.min(completedItems + 1, QUIZ_ROUNDS)} of {QUIZ_ROUNDS}</span>}
                  Find the <span className="text-[#f1c40f] uppercase tracking-wider">{targetShape}</span>
                </span>
              </h3>
            </div>

            {allowSkip === false && (
              <div className={`mb-6 h-8 text-2xl font-bold ${quizFeedback === 'Correct!' ? 'text-green-200' : 'text-red-200'}`}>
                {quizFeedback}
              </div>
            )}

            <FreePlayHint
              showHintText={false}
              enabled={hintEnabled}
              hintReady={hint.hintReady}
              hintVisible={hint.hintVisible}
              hintText={hintDetails.message}
              onReveal={hint.revealHint}
              onDismiss={hint.dismissHint}
              className="mb-4"
            />
            <div className="flex justify-center items-center gap-6 md:gap-12 w-full px-4">
              {options.map((shape, idx) => (
                <motion.div
                  key={idx}
                  data-hint-highlighted={hintedShape === shape ? 'true' : undefined}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={`w-24 h-24 md:w-36 md:h-36 cursor-pointer drop-shadow-[0_10px_10px_rgba(0,0,0,0.3)] bg-white/10 rounded-3xl p-4 border-2 border-white/20 hover:bg-white/30 hover:border-white/60 transition-colors ${allowSkip === false && isRoundLocked ? 'pointer-events-none opacity-70' : ''} ${hintedShape === shape ? 'ring-4 ring-amber-400 animate-pulse bg-amber-200/30' : ''}`}
                  onClick={() => handleShapeClick(shape)}
                >
                  {getSVG(shape)}
                </motion.div>
              ))}
            </div>

            {allowSkip !== false && (
              <div className="absolute bottom-8 md:bottom-12 w-3/4 max-w-xl h-4 md:h-6 bg-black/40 rounded-full overflow-hidden shadow-inner border border-white/20 p-1">
                <div
                  className={`h-full rounded-full transition-all duration-100 ease-linear ${timeLeft < 10 ? 'bg-red-500 animate-pulse' : 'bg-[#e74c3c]'}`}
                  style={{ width: `${(timeLeft / 30) * 100}%` }}
                />
              </div>
            )}

            {allowSkip === false && completedItems >= QUIZ_ROUNDS && onComplete && (
              <Button
                size="lg"
                className="mt-8 bg-green-500 hover:bg-green-600 text-white font-bold text-2xl py-8 px-12 rounded-full shadow-[0_6px_0_0_#2e7d32] animate-in slide-in-from-bottom-8 active:translate-y-2 active:shadow-none transition-all"
                onClick={() => onComplete?.(quizScore, QUIZ_ROUNDS)}
              >
                Continue Quiz
              </Button>
            )}
          </motion.div>
        )}

        {screen === 'reward' && (
          <motion.div key="reward" className={getScreenClasses()} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.5 }}>
            <h1 className="text-6xl md:text-8xl font-display font-extrabold text-[#f1c40f] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] mb-8">
              LEVEL UP!
            </h1>
            <motion.div
              initial={{ rotate: -180, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', bounce: 0.6 }}
              className="text-[120px] md:text-[160px] drop-shadow-2xl mb-12 bg-white/20 p-8 rounded-full border-4 border-[#f1c40f]"
            >
              {latestReward}
            </motion.div>
            <Button
              size="lg"
              className="bg-[#9b59b6] hover:bg-[#8e44ad] text-white font-bold text-2xl py-8 px-16 rounded-full shadow-[0_8px_0_0_#7d3c98] active:translate-y-2 active:shadow-none transition-all"
              onClick={() => {
                nextRound();
                setScreen('game');
              }}
            >
              CONTINUE
            </Button>
            {allowSkip === false && completedItems >= QUIZ_ROUNDS && onComplete && (
              <Button
                size="lg"
                className="mt-4 bg-green-500 hover:bg-green-600 text-white font-bold text-2xl py-8 px-16 rounded-full shadow-[0_8px_0_0_#1e8449] active:translate-y-2 active:shadow-none transition-all"
                onClick={() => onComplete?.(quizScore, QUIZ_ROUNDS)}
              >
                Continue Quiz
              </Button>
            )}
          </motion.div>
        )}

        {screen === 'game-over' && (
          <motion.div key="game-over" className={getScreenClasses()} initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <h1 className="text-6xl md:text-8xl font-display font-extrabold text-red-500 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] mb-8 uppercase">
              {timeLeft <= 0.1 ? "Time's Up!" : 'Game Over!'}
            </h1>
            <div className="text-2xl md:text-4xl text-white font-bold mb-12 drop-shadow-md">
              You reached <span className="text-[#f1c40f]">Level {level}</span> with <span className="text-[#f1c40f]">{stars} Stars</span>!
            </div>
            <Button
              size="lg"
              className="bg-[#34495e] hover:bg-[#2c3e50] text-white font-bold text-2xl py-8 px-16 rounded-full shadow-[0_8px_0_0_#1a252f] active:translate-y-2 active:shadow-none transition-all"
              onClick={() => {
                setStars(0);
                setLevel(1);
                setRewards([]);
                setScreen('world-map');
              }}
            >
              BACK TO MAP
            </Button>
            {allowSkip === false && completedItems >= QUIZ_ROUNDS && onComplete && (
              <Button
                size="lg"
                className="mt-4 bg-green-500 hover:bg-green-600 text-white font-bold text-2xl py-8 px-16 rounded-full shadow-[0_8px_0_0_#1e8449] active:translate-y-2 active:shadow-none transition-all"
                onClick={() => onComplete?.(quizScore, QUIZ_ROUNDS)}
              >
                Continue Quiz
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
