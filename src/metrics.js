export function score(rows, key) {
  const bins = Array.from({ length: 10 }, () => ({ n: 0, p: 0, observed: 0 }))
  let loss = 0,
    brier = 0,
    accuracy = 0
  for (const row of rows) {
    const p = row[key],
      y = Number(row.ok)
    const b = bins[Math.min(9, Math.floor(10 * p))]
    b.n++
    b.p += p
    b.observed += y
    loss -= Math.log(Math.max(1e-12, y ? p : 1 - p))
    brier += (p - y) ** 2
    accuracy += Number(p >= 0.5 === row.ok)
  }
  const n = rows.length
  if (!n) return null
  const ece = bins.reduce((s, b) => s + Math.abs(b.p - b.observed), 0) / n
  return {
    n,
    brier: brier / n,
    logLoss: loss / n,
    accuracy: accuracy / n,
    ece,
    bins: bins
      .filter((b) => b.n)
      .map((b) => ({ n: b.n, p: b.p / b.n, observed: b.observed / b.n })),
  }
}
export function paired(people) {
  const rows = people.flat()
  if (!rows.length) return null
  const diffs = people
    .filter((x) => x.length)
    .map((x) => score(x, 'chance').brier - score(x, 'raw').brier)
  const delta = diffs.reduce((s, x) => s + x, 0) / diffs.length
  const radius =
    diffs.length < 2
      ? null
      : 1.96 *
        Math.sqrt(
          diffs.reduce((s, x) => s + (x - delta) ** 2, 0) /
            (diffs.length * (diffs.length - 1)),
        )
  return {
    learners: diffs.length,
    raw: score(rows, 'raw'),
    chance: score(rows, 'chance'),
    delta,
    interval: radius === null ? null : [delta - radius, delta + radius],
  }
}
