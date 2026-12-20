/** 3x3 atlas order from the page-mascot MIT-licensed renderer. */
export const foxDirections = [
  'up-left', 'up', 'up-right', 'left', 'center', 'right', 'down-left', 'down', 'down-right',
] as const
export const foxReactions = [
  'blink', 'heart', 'sparkle', 'surprised', 'wink', 'bashful', 'sleepy', 'dizzy', 'delighted',
] as const
export type FoxDirection = (typeof foxDirections)[number]
export type FoxReaction = (typeof foxReactions)[number]

export function atlasCell(index: number) {
  return {
    backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`,
    backgroundSize: '300% 300%',
    backgroundRepeat: 'no-repeat',
  }
}
