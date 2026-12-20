export const cards = [
  { color: 'mint', shape: 'circle' },
  { color: 'coral', shape: 'square' },
  { color: 'mint', shape: 'square' },
  { color: 'coral', shape: 'circle' },
  { color: 'mint', shape: 'circle' },
  { color: 'coral', shape: 'square' },
  { color: 'mint', shape: 'square' },
  { color: 'coral', shape: 'circle' },
  { color: 'mint', shape: 'circle' },
  { color: 'coral', shape: 'square' },
  { color: 'mint', shape: 'square' },
  { color: 'coral', shape: 'circle' },
] as const
export function ruleForTrial(trial: number): 'color' | 'shape' {
  return Math.floor(trial / 4) % 2 === 0 ? 'color' : 'shape'
}
export function evaluateRule(trial: number, answer: string) {
  return cards[trial][ruleForTrial(trial)] === answer
}
