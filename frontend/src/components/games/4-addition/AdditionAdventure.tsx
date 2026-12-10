import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui';
import confetti from 'canvas-confetti';
import { ArrowLeft, Play, CheckCircle2, XCircle, Star, Map } from 'lucide-react';
import { getBoundedAdditionOperands } from '@/lib/games/arithmeticBounds';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const CHARACTERS = ['🐻', '🐱', '🐸'];
const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍍'];

export interface AdditionAdventureHint {
    message: string;
    targetChoice: number;
}

export function getAdditionAdventureHint(num1: number, num2: number, fruit: string): AdditionAdventureHint {
    const targetChoice = num1 + num2;
    return {
        message: `Count ${num1} ${fruit} and ${num2} more ${fruit} together: ${targetChoice}!`,
        targetChoice,
    };
}

export function AdditionAdventure({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
    const [gameState, setGameState] = useState<'menu' | 'playing' | 'completed'>('menu');
    const [character, setCharacter] = useState('🐻');
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [, setLevel] = useState(1);
    
    // Question state
    const [num1, setNum1] = useState(0);
    const [num2, setNum2] = useState(0);
    const [fruit, setFruit] = useState('🍎');
    const [options, setOptions] = useState<number[]>([]);
    
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' | '' }>({ text: '', type: '' });
    
    const MAX_SCORE = 5;
    const isAssignedQuiz = allowSkip === false;
    const hintEnabled = allowSkip !== false && gameState === 'playing' && message.type === '';
    const hintDetails = getAdditionAdventureHint(num1, num2, fruit);
    const hint = useFreePlayHint({
        autoReveal: true,
        enabled: hintEnabled,
        resetKey: `${num1}-${num2}-${score}`,
    });
    const hintedChoice = hint.hintVisible ? hintDetails.targetChoice : null;

    const generateQuestion = () => {
        const [n1, n2] = getBoundedAdditionOperands();
        const correctAnswer = n1 + n2;
        const selectedFruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];
        
        // Generate options
        const opts = new Set<number>();
        opts.add(correctAnswer);
        while (opts.size < 4) {
            opts.add(Math.floor(Math.random() * 11));
        }
        
        setNum1(n1);
        setNum2(n2);
        setFruit(selectedFruit);
        setOptions(Array.from(opts).sort(() => Math.random() - 0.5));
        setMessage({ text: '', type: '' });
    };

    const startGame = (char: string) => {
        setCharacter(char);
        setScore(0);
        setAttempts(0);
        setLevel(1);
        setGameState('playing');
        generateQuestion();
    };

    const checkAnswer = (selected: number) => {
        if (gameState !== 'playing' || message.type !== '') return;
        
        const correctAnswer = num1 + num2;
        const newAttempts = attempts + 1;
        setAttempts(value => value + 1);

        if (allowSkip === false) {
            const isCorrect = selected === correctAnswer;
            const newScore = score + (isCorrect ? 1 : 0);
            setScore(newScore);
            setMessage({
                text: isCorrect ? 'Tama! (Correct!) 🎉' : 'Oops! That answer is incorrect.',
                type: isCorrect ? 'success' : 'error',
            });
            setTimeout(() => {
                if (newAttempts >= MAX_SCORE) {
                    setGameState('completed');
                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                } else {
                    if (newScore % 2 === 0) setLevel(l => l + 1);
                    generateQuestion();
                }
            }, 1500);
            return;
        }
        
        if (selected === correctAnswer) {
            setMessage({ text: 'Tama! (Correct!) 🎉', type: 'success' });
            const newScore = score + 1;
            setScore(newScore);
            
            if (isAssignedQuiz ? newAttempts >= MAX_SCORE : newScore >= MAX_SCORE) {
                setTimeout(() => {
                    setGameState('completed');
                    onComplete?.(newScore, newAttempts);
                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                }, 1000);
            } else {
                if (newScore % 2 === 0) setLevel(l => l + 1); // Level up every 2 questions
                setTimeout(generateQuestion, 1500);
            }
        } else {
            setMessage({ text: 'Oops! Subukan muli.', type: 'error' });
            setTimeout(() => {
                if (isAssignedQuiz) {
                    if (newAttempts >= MAX_SCORE) setGameState('completed');
                    else generateQuestion();
                } else {
                    setMessage({ text: '', type: '' });
                }
            }, 1500);
        }
    };

    return (
        <div {...hint.containerProps} className="w-full max-w-4xl mx-auto bg-indigo-50 p-6 md:p-10 rounded-[3rem] shadow-xl flex flex-col items-center relative border-8 border-indigo-300 min-h-[500px]">
            
            {/* Header */}
            <div className="w-full flex justify-between items-center mb-8 bg-white/80 backdrop-blur-sm p-4 rounded-3xl shadow-sm border border-indigo-200 flex-wrap gap-4">
                <h2 className="text-xl md:text-2xl font-bold font-display text-indigo-700 uppercase tracking-wide flex items-center gap-2">
                    <Map className="w-8 h-8 text-indigo-500" /> Addition Adventure
                </h2>
                {gameState === 'playing' && (
                    <div className="flex w-full flex-wrap justify-center gap-4 items-center md:w-auto md:justify-end">
                        {allowSkip !== false && (
                            <Button
                                variant="outline"
                                className="w-full max-w-sm md:w-auto border-2 border-indigo-400 text-indigo-700 font-bold hover:bg-indigo-50 rounded-xl bg-white"
                                onClick={() => setGameState('menu')}
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" /> Back
                            </Button>
                        )}
                        <div className="flex items-center gap-2 text-lg md:text-xl font-bold text-slate-700 bg-indigo-100 px-4 py-2 rounded-full shadow-sm">
                            <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
                            <span className="text-indigo-700">{score} / {MAX_SCORE}</span>
                        </div>
                        {onComplete && allowSkip !== false && (
                            <Button variant="outline" className="w-full max-w-sm md:w-auto border-2 border-indigo-400 text-indigo-700 font-bold hover:bg-indigo-50 rounded-xl bg-white" onClick={() => onComplete?.()}>
                                Skip Game ➡️
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {gameState === 'menu' && (
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center bg-white border-4 border-indigo-400 rounded-[2rem] p-8 w-full shadow-lg"
                >
                    <h3 className="text-2xl md:text-3xl font-bold text-slate-700 mb-2 font-display text-center">Piliin ang iyong karakter:</h3>
                    <p className="text-lg text-slate-500 mb-8 text-center">(Choose your character)</p>
                    
                    <div className="flex gap-6 mb-8 flex-wrap justify-center">
                        {CHARACTERS.map(c => (
                            <button
                                key={c}
                                onClick={() => startGame(c)}
                                className="text-7xl md:text-8xl p-6 bg-indigo-50 rounded-3xl border-4 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100 hover:scale-105 active:scale-95 transition-all shadow-sm"
                            >
                                {c}
                            </button>
                        ))}
                    </div>
                </motion.div>
            )}

            {gameState === 'playing' && (
                <div className="flex flex-col items-center w-full max-w-3xl">
                    
                    <div className="bg-white border-4 border-indigo-400 rounded-[2rem] p-6 md:p-8 w-full shadow-lg relative flex flex-col items-center">
                        
                        {/* Story Prompt */}
                        <div className="bg-indigo-50/50 p-4 md:p-6 rounded-3xl border-2 border-indigo-100 mb-8 w-full">
                            <p className="text-xl md:text-2xl font-medium text-slate-700 text-center leading-relaxed">
                                <span className="text-4xl align-middle mx-1">{character}</span> ay mayroong <strong className="text-indigo-600">{num1}</strong> {fruit} at nakakita ng <strong className="text-indigo-600">{num2}</strong> pa. Ilang prutas lahat ang nakita niya?
                            </p>
                        </div>
                        
                        {/* Visual Equation */}
                        <div className="flex items-center justify-center flex-wrap gap-4 text-4xl md:text-5xl mb-10 w-full drop-shadow-sm">
                            <div className="flex flex-wrap justify-center max-w-[200px] gap-1 bg-indigo-50 p-4 rounded-2xl border-2 border-indigo-100 min-h-[80px]">
                                {Array.from({ length: num1 }).map((_, i) => <motion.span key={`a-${i}`} initial={{scale:0}} animate={{scale:1}}>{fruit}</motion.span>)}
                            </div>
                            <span className="text-3xl font-bold text-indigo-400 mx-2">➕</span>
                            <div className="flex flex-wrap justify-center max-w-[200px] gap-1 bg-indigo-50 p-4 rounded-2xl border-2 border-indigo-100 min-h-[80px]">
                                {Array.from({ length: num2 }).map((_, i) => <motion.span key={`b-${i}`} initial={{scale:0}} animate={{scale:1}}>{fruit}</motion.span>)}
                            </div>
                        </div>

                        <FreePlayHint
                            showHintText={false}
                            enabled={hintEnabled}
                            hintReady={hint.hintReady}
                            hintVisible={hint.hintVisible}
                            hintText={hintDetails.message}
                            onReveal={hint.revealHint}
                            onDismiss={hint.dismissHint}
                            className="mb-6"
                        />
                        {/* Multiple Choice Options */}
                        <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
                            {options.map((opt, index) => (
                                <Button 
                                    key={index}
                                    data-hint-highlighted={hintedChoice === opt ? 'true' : undefined}
                                    className={`bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-3xl md:text-4xl h-20 rounded-2xl shadow-[0_4px_0_0_#4338ca] active:translate-y-1 active:shadow-none transition-all ${hintedChoice === opt ? 'ring-4 ring-amber-400 animate-pulse scale-105' : ''}`}
                                    onClick={() => checkAnswer(opt)}
                                    disabled={message.type !== ''}
                                >
                                    {opt}
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Feedback Message */}
                    <div className="h-20 mt-6 flex items-center justify-center w-full">
                        <AnimatePresence mode="wait">
                            {message.text && (
                                <motion.div
                                    key="feedback"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className={`flex items-center gap-3 px-6 py-4 rounded-full font-bold text-xl md:text-2xl border-2 shadow-sm ${
                                        message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'
                                    }`}
                                >
                                    {message.type === 'success' ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                                    {message.text}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            )}

            {gameState === 'completed' && (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center h-full flex-1 gap-6 text-center"
                >
                    <div className="text-8xl mb-4">{character}</div>
                    <h1 className="text-4xl md:text-5xl font-bold text-indigo-700 drop-shadow-sm">Adventure Complete!</h1>
                    <p className="text-xl md:text-2xl text-indigo-600 font-medium mb-4">You and {character} found all the fruits!</p>
                    
                    {allowSkip !== false && <Button
                            size="lg" 
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xl px-12 py-6 rounded-full shadow-[0_4px_0_0_#047857] active:translate-y-1 active:shadow-none transition-all"
                            onClick={() => setGameState('menu')}
                        >
                            Repeat Game <Play className="ml-2 w-6 h-6 fill-current" />
                    </Button>}
                        {onComplete && allowSkip === false && (
                            <Button
                                size="lg"
                                className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xl px-12 py-6 rounded-full"
                                onClick={() => onComplete?.(score, MAX_SCORE)}
                            >
                                Continue to Next Game
                            </Button>
                        )}
                </motion.div>
            )}
        </div>
    );
}
