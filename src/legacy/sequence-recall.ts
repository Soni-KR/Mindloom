export const sequenceBank = [
  [0, 4, 2, 7, 3, 5],
  [6, 1, 4, 8, 2, 0],
  [3, 7, 0, 5, 1, 8],
]
export function evaluateSequence(input: number[], sequence: number[]) {
  return (
    input.length === sequence.length &&
    input.every((cell, index) => cell === sequence[index])
  )
}
export function nextSpan(
  span: number,
  success: boolean,
  hasIncreased: boolean,
) {
  return success && !hasIncreased ? span + 1 : span
}
