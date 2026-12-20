export const domains = [0, 1, 2, 3, 4, 5],
  levels = [0, 1, 2, 3, 4]
const grid = Array.from({ length: 81 }, (_, i) => (i - 40) / 10)
const sum = (a) => a.reduce((x, y) => x + y, 0)
const norm = (a) => {
  let s = sum(a)
  return a.map((x) => x / s)
}
const prior = norm(grid.map((x) => Math.exp((-x * x) / 2)))
export const sigmoid = (x) => 1 / (1 + Math.exp(-x))
export const difficulty = (l) => l - 2
const probs = levels.map((l) => grid.map((x) => sigmoid(x - difficulty(l))))
const H = (p) =>
  p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)
const ent = probs.map((a) => a.map(H))
const dot = (a, b) => sum(a.map((x, i) => x * b[i]))
export function update(p, r) {
  if (r.hints) return p
  return norm(p.map((x, i) => x * (r.ok ? probs[r.l][i] : 1 - probs[r.l][i])))
}
export function profile(history) {
  return domains.map((d) => {
    const rows = history.filter((r) => r.d === d),
      p = rows.reduce(update, prior)
    let mean = dot(p, grid),
      sd = Math.sqrt(
        dot(
          p,
          grid.map((x) => (x - mean) ** 2),
        ),
      )
    return {
      d,
      p,
      n: rows.filter((r) => !r.hints).length,
      mean,
      sd,
      score: Math.round(50 + mean * 12.5),
      spread: Math.round(sd * 12.5),
    }
  })
}
const weights = [
  [50, 20, 10, 5, 10, -5],
  [10, 35, 30, 10, 10, -5],
  [25, 25, 25, 10, 10, -5],
]
export function rank(
  twin,
  history,
  { mode = 2, fav = -1, target = 0.75 } = {},
) {
  return twin
    .flatMap(({ d, p, mean, n }) =>
      levels.map((l) => {
        const chance = dot(p, probs[l]),
          gain = Math.max(0, H(chance) - dot(p, ent[l]))
        const recent = history.slice(-5).filter((r) => r.d === d).length
        const factors = [
          Math.min(1, gain / 0.15),
          1 - Math.abs(chance - target),
          sigmoid(-mean),
          +(fav === d),
          1 - recent / 5,
          +(history.at(-1)?.d === d),
        ]
        return { d, l, n, chance, gain, utility: dot(weights[mode], factors) }
      }),
    )
    .sort((a, b) => b.utility - a.utility)
}
export function plan(history, settings, count) {
  const list = rank(profile(history), history, settings)
  return list
    .filter((a, i) => list.findIndex((b) => b.d === a.d) === i)
    .slice(0, count)
}
export const accuracy = (rows) =>
  rows.length
    ? Math.round((100 * rows.filter((r) => r.ok).length) / rows.length) + '%'
    : '—'
export function coachFacts(history, next) {
  const rows = history.filter((r) => r.d === next.d && !r.hints)
  return {
    domain: next.d,
    level: next.l + 1,
    expected: Math.round(next.chance * 100),
    count: rows.length,
    recent: accuracy(rows.slice(-5)),
    previous: accuracy(rows.slice(-10, -5)),
    reason: !rows.length ? 'new' : next.gain > 0.09 ? 'uncertain' : 'challenge',
  }
}
