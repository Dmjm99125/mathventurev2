import { AdditionReplacementGame } from './AdditionReplacementGame';

export function getAdditionReplacementTwoHint(operands: [number, number]): string {
  return `Count ${operands[0]} dice dots plus ${operands[1]} more dots: ${operands[0]} + ${operands[1]} = ${operands[0] + operands[1]}!`;
}

export function AdditionReplacementTwo({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  return <AdditionReplacementGame onComplete={onComplete} allowSkip={allowSkip} theme={{ title: 'Dice Addition Adventure', subtitle: 'Roll, count, and add!', icon: '🎲', promptIcon: '🎲 ➕ 🎲', optionIcons: ['🎲', '🎯', '🎲'], colors: { panel: 'bg-sky-50', border: 'border-sky-300', accent: 'text-sky-600', button: 'bg-sky-500 hover:bg-sky-600' }, hintFormatter: (operands) => getAdditionReplacementTwoHint(operands) }} />;
}
