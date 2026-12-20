export const targetDurationMs = 24000
export const waveDurationMs = 2000
export function targetPositions(wave: number) {
  return [(wave * 5 + 1) % 9, (wave * 5 + 4) % 9, (wave * 5 + 7) % 9]
}
export function detectionScore(hits: number, falseClicks: number) {
  return Math.max(0, hits * 30 - falseClicks * 15)
}
