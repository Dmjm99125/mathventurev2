import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui';
import confetti from 'canvas-confetti';
import { Play, CheckCircle2, XCircle, Star, Cherry } from 'lucide-react';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const FRUITS = ['🍎', '🍌', '🍓', '🍊', '🍇', '🍒'];

export interface FruitPopMathHint {
    message: string;
    answer: number;
}

export function getFruitPopMathHint(num1: number, num2: number, fruit: string): FruitPopMathHint {
    const answer = num1 + num2;
    return {
        message: `Count ${num1} ${fruit} on top and ${num2} ${fruit} on bottom: ${num1} + ${num2} = ${answer}!`,
        answer,
    };
}

export function FruitPopMath({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
    const [num1, setNum1] = useState(0);
    const [num2, setNum2] = useState(0);
    const [fruit, setFruit] = useState('🍎');
    const [userAnswer, setUserAnswer] = useState('');
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' | '' }>({ text: '', type: '' });
    const [isCompleted, setIsCompleted] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    
    const MAX_SCORE = 5;
    const isAssignedQuiz = allowSkip === false;
    const hintEnabled = allowSkip !== false && !isCompleted && message.type === '';
    const hintDetails = getFruitPopMathHint(num1, num2, fruit);
    const hint = useFreePlayHint({
        autoReveal: true,
        enabled: hintEnabled,
        resetKey: `${num1}-${num2}-${fruit}-${score}`,
    });

    useEffect(() => {
        newQuestion();
    }, []);

    const newQuestion = () => {
        // Keep sum <= 10
        const n1 = Math.floor(Math.random() * 6);
        const n2 = Math.floor(Math.random() * (11 - n1));
        
        // Pick a random fruit
        setFruit(FRUITS[Math.floor(Math.random() * FRUITS.length)]);
        setNum1(n1);
        setNum2(n2);
        setUserAnswer('');
        setMessage({ text: '', type: '' });
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            checkAnswer();
        }
    };

    const checkAnswer = () => {
        if (userAnswer === '' || message.type !== '' || isCompleted) return;
        
        const answer = parseInt(userAnswer, 10);
        const newAttempts = attempts + 1;
        setAttempts(value => value + 1);

        if (allowSkip === false) {
            const isCorrect = answer === num1 + num2;
            const newScore = score + (isCorrect ? 1 : 0);
            setScore(newScore);
            setMessage({
                text: isCorrect ? 'Great Job! 🎉' : `That answer is incorrect. Count the ${fruit}!`,
                type: isCorrect ? 'success' : 'error',
            });
            setTimeout(() => {
                if (newAttempts >= MAX_SCORE) {
                    setIsCompleted(true);
                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                } else {
                    newQuestion();
                }
            }, 1500);
            return;
        }
        
        if (answer === num1 + num2) {
            setMessage({ text: 'Great Job! 🎉', type: 'success' });
            const newScore = score + 1;
            setScore(newScore);
            
            if (isAssignedQuiz ? newAttempts >= MAX_SCORE : newScore >= MAX_SCORE) {
                setTimeout(() => {
                    setIsCompleted(true);
                    onComplete?.(newScore, newAttempts);
                    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
                }, 1000);
            } else {
                setTimeout(newQuestion, 1500);
            }
        } else {
            setMessage({ text: `Try again! You can count the ${fruit}!`, type: 'error' });
            setTimeout(() => {
                if (isAssignedQuiz) {
                    if (newAttempts >= MAX_SCORE) setIsCompleted(true);
                    else newQuestion();
                } else {
                    setMessage({ text: '', type: '' });
                    setUserAnswer('');
                    inputRef.current?.focus();
                }
            }, 1500);
        }
    };

    const renderFruits = (count: number) => {
        return (
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-[200px] min-h-[50px]">
                {Array.from({ length: count }).map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{ scale: 0, y: -20 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={{ type: 'spring', delay: i * 0.05, bounce: 0.5 }}
                        className="text-4xl md:text-5xl drop-shadow-sm"
                    >
                        {fruit}
                    </motion.div>
                ))}
            </div>
        );
    };

    return (
        <div {...hint.containerProps} className="w-full max-w-4xl mx-auto bg-fuchsia-50 p-6 md:p-10 rounded-[3rem] shadow-xl flex flex-col items-center relative border-8 border-fuchsia-300 min-h-[500px]">
            
            {/* Header */}
            <div className="w-full flex justify-between items-center mb-8 bg-white/80 backdrop-blur-sm p-4 rounded-3xl shadow-sm border border-fuchsia-200 flex-wrap gap-4">
                <h2 className="text-xl md:text-2xl font-bold font-display text-fuchsia-700 uppercase tracking-wide flex items-center gap-2">
                    <Cherry className="w-8 h-8 text-fuchsia-500 fill-fuchsia-500" /> Fruit Pop Math
                </h2>
                <div className="flex w-full flex-wrap justify-center gap-4 items-center md:w-auto md:justify-end">
                    <div className="flex items-center gap-2 text-lg md:text-xl font-bold text-slate-700 bg-fuchsia-100 px-4 py-2 rounded-full shadow-sm">
                        <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
                        <span className="text-fuchsia-700">{score} / {MAX_SCORE}</span>
                    </div>
                    {onComplete && allowSkip !== false && (
                        <Button variant="outline" className="w-full max-w-sm md:w-auto border-2 border-fuchsia-400 text-fuchsia-700 font-bold hover:bg-fuchsia-50 rounded-xl bg-white" onClick={() => onComplete?.()}>
                            Skip Game ➡️
                        </Button>
                    )}
                </div>
            </div>

            {!isCompleted ? (
                <div className="flex flex-col items-center w-full max-w-2xl">
                    
                    <div className="bg-white border-4 border-fuchsia-400 rounded-[2rem] p-8 w-full shadow-lg relative flex flex-col items-center">
                        
                        {/* Top Fruits */}
                        <div className="bg-fuchsia-50/50 p-4 rounded-3xl border-2 border-fuchsia-100 mb-6 flex justify-center w-full max-w-xs">
                            {renderFruits(num1)}
                        </div>
                        
                        {/* Math Equation */}
                        <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-3 text-3xl md:text-6xl font-bold text-slate-700 mb-6 font-display">
                            <span className="text-fuchsia-600">{num1}</span>
                            <span className="text-pink-400">+</span>
                            <span className="text-fuchsia-600">{num2}</span>
                            <span className="text-purple-400">=</span>
                            <input
                                ref={inputRef}
                                data-hint-highlighted={hint.hintVisible ? 'true' : undefined}
                                type="number"
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                onKeyDown={handleKeyDown}
                                disabled={message.type !== ''}
                                className={`w-24 h-16 text-center text-3xl md:w-28 md:h-20 md:text-5xl font-bold rounded-2xl border-4 shadow-inner outline-none transition-all
                                    ${message.type === 'error' ? 'border-rose-400 bg-rose-50 text-rose-500' : 
                                      message.type === 'success' ? 'border-emerald-400 bg-emerald-50 text-emerald-500' : 
                                      'border-slate-300 bg-slate-50 focus:border-fuchsia-400 focus:ring-4 focus:ring-fuchsia-200 text-slate-700'}
                                    ${hint.hintVisible ? 'ring-4 ring-amber-400 border-amber-400 animate-pulse' : ''}
                                `}
                                placeholder="?"
                            />
                        </div>

                        {/* Bottom Fruits */}
                        <div className="bg-fuchsia-50/50 p-4 rounded-3xl border-2 border-fuchsia-100 flex justify-center w-full max-w-xs">
                            {renderFruits(num2)}
                        </div>

                        <Button 
                            className="mt-8 bg-fuchsia-500 hover:bg-fuchsia-600 text-white font-bold text-xl px-12 py-6 rounded-full shadow-[0_4px_0_0_#c026d3] active:translate-y-1 active:shadow-none transition-all w-full md:w-auto min-w-[250px]"
                            onClick={checkAnswer}
                            disabled={!userAnswer || message.type !== ''}
                        >
                            Check Answer
                        </Button>
                    </div>

                    <FreePlayHint
                        showHintText={false}
                        enabled={hintEnabled}
                        hintReady={hint.hintReady}
                        hintVisible={hint.hintVisible}
                        hintText={hintDetails.message}
                        onReveal={hint.revealHint}
                        onDismiss={hint.dismissHint}
                        className="mt-4"
                    />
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
            ) : (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center h-full flex-1 gap-6 text-center"
                >
                    <div className="text-8xl mb-4">🍇🍊🍓</div>
                    <h1 className="text-4xl md:text-5xl font-bold text-fuchsia-700 drop-shadow-sm">Fruit Pop Genius!</h1>
                    <p className="text-xl md:text-2xl text-fuchsia-600 font-medium mb-4">You solved all the fruit math problems!</p>
                    
                    {allowSkip !== false && <Button
                            size="lg" 
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xl px-12 py-6 rounded-full shadow-[0_4px_0_0_#047857] active:translate-y-1 active:shadow-none transition-all"
                            onClick={() => {
                                setScore(0);
                                setAttempts(0);
                                setIsCompleted(false);
                                newQuestion();
                            }}
                        > Repeat Game <Play className="ml-2 w-6 h-6 fill-current" />
                        </Button>}
                        {onComplete && allowSkip === false && (
                            <Button
                                size="lg"
                                className="bg-fuchsia-500 hover:bg-fuchsia-600 text-white font-bold text-xl px-12 py-6 rounded-full"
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
