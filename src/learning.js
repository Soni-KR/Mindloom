import { plan, rank, profile } from './model.js'
import { dateKey } from './season.js'
export function curriculum(history, settings, today = new Date()) {
  const anchor = new Date(today)
  anchor.setHours(0, 0, 0, 0)
  anchor.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7))
  const previous = history.filter((x) => x.time < +anchor)
  const order = plan(previous, settings, 6, +anchor)
  const recommendations = rank(profile(history), history, settings)
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(anchor)
    date.setDate(anchor.getDate() + i)
    const d = order[i % 6].d
    const count = history.filter(
      (x) => dateKey(x.time) === dateKey(date) && x.d === d,
    ).length
    return {
      date,
      count,
      today: dateKey(date) === dateKey(today),
      a: recommendations.find((x) => x.d === d),
    }
  })
}
export function slowdown(history) {
  const last = history.at(-1)
  if (!last?.id) return false
  const block = history
    .filter((x) => x.id === last.id && !x.hints && x.ms > 0)
    .slice(-3)
  if (block.length < 3 || block.some((x) => x.d !== last.d || x.l !== last.l))
    return false
  const baseline = history
    .filter(
      (x) =>
        x.id !== last.id &&
        !x.hints &&
        x.d === last.d &&
        x.l === last.l &&
        x.ms > 0,
    )
    .slice(-12)
    .sort((a, b) => a.ms - b.ms)
  return (
    baseline.length >= 6 &&
    block.filter(
      (x) => x.ms > 1.5 * baseline[Math.floor(baseline.length / 2)].ms,
    ).length >= 2
  )
}
export function download(data, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  a.download = 'mindloom-' + name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
