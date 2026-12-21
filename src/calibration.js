// The calibrator only reads evidence available before this answer.
export const version = '2.1'
export function features(raw, l, n, context) {
  const logit = Math.log(raw / (1 - raw))
  const cold = 1 / (1 + n / 4)
  return [1, logit, l - 2, cold, logit * cold, context]
}
export function adjust(raw, l, n, context, weights) {
  const x = features(raw, l, n, context)
  return 1 / (1 + Math.exp(-x.reduce((v, a, i) => v + a * weights[i], 0)))
}
export function contextFor(history, d) {
  const recent = history.filter((r) => !r.hints && r.d !== d).slice(-24)
  // Approximate performance relative to the difficulty of recent other tasks.
  return (
    recent.reduce(
      (sum, r) => sum + Number(r.ok) - 1 / (1 + Math.exp(r.l - 2)),
      0,
    ) /
    (6 + recent.length)
  )
}
