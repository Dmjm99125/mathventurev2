import { AdditionReplacementGame } from './AdditionReplacementGame';

export function getAdditionReplacementThreeHint(operands: [number, number]): string {
  return `Count ${operands[0]} bright stars and ${operands[1]} more stars: ${operands[0]} + ${operands[1]} = ${operands[0] + operands[1]}!`;
}

export function AdditionReplacementThree({ onComplete, allowSkip = true }: { onComplete?: (score?: number, maxScore?: number) => void; allowSkip?: boolean }) {
  return <AdditionReplacementGame onComplete={onComplete} allowSkip={allowSkip} theme={{ title: 'Star Math', subtitle: 'Count and add the stars!', icon: '⭐', promptIcon: '⭐ ⭐', optionIcons: ['⭐', '🌟', '✨'], colors: { panel: 'bg-amber-50', border: 'border-amber-300', accent: 'text-amber-600', button: 'bg-amber-500 hover:bg-amber-600' }, hintFormatter: (operands) => getAdditionReplacementThreeHint(operands) }} />;
}
