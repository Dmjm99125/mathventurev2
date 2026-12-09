export function getDragMatchingClockHint(targetHour: number) {
  return {
    message: `Drag or tap the clock showing ${targetHour}:00.`,
    targetHour,
  };
}
