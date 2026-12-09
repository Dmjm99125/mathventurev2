export function getTimeAdventureHint(targetHour: number) {
  const targetOption = `${targetHour}:00`;

  return {
    message: `Choose ${targetOption} from the answers.`,
    targetOption,
  };
}
