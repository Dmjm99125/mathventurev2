import { AdditionReplacementGame } from './AdditionReplacementGame';

export function getAdditionReplacementOneHint(operands: [number, number]): string {
  return `Count ${operands[0]} apples and ${operands[1]} more apples: ${operands[0]} + ${operands[1]} = ${operands[0] + operands[1]}!`;
}

export function AdditionReplacementOne({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  return <AdditionReplacementGame onComplete={onComplete} allowSkip={allowSkip} theme={{ title: 'Addition Adventure', subtitle: 'Count the apples and add!', icon: '🍎', promptIcon: '🍎🍎', optionIcons: ['🍎', '🍏', '🍎'], colors: { panel: 'bg-rose-50', border: 'border-rose-300', accent: 'text-rose-600', button: 'bg-rose-500 hover:bg-rose-600' }, hintFormatter: (operands) => getAdditionReplacementOneHint(operands) }} />;
}
