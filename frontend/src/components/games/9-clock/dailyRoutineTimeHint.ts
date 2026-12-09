export function getDailyRoutineTimeHint(clockHour: number, targetHour: number) {
  const targetControl = clockHour === targetHour ? 'set-alarm' : 'add-hour';

  return {
    message: targetControl === 'set-alarm'
      ? `The clock matches ${targetHour}:00. Set the alarm.`
      : `Tap +1 Hour until the clock shows ${targetHour}:00.`,
    targetControl,
  };
}
