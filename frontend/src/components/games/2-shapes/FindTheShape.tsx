import { useState, useEffect } from 'react';
import { Button } from '@/components/ui';
import { Card } from '@/components/ui';
import confetti from 'canvas-confetti';
import { Play } from 'lucide-react';
import { FreePlayHint } from '@/components/games/shared/FreePlayHint';
import { useFreePlayHint } from '@/lib/games/useFreePlayHint';

const SHAPES = ["⬛", "⭕", "🔺", "⭐", "🟩", "🔶"];

const QUIZ_ROUNDS = 10;

export interface FindTheShapeHint {
    message: string;
    targetShape: string;
}

export function getFindTheShapeHint(targetShape: string): FindTheShapeHint {
    return {
        message: `Look for the glowing ${targetShape} shape below!`,
        targetShape,
    };
}

export function FindTheShape({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
    const [targetShape, setTargetShape] = useState('');
    const [choices, setChoices] = useState<string[]>([]);
    const [message, setMessage] = useState('Tap the correct shape!');
    const [gameState, setGameState] = useState<'playing' | 'feedback' | 'completed'>('playing');
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);
    const [completedItems, setCompletedItems] = useState(0);
    const hintEnabled = allowSkip !== false && gameState === 'playing' && Boolean(targetShape);
    const hintDetails = getFindTheShapeHint(targetShape);
    const hint = useFreePlayHint({
        autoReveal: true,
        enabled: hintEnabled,
        resetKey: `${targetShape}-${score}`,
    });

    const startRound = () => {
        const target = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        setTargetShape(target);
        setChoices([...SHAPES].sort(() => Math.random() - 0.5));
        setMessage('Tap the correct shape!');
        setGameState('playing');
    };
    //test
    useEffect(() => {
        startRound();
    }, []);

    const handleChoice = (shape: string) => {
        if (gameState !== 'playing') return;

        if (allowSkip === false) {
            const isCorrect = shape === targetShape;
            const newAttempts = attempts + 1;
            const newScore = score + (isCorrect ? 1 : 0);
            const newCompletedItems = completedItems + 1;

            setAttempts(newAttempts);
            setScore(newScore);
            setCompletedItems(newCompletedItems);
            setMessage(isCorrect ? '🎉 Correct!' : '❌ Wrong answer');
            setGameState(newCompletedItems >= QUIZ_ROUNDS ? 'completed' : 'feedback');

            if (isCorrect) {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            }

            if (newCompletedItems < QUIZ_ROUNDS) {
                setTimeout(startRound, 800);
            }
            return;
        }

        setAttempts((currentAttempts) => currentAttempts + 1);

        if (shape === targetShape) {
            setMessage('🎉 Correct!');
            const newScore = score + 1;
            setScore(newScore);
            setGameState('feedback');
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        } else {
            setMessage('❌ Try again!');
        }
    };

    return (
        <div {...hint.containerProps} className="w-full max-w-4xl mx-auto bg-[#fce2b4] p-6 md:p-12 rounded-3xl shadow-xl flex flex-col items-center relative border-4 border-orange-200 shrink-0 h-fit">

            {/* Header */}
            <div className="w-full flex justify-between items-center mb-8 bg-white p-4 rounded-2xl shadow-sm border border-orange-100 flex-wrap gap-4">
                <h2 className="text-2xl font-bold font-display text-orange-600 uppercase tracking-wide">Find the Shape</h2>
                <div className="flex w-full flex-col items-stretch gap-3 md:w-auto md:flex-row md:items-center">
                    <div className="text-xl font-bold text-gray-700">Score: <span className="text-orange-500">{score}</span></div>
                    {onComplete && allowSkip !== false && (
                        <Button variant="outline" className="border-2 border-orange-300 text-orange-600 font-bold hover:bg-orange-100 w-full justify-center md:w-auto" onClick={() => onComplete?.()}>
                            Next Game ➡️
                        </Button>
                    )}
                </div>
            </div>

            {/* Target Shape */}
            <Card className="w-48 h-48 md:w-64 md:h-64 flex items-center justify-center bg-white shadow-md border-4 border-white rounded-[3rem] mb-8 animate-in zoom-in duration-500">
                <span className="text-[100px] md:text-[140px] leading-none drop-shadow-md transition-transform hover:scale-110">{targetShape}</span>
            </Card>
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

            {/* Choices Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 w-full max-w-2xl mb-8">
                {choices.map((shape, idx) => {
                    const isWinner = gameState === 'feedback' && shape === targetShape;
                    const isHinted = hint.hintVisible && shape === hintDetails.targetShape;

                    return (
                        <button
                            key={idx}
                            data-hint-highlighted={isHinted ? 'true' : undefined}
                            className={`h-32 md:h-40 bg-[#ffe0a3] hover:bg-[#ffd17a] border-4 border-[#ffcd66] rounded-3xl flex items-center justify-center text-7xl md:text-8xl shadow-[0_6px_0_0_#e6aa32] transition-all active:translate-y-2 active:shadow-none ${gameState === 'feedback' && !isWinner ? 'opacity-50 grayscale' : ''} ${isWinner ? 'animate-bounce' : 'hover:-translate-y-2'} ${isHinted ? 'ring-4 ring-amber-500 animate-pulse scale-105' : ''}`}

                            onClick={() => handleChoice(shape)}
                            disabled={gameState !== 'playing'}
                        >
                            {shape}
                        </button>
                    );
                })}
            </div>

            {/* Message Area */}
            <div className="h-16 flex items-center justify-center mb-4">
                <p className={`text-3xl md:text-4xl font-bold transition-all duration-300 ${message.includes('❌') ? 'text-red-600' : gameState === 'feedback' ? 'text-green-600 scale-110 drop-shadow-sm' : 'text-orange-800'}`}>
                    {message}
                </p>
            </div>

            {/* Next Round Button */}
            {gameState === 'feedback' && allowSkip !== false && (
                <div className="mb-4 animate-in fade-in slide-in-from-bottom-8">
                    <Button
                        size="lg"
                        className="bg-[#86cb92] hover:bg-[#68a873] text-white font-bold text-2xl px-12 md:px-16 py-8 rounded-full shadow-[0_6px_0_0_#4e8257] active:translate-y-2 active:shadow-none transition-all hover:scale-105"
                        onClick={startRound}
                    >
                        Next Shape <Play className="ml-3 h-8 w-8 fill-current" />
                    </Button>
                </div>
            )}
            {gameState === 'completed' && onComplete && (
                <div className="mb-4 animate-in fade-in slide-in-from-bottom-8">
                    <Button
                        size="lg"
                        className="bg-green-500 hover:bg-green-600 text-white font-bold text-2xl px-12 md:px-16 py-8 rounded-full shadow-[0_6px_0_0_#2e7d32] active:translate-y-2 active:shadow-none transition-all hover:scale-105"
                        onClick={() => onComplete?.(score, allowSkip === false ? QUIZ_ROUNDS : attempts)}
                    >
                        Continue <Play className="ml-3 h-8 w-8 fill-current" />
                    </Button>
                </div>
            )}
        </div>
    );
}
