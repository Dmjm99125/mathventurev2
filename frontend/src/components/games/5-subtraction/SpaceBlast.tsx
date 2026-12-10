import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui';
import confetti from 'canvas-confetti';
import { Play, ChevronRight } from 'lucide-react';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const RANKS = [
    { name: "Moon Explorer", icon: "🧑‍🚀" },
    { name: "Galaxy Captain", icon: "🛸" },
    { name: "Cosmic Superstar", icon: "🌟" },
    { name: "Master of the Universe", icon: "👑" }
];

function createAudioContext() {
    const legacyWindow = window as Window & typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
    };
    const AudioContextCtor = window.AudioContext ?? legacyWindow.webkitAudioContext;
    return AudioContextCtor ? new AudioContextCtor() : null;
}

export interface SpaceBlastHint {
    message: string;
    targetAnswer: number;
}

export function getSpaceBlastHint(num1: number, num2: number): SpaceBlastHint {
    const targetAnswer = num1 - num2;
    return {
        message: `Subtract ${num2} from ${num1}: ${num1} - ${num2} = ${targetAnswer}.`,
        targetAnswer,
    };
}

export function SpaceBlast({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
    const [num1, setNum1] = useState(0);
    const [num2, setNum2] = useState(0);
    const [options, setOptions] = useState<number[]>([]);
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [currentQuestion, setCurrentQuestion] = useState(1);

    const [isCompleted, setIsCompleted] = useState(false);
    const [isAnswerLocked, setIsAnswerLocked] = useState(false);
    const [wrongGuesses, setWrongGuesses] = useState<number[]>([]);
    const [selectedCorrectAnswer, setSelectedCorrectAnswer] = useState<number | null>(null);

    const MAX_SCORE = 5;
    const isAssignedQuiz = allowSkip === false;
    const hintEnabled = allowSkip !== false && !isCompleted;
    const hintDetails = getSpaceBlastHint(num1, num2);
    const hint = useFreePlayHint({
        autoReveal: true,
        enabled: hintEnabled,
        resetKey: `${currentQuestion}-${num1}-${num2}`,
    });
    const hintedAnswer = hint.hintVisible ? hintDetails.targetAnswer : null;

    const playLaserSound = (isCorrect: boolean) => {
        const audioCtx = createAudioContext();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (isCorrect) {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(900, now + 0.15);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(100, now + 0.2);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        }
    };

    const playChimeSound = () => {
        const audioCtx = createAudioContext();
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        const notes = [261.63, 329.63, 392.00, 523.25];
        notes.forEach((freq, index) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + (index * 0.1));
            gain.gain.setValueAtTime(0.2, now + (index * 0.1));
            gain.gain.exponentialRampToValueAtTime(0.01, now + (index * 0.1) + 0.2);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + (index * 0.1));
            osc.stop(now + (index * 0.1) + 0.2);
        });
    };

    const generateQuestion = () => {
        const n1 = Math.floor(Math.random() * 5) + 3; // 3 to 7
        const n2 = Math.floor(Math.random() * (n1 + 1)); // 0 to n1
        const correctAnswer = n1 - n2;

        setWrongGuesses([]);
        setIsAnswerLocked(false);
        setSelectedCorrectAnswer(null);

        const opts = new Set<number>();
        opts.add(correctAnswer);

        while (opts.size < 4) {
            let fake = Math.floor(Math.random() * 8); // 0 to 7
            opts.add(fake);
        }

        setNum1(n1);
        setNum2(n2);
        setOptions(Array.from(opts).sort(() => Math.random() - 0.5));
    };

    useEffect(() => {
        generateQuestion();
    }, []);

    const checkAnswer = (selected: number) => {
        if (isAnswerLocked || wrongGuesses.includes(selected)) return;

        const newAttempts = attempts + 1;
        setAttempts(prev => prev + 1);
        const correctAnswer = num1 - num2;

        if (allowSkip === false) {
            const isCorrect = selected === correctAnswer;
            const newScore = score + (isCorrect ? 1 : 0);
            playLaserSound(isCorrect);
            setScore(newScore);
            setIsAnswerLocked(true);
            setSelectedCorrectAnswer(isCorrect ? selected : null);
            if (!isCorrect && !wrongGuesses.includes(selected)) {
                setWrongGuesses(prev => [...prev, selected]);
            }
            setCurrentQuestion(q => q + 1);
            setTimeout(() => {
                if (newAttempts >= MAX_SCORE) {
                    playChimeSound();
                    setIsCompleted(true);
                    confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 }, colors: ['#f43f5e', '#0ea5e9', '#10b981', '#f59e0b'] });
                } else {
                    generateQuestion();
                }
            }, 1000);
            return;
        }

        if (selected === correctAnswer) {
            playLaserSound(true);
            setIsAnswerLocked(true);
            setSelectedCorrectAnswer(selected);

            const newScore = score + 1;
            setScore(newScore);

            if (isAssignedQuiz ? newAttempts >= MAX_SCORE : currentQuestion >= MAX_SCORE) {
                setTimeout(() => {
                    playChimeSound();
                    setIsCompleted(true);
                    onComplete?.(newScore, newAttempts);
                    confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 }, colors: ['#f43f5e', '#0ea5e9', '#10b981', '#f59e0b'] });
                }, 800);
            } else {
                setCurrentQuestion(q => q + 1);
                setTimeout(generateQuestion, 1000);
            }
        } else {
            if (!wrongGuesses.includes(selected)) {
                playLaserSound(false);
                setWrongGuesses(prev => [...prev, selected]);
                if (isAssignedQuiz) {
                    setIsAnswerLocked(true);
                    setTimeout(() => {
                        if (newAttempts >= MAX_SCORE) setIsCompleted(true);
                        else {
                            setCurrentQuestion(q => q + 1);
                            generateQuestion();
                        }
                    }, 1000);
                }
            }
        }
    };

    // Calculate rocket position based on score (0 to MAX_SCORE)
    const currentProgress = (score / MAX_SCORE) * 70;

    return (
        <div {...hint.containerProps} className="w-full max-w-lg mx-auto bg-gradient-to-b from-indigo-950 to-slate-900 p-4 md:p-8 rounded-[2rem] shadow-[0_0_20px_rgba(14,165,233,0.4)] flex flex-col items-center relative border-4 border-sky-500 min-h-[600px] overflow-hidden text-slate-100">

            {/* Header / HUD */}
            <div className="w-full flex justify-between items-center mb-4 bg-slate-900/80 p-3 rounded-2xl shadow-sm border border-slate-700 flex-wrap gap-4">
                <div className="text-sm md:text-base font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2">
                    <span className="text-2xl">⭐</span> Score: {score}
                </div>
                <div className="flex w-full flex-wrap justify-center gap-4 items-center md:w-auto md:justify-end">
                    <div className="text-sm md:text-base font-bold text-sky-400 uppercase tracking-widest flex items-center gap-1">
                        <span className="text-2xl">🎯</span> Target: {MAX_SCORE}
                    </div>
                    {onComplete && allowSkip !== false && (
                        <Button variant="outline" className="w-full max-w-sm md:w-auto border-2 border-slate-600 text-slate-300 font-bold hover:bg-slate-800 rounded-xl h-9 px-3 bg-transparent" onClick={() => onComplete?.()}>
                            Skip <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                    )}
                </div>
            </div>

            {!isCompleted ? (
                <div className="flex flex-col items-center w-full max-w-sm flex-1">

                    {/* Space Track */}
                    <div className="w-full h-20 bg-white/5 rounded-full my-4 relative flex items-center px-4 border border-sky-400/30 overflow-hidden">
                        <motion.div
                            className="text-4xl absolute z-10"
                            animate={{ left: `${5 + currentProgress}%` }}
                            transition={{ type: "spring", stiffness: 50 }}
                        >
                            🚀
                        </motion.div>
                        <div className="text-4xl absolute right-[5%]">
                            🪐
                        </div>
                    </div>

                    <p className="font-bold text-slate-400 mb-2 text-center">Blast the star with the right answer!</p>

                    {/* Math Box */}
                    <div className="text-5xl md:text-6xl font-black text-white mb-8 drop-shadow-[0_0_15px_rgba(244,63,94,0.8)] tracking-wider">
                        {num1} - {num2}
                    </div>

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

                    {/* Answers Grid */}
                    <div className="grid grid-cols-2 gap-4 w-full">
                        {options.map((opt, index) => {
                            const isWrong = wrongGuesses.includes(opt);
                            const isCorrect = selectedCorrectAnswer === opt;

                            return (
                                <Button
                                    key={`opt-${index}`}
                                    data-hint-highlighted={hintedAnswer === opt ? 'true' : undefined}
                                    className={`
                                        h-20 text-4xl font-bold rounded-[1.5rem] transition-all bg-white/10
                                        ${isWrong
                                            ? 'border-4 border-slate-600 text-slate-500 opacity-50 cursor-not-allowed transform scale-95'
                                            : isCorrect
                                                ? 'border-4 border-emerald-500 bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.8)]'
                                                : 'border-4 border-rose-500 text-white hover:bg-white/20 shadow-[0_0_10px_rgba(244,63,94,0.3)] active:scale-95'
                                        }
                                        ${hintedAnswer === opt ? 'ring-4 ring-amber-400 animate-pulse scale-105' : ''}
                                    `}
                                    onClick={() => !isWrong && checkAnswer(opt)}
                                    disabled={isAnswerLocked || isWrong || isCorrect}
                                >
                                    {opt}
                                </Button>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full flex-1 gap-6 text-center w-full bg-slate-900/95 p-8 rounded-[2rem] shadow-xl relative z-20 border-4 border-emerald-500"
                >
                    <h2 className="text-3xl md:text-4xl font-black text-amber-500 drop-shadow-sm uppercase">🚀 Rank Unlocked! 🚀</h2>
                    <p className="text-lg md:text-xl text-slate-300 font-bold mb-4">{RANKS[Math.floor(Math.random() * RANKS.length)].name}</p>

                    <motion.div
                        animate={{ y: [0, -15, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                        className="text-8xl md:text-9xl my-6 drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    >
                        {RANKS[Math.floor(Math.random() * RANKS.length)].icon}
                    </motion.div>

                    {allowSkip !== false && <Button
                        size="lg"
                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xl px-12 py-6 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.6)] active:translate-y-1 active:shadow-none transition-all w-full border-none"
                        onClick={() => {
                                setScore(0);
                                setAttempts(0);
                                setCurrentQuestion(1);
                            setIsCompleted(false);
                            generateQuestion();
                        }}
                    >
                        Repeat Game <Play className="ml-2 w-6 h-6 fill-current" />
                    </Button>}
                    {onComplete && allowSkip === false && (
                        <Button
                            size="lg"
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-black text-xl px-12 py-6 rounded-full uppercase"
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
