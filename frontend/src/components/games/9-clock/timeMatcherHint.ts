export function getTimeMatcherHint(targetHour: number) {
  return {
    message: `Choose ${targetHour}:00.`,
    targetHour,
  };
}
