import { NumberReplacementGame } from './NumberReplacementGame';

interface NumberReplacementHungryMonsterProps {
  onComplete?: (score?: number, maxScore?: number) => void;
  allowSkip?: boolean;
}

export function getNumberReplacementHungryMonsterHint(target: number): string {
  return `Give the monster ${target} snacks!`;
}

export function NumberReplacementHungryMonster({ onComplete, allowSkip = true }: NumberReplacementHungryMonsterProps) {
  return (
    <NumberReplacementGame
      onComplete={onComplete}
      allowSkip={allowSkip}
      theme={{
        title: 'Feed the Hungry Monster',
        subtitle: 'Give the monster the right number of snacks!',
        icon: '👾',
        item: '🍪',
        answerLabel: 'How many snacks does the monster need?',
        hintFormatter: getNumberReplacementHungryMonsterHint,
        colors: { panel: 'bg-purple-50', border: 'border-purple-300', button: 'bg-purple-500 hover:bg-purple-600' },
      }}
    />
  );
}
