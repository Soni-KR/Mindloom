import { profile, rank, sigmoid, domains } from './src/model.js'
import { challenge, tuning } from './src/adventure/game-runtime/challenge.ts'
import { writeFileSync } from 'node:fs'
const seeds = [42, 107, 251, 503, 991]
const groups = ['Stable', 'Learning', 'Returning', 'Slowing', 'Variable']
const policies = [
  'Fixed',
  'Random',
  'Heuristic',
  'Static',
  'No gain',
  'No target',
  'Adaptive',
]
const size = 40
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
function interval(a) {
  const m = mean(a)
  const radius =
    1.96 * Math.sqrt(mean(a.map((x) => (x - m) ** 2)) / (a.length - 1))
  return [m, m - radius, m + radius]
}
function run(policy, user) {
  const { truth, noise, random, group, variation } = user
  let history = [],
    errors = [],
    hits = 0,
    band = 0,
    loss = 0,
    correct = 0
  const bins = Array.from({ length: 10 }, () => [0, 0, 0])
  for (let i = 0; i < 20; i++) {
    const time =
      86400000 * (1 + Math.floor(i / 2) + (group === 2 && i >= 10 ? 28 : 0))
    const twin = profile(history, time, policy !== 'Static')
    let d = i % 6,
      l = 2
    if (policy === 'Random') {
      d = Math.floor(random[i * 2] * 6)
      l = Math.floor(random[i * 2 + 1] * 5)
    }
    if (policy === 'Heuristic') {
      const last = history.filter((r) => r.d === d).slice(-3)
      if (last.length)
        l = Math.min(
          4,
          Math.max(
            0,
            last[0].l + (last.filter((r) => r.ok).length >= 2 ? 1 : -1),
          ),
        )
    }
    const pool = rank(twin, history, {
      legacy: true,
      omit: policy === 'No gain' ? 0 : policy === 'No target' ? 1 : -1,
    })
    const a =
      policies.indexOf(policy) < 3
        ? pool.find((x) => x.d === d && x.l === l)
        : pool[0]
    const shift = [0, i * 0.055, i >= 10 ? -0.65 : 0, -0.05 * i, variation[i]][
      group
    ]
    const latent = truth.map((x) => x + shift)
    const prob =
      0.08 + 0.86 * sigmoid((latent[a.d] - a.l + 2) * (a.d % 2 ? 0.85 : 1.2))
    if (prob >= 0.6 && prob <= 0.85) band++
    const bin = bins[Math.min(9, Math.floor(a.chance * 10))]
    for (let j = 0; j < 3; j++) {
      const ok = noise[3 * i + j] < prob
      history.push({ d: a.d, l: a.l, ok, time })
      bin[0]++
      bin[1] += a.chance
      bin[2] += +ok
      loss += (a.chance - Number(ok)) ** 2
      correct += +(a.chance >= 0.5 === ok)
    }
    if (i === 19) {
      const final = profile(history, time, policy !== 'Static')
      for (const x of final) {
        const error = Math.abs(x.mean - latent[x.d])
        errors.push(error)
        hits += +(error <= x.sd)
      }
      // Synthetic chart task. Required seconds are generated independently of the chosen tier.
      const seconds = 11 - 3 * latent[0] + variation[0] * 3
      const tier = challenge(final[0])
      return {
        group,
        band: band / 20,
        mae: mean(errors),
        brier: loss / 60,
        accuracy: correct / 60,
        coverage: hits / 6,
        bins,
        chart: +(seconds <= tuning[tier].seconds),
        fixedChart: +(seconds <= tuning.steady.seconds),
        seconds: tuning[tier].seconds,
      }
    }
  }
}
const data = Object.fromEntries(policies.map((k) => [k, []]))
for (const seed of seeds) {
  let state = seed
  const rng = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 2 ** 32
  for (let group = 0; group < groups.length; group++)
    for (let n = 0; n < size; n++) {
      const user = {
        group,
        truth: domains.map(() => 4 * rng() - 2),
        noise: Array.from({ length: 60 }, rng),
        variation: Array.from({ length: 20 }, () => rng() * 2 - 1),
        random: Array.from({ length: 40 }, rng),
      }
      for (const policy of policies) data[policy].push(run(policy, user))
    }
}
const metrics = [
  'band',
  'mae',
  'brier',
  'accuracy',
  'coverage',
  'chart',
  'fixedChart',
  'seconds',
]
const report = { seeds, policies, trials: 60, cohorts: {} }
for (const [g, name] of ['All', ...groups].entries()) {
  const rows = policies.map((policy) => {
    const sample = data[policy].filter((u) => !g || u.group === g - 1)
    const bins = sample[0].bins.map((_, i) => {
      const [n, p, ok] = [0, 1, 2].map((j) =>
        sample.reduce((s, u) => s + u.bins[i][j], 0),
      )
      return { n, p: n ? p / n : null, observed: n ? ok / n : null }
    })
    const ece =
      bins.reduce((s, b) => s + b.n * Math.abs(b.observed - b.p), 0) /
      (60 * sample.length)
    const values = Object.fromEntries(
      metrics.map((m) => [m, interval(sample.map((x) => x[m]))]),
    )
    return {
      policy,
      n: sample.length,
      ...values,
      bins,
      ece,
      chartDelta: interval(sample.map((u) => u.chart - u.fixedChart)),
    }
  })
  const pairs = data.Adaptive.map((u, i) => ({
    u,
    h: data.Heuristic[i],
  })).filter(({ u }) => !g || u.group === g - 1)
  report.cohorts[name] = {
    rows,
    pairedBand: interval(pairs.map(({ u, h }) => u.band - h.band)),
  }
}
const json = JSON.stringify(
  report,
  (_, v) => (typeof v === 'number' ? +v.toFixed(6) : v),
  2,
)
writeFileSync('results.json', json + '\n')
console.table(
  report.cohorts.All.rows.map(
    ({ policy, band, mae, brier, ece, chart, fixedChart, seconds }) => ({
      policy,
      band: band[0],
      mae: mae[0],
      brier: brier[0],
      ece,
      chart: chart[0],
      fixed: fixedChart[0],
      seconds: seconds[0],
    }),
  ),
)
