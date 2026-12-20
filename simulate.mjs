import { profile, rank, sigmoid, domains } from './src/model.js'
let seed = 42
const rng = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
const users = Array.from({ length: 100 }, () => ({
  truth: domains.map(() => rng() * 4 - 2),
  noise: Array.from({ length: 60 }, rng),
}))
const results = []
for (const strategy of ['Random', 'Fixed', 'Heuristic', 'Adaptive']) {
  const errors = [],
    baseline = [],
    coverage = [],
    gain = [],
    challenge = [],
    diversity = [],
    early = [],
    seen = []
  for (const { truth, noise } of users) {
    const history = []
    for (let i = 0; i < 60; i += 3) {
      const pool = rank(profile(history), history, { mode: 2 })
      let d = (i / 3) % 6,
        l = 2
      if (strategy === 'Random') {
        d = Math.floor(rng() * 6)
        l = Math.floor(rng() * 5)
      }
      if (strategy === 'Heuristic') {
        const last = history.filter((a) => a.d === d).slice(-3)
        if (last.length)
          l = Math.max(
            0,
            Math.min(
              4,
              last[0].l + (last.filter((r) => r.ok).length >= 2 ? 1 : -1),
            ),
          )
      }
      const a =
        strategy === 'Adaptive'
          ? pool[0]
          : pool.find((x) => x.d === d && x.l === l)
      const chance =
        0.08 + 0.86 * sigmoid((truth[a.d] - a.l + 2) * (a.d % 2 ? 0.85 : 1.2))
      challenge.push(+(chance >= 0.6 && chance <= 0.85))
      gain.push(a.gain)
      diversity.push(+(a.d !== history.at(-1)?.d))
      for (let j = 0; j < 3; j++)
        history.push({ ...a, ok: noise[i + j] < chance })
      if (i === 15)
        for (const x of profile(history))
          early.push(Math.abs(x.mean - truth[x.d]))
    }
    seen.push(new Set(history.map((a) => a.d)).size)
    for (const { d, mean: m, sd } of profile(history)) {
      errors.push(m - truth[d])
      coverage.push(+(Math.abs(m - truth[d]) <= sd))
      const rows = history.filter((a) => a.d === d),
        wins = rows.filter((a) => a.ok).length
      baseline.push(
        Math.abs(Math.log((wins + 1) / (rows.length - wins + 1)) - truth[d]),
      )
    }
  }
  results.push({
    strategy,
    rawMAE: mean(baseline),
    MAE18: mean(early),
    MAE60: mean(errors.map(Math.abs)),
    RMSE: Math.sqrt(mean(errors.map((x) => x * x))),
    coverage: mean(coverage),
    bits: mean(gain),
    challenge: mean(challenge),
    domains: mean(seen),
    switch: mean(diversity),
  })
}
console.log(
  JSON.stringify(
    results,
    (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v),
    2,
  ),
)
