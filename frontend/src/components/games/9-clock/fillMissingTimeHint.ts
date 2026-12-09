export function getFillMissingTimeHint(targetHour: number) {
  return {
    message: `Place ${targetHour} in the missing time.`,
    targetHour,
  };
}
