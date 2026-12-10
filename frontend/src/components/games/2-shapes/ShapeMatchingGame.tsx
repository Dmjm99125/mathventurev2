import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import { Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const SHAPES = [
    { name: 'CIRCLE/BILOG', color: '#f94144', symbol: '●' },
    { name: 'SQUARE/PARISUKAT', color: '#228B22', symbol: '■' },
    { name: 'TRIANGLE/TATSULOK', color: '#2196F3', symbol: '▲' },
];

const ICONS = ['☀️', '🎈', '🐱', '⭐', '🌈', '🍦', '🐶', '🐝'];

const QUIZ_ROUNDS = 10;

interface Character {
    id: number;
    icon: string;
    x: number;
    y: number;
    dx: number;
    dy: number;
}

export interface ShapeMatchingHint {
    message: string;
    targetShapeName: string;
}

export function getShapeMatchingHint(targetShape: { name: string; symbol: string }): ShapeMatchingHint {
    return {
        message: `Tap the glowing ${targetShape.name} (${targetShape.symbol}) button!`,
        targetShapeName: targetShape.name,
    };
}

export function ShapeMatchingGame({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [completedItems, setCompletedItems] = useState(0);
    const [isRoundLocked, setIsRoundLocked] = useState(false);
    const [quizFeedback, setQuizFeedback] = useState('');
    const [targetShape, setTargetShape] = useState(SHAPES[0]);
    const [options, setOptions] = useState<typeof SHAPES>([]);
    const [characters, setCharacters] = useState<Character[]>([]);

    const containerRef = useRef<HTMLDivElement>(null);
    const charRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
    const physicsChars = useRef<Character[]>([]);
    const requestRef = useRef<number | undefined>(undefined);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const roundLockedRef = useRef(false);

    const playBeep = (isCorrect: boolean) => {
        try {
            if (!audioCtxRef.current) {
                audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }
            const ctx = audioCtxRef.current;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isCorrect ? 800 : 200, ctx.currentTime);
            osc.connect(gain);
            gain.connect(ctx.destination);
            gain.gain.setValueAtTime(0.1, ctx.currentTime);
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
            osc.stop(ctx.currentTime + 0.1);
        } catch (e) {
            console.log('Audio disabled');
        }
    };

    const generateRound = () => {
        const target = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        setTargetShape(target);

        const others = SHAPES.filter(s => s.name !== target.name).sort(() => 0.5 - Math.random());
        const newOptions = [target, ...others].sort(() => 0.5 - Math.random());
        setOptions(newOptions);
        setQuizFeedback('');
        roundLockedRef.current = false;
        setIsRoundLocked(false);
    };

    useEffect(() => {
        generateRound();
    }, []);

    useEffect(() => {
        const updatePhysics = () => {
            if (!containerRef.current) {
                requestRef.current = requestAnimationFrame(updatePhysics);
                return;
            }
            const w = containerRef.current.clientWidth;
            const h = containerRef.current.clientHeight;

            physicsChars.current.forEach(c => {
                c.x += c.dx;
                c.y += c.dy;
                if (c.x < 0 || c.x > w - 60) { c.dx *= -1; c.x = c.x < 0 ? 0 : w - 60; }
                if (c.y < 0 || c.y > h - 60) { c.dy *= -1; c.y = c.y < 0 ? 0 : h - 60; }

                const node = charRefs.current[c.id];
                if (node) {
                    node.style.transform = `translate(${c.x}px, ${c.y}px)`;
                }
            });
            requestRef.current = requestAnimationFrame(updatePhysics);
        };
        requestRef.current = requestAnimationFrame(updatePhysics);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, []);

    const addCharacter = () => {
        if (!containerRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;

        // Start somewhere random, but not on the edges
        const newChar: Character = {
            id: Date.now() + Math.random(),
            icon: ICONS[Math.floor(Math.random() * ICONS.length)],
            x: Math.random() * (w - 100) + 20,
            y: Math.random() * (h - 200) + 100, // keep away from top header initially
            dx: (Math.random() - 0.5) * 6,
            dy: (Math.random() - 0.5) * 6
        };
        physicsChars.current.push(newChar);
        setCharacters([...physicsChars.current]);
    };

    const handleChoice = (shape: typeof SHAPES[0], e: React.MouseEvent<HTMLButtonElement>) => {
        if (score >= QUIZ_ROUNDS) return;

        if (allowSkip === false) {
            if (roundLockedRef.current || completedItems >= QUIZ_ROUNDS) return;

            const isCorrect = shape.name === targetShape.name;
            const newAttempts = attempts + 1;
            const newScore = score + (isCorrect ? 1 : 0);
            const newCompletedItems = completedItems + 1;

            roundLockedRef.current = true;
            setIsRoundLocked(true);
            setAttempts(newAttempts);
            setCompletedItems(newCompletedItems);
            setScore(newScore);
            setQuizFeedback(isCorrect ? 'Correct!' : 'Wrong answer');
            playBeep(isCorrect);

            if (isCorrect) {
                addCharacter();
            }

            if (newCompletedItems < QUIZ_ROUNDS) {
                // Keep the answered item locked through the current render, then
                // advance to the next item without allowing a retry on this one.
                setTimeout(generateRound, 700);
            } else {
                confetti({ particleCount: 150, spread: 80, zIndex: 9999 });
            }
            return;
        }

        setAttempts((currentAttempts) => currentAttempts + 1);

        if (shape.name === targetShape.name) {
            playBeep(true);
            setScore(s => s + 1);
            addCharacter();

            if (score + 1 >= QUIZ_ROUNDS) {
                confetti({ particleCount: 150, spread: 80, zIndex: 9999 });
            } else {
                generateRound();
            }
        } else {
            playBeep(false);
            const target = e.currentTarget;
            target.style.opacity = '0.3';
            setTimeout(() => { target.style.opacity = '1'; }, 500);
        }
    };

    const isQuizComplete = allowSkip === false
        ? completedItems >= QUIZ_ROUNDS
        : score >= QUIZ_ROUNDS;
    const hintEnabled = allowSkip !== false && !isQuizComplete;
    const hintDetails = getShapeMatchingHint(targetShape);
    const hint = useFreePlayHint({
        autoReveal: true,
        enabled: hintEnabled,
        resetKey: `${targetShape.name}-${score}`,
    });

    return (
        <div ref={containerRef} {...hint.containerProps} className="w-full max-w-4xl mx-auto bg-[#fffae3] rounded-3xl shadow-xl overflow-hidden min-h-[600px] flex flex-col relative border-4 border-yellow-200 shrink-0">

            {/* HUD & Header */}
            <div className="bg-white px-4 py-4 sm:px-6 md:p-6 shadow-sm flex flex-col items-center z-20 relative w-full border-b-2 border-gray-100">
                {onComplete && allowSkip !== false && score < QUIZ_ROUNDS && (
                    <Button
                        variant="outline"
                        className="absolute right-4 top-4 md:right-6 md:top-6 border-2 border-orange-200 text-orange-600 font-bold hover:bg-orange-50 hidden md:flex"
                        onClick={() => onComplete?.()}
                    >
                        Next Game ➡️
                    </Button>
                )}
                <h1 className="text-xl md:text-3xl font-bold text-gray-800 mb-2 font-display uppercase tracking-[0.2em] text-center leading-tight">Shape Matching</h1>

                <div
                    className="my-2 max-w-full px-4 text-center text-3xl font-extrabold leading-tight break-words drop-shadow-sm transition-colors duration-300 sm:px-6 sm:text-4xl md:text-6xl"
                    style={{ color: targetShape?.color, textShadow: '2px 2px #ddd' }}
                >
                    {targetShape?.name}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-2xl font-bold text-orange-500 md:text-3xl">
                    Stars: {score} / 10 <Star className="fill-orange-500 text-orange-500 h-8 w-8" />
                </div>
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

                {allowSkip === false && (
                    <div className={`mt-2 min-h-8 text-xl font-bold ${quizFeedback === 'Correct!' ? 'text-green-600' : quizFeedback === 'Wrong answer' ? 'text-red-600' : 'text-gray-500'}`}>
                        {quizFeedback || `Question ${Math.min(completedItems + 1, QUIZ_ROUNDS)} of ${QUIZ_ROUNDS}`}
                    </div>
                )}

                {/* Mobile Next Game */}
                {onComplete && allowSkip !== false && score < QUIZ_ROUNDS && (
                    <Button
                        variant="outline"
                        className="mt-4 w-full justify-center border-2 border-orange-200 text-orange-600 font-bold hover:bg-orange-50 flex md:hidden"
                        onClick={() => onComplete?.()}
                    >
                        Next Game ➡️
                    </Button>
                )}
            </div>

            {/* Play Area */}
            <div className="relative z-20 flex flex-1 items-center justify-center p-5 sm:p-6 md:p-12">
                <div className="flex w-full max-w-2xl flex-wrap justify-center gap-4 sm:gap-6 md:gap-10">
                    {options.map((opt, i) => {
                        const isHinted = hint.hintVisible && opt.name === hintDetails.targetShapeName;
                        return (
                        <button
                            key={i}
                            data-hint-highlighted={isHinted ? 'true' : undefined}
                            disabled={allowSkip === false && (isRoundLocked || isQuizComplete)}
                            className={`flex h-28 w-28 items-center justify-center rounded-[2rem] text-6xl text-white shadow-[0_8px_0_0_rgba(0,0,0,0.2)] transition-all hover:-translate-y-2 hover:shadow-[0_12px_0_0_rgba(0,0,0,0.2)] active:translate-y-2 active:shadow-[0_2px_0_0_rgba(0,0,0,0.2)] sm:h-32 sm:w-32 sm:text-7xl md:h-44 md:w-44 md:text-[7rem] ${isHinted ? 'ring-4 ring-amber-400 animate-pulse scale-105' : ''}`}
                            style={{ backgroundColor: opt.color }}
                            onClick={(e) => handleChoice(opt, e)}
                        >
                            {opt.symbol}
                        </button>
                        );
                    })}
                </div>
            </div>

            {/* Floating Characters */}
            <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                {characters.map(c => (
                    <div
                        key={c.id}
                        ref={el => { charRefs.current[c.id] = el; }}
                        className="absolute text-5xl md:text-6xl will-change-transform"
                        style={{ left: 0, top: 0, transform: `translate(${c.x}px, ${c.y}px)` }}
                    >
                        {c.icon}
                    </div>
                ))}
            </div>

            {/* Congratulations Overlay */}
            {isQuizComplete && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-500">
                    <div className="text-9xl mb-6 animate-[bounce_1s_ease-in-out_infinite_alternate]">⭐</div>
                    <h1 className="text-5xl md:text-7xl font-display font-extrabold text-[#ff4500] mb-4 drop-shadow-sm">
                        GREAT JOB!
                    </h1>
                    <p className="text-3xl font-bold text-gray-700 mb-12">You know your shapes!</p>

                    <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                        {allowSkip !== false && (
                            <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white font-bold text-xl md:text-2xl rounded-full px-12 py-8 shadow-[0_6px_0_0_#2e7d32]" onClick={() => {
                            setScore(0);
                            setAttempts(0);
                            setCompletedItems(0);
                            setIsRoundLocked(false);
                            roundLockedRef.current = false;
                            physicsChars.current = [];
                            setCharacters([]);
                            generateRound();
                            }}>
                                Play Again
                            </Button>
                        )}
                        {onComplete && (
                            <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xl md:text-2xl rounded-full px-12 py-8 shadow-[0_6px_0_0_#e68a00] animate-[pulse_2s_ease-in-out_infinite]" onClick={() => onComplete?.(score, allowSkip === false ? QUIZ_ROUNDS : attempts)}>
                                Next Game ➡️
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
