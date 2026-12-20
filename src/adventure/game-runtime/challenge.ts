// A conservative policy for recreational play. Never turns scores into evidence.
export type Tier = 'guided' | 'steady' | 'stretch'
export type Estimate = { n: number; mean: number; sd: number }
export const tuning = {
  guided: { seconds: 16, pace: 0.82, cost: 0.75, hearts: 2 },
  steady: { seconds: 10, pace: 1, cost: 1, hearts: 0 },
  stretch: { seconds: 7, pace: 1.12, cost: 1, hearts: -1 },
} as const
export function challenge({ n, mean, sd }: Estimate): Tier {
  if (n < 3 || sd > 0.88 || mean < -0.35) return 'guided'
  if (n >= 6 && mean - sd * 0.5 >= 0.55) return 'stretch'
  return 'steady'
}
export function validTier(value: unknown): value is Tier {
  return value === 'guided' || value === 'steady' || value === 'stretch'
}
export function settings(state: { tier?: Tier }) {
  return tuning[state.tier ?? 'steady']
}
