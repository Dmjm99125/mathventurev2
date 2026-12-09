export function getSkyExplorerHint(isLookingForDay: boolean, isLeftDay: boolean) {
  return {
    message: `Choose the picture that belongs to ${isLookingForDay ? 'daytime' : 'nighttime'}.`,
    targetSide: isLookingForDay === isLeftDay ? 'left' as const : 'right' as const,
  };
}
