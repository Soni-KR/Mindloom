export const dateKey = (x) => {
  const d = new Date(x)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function ledger(history, checks, journal) {
  const days = new Map()
  function at(key) {
    if (!days.has(key)) days.set(key, { rows: [], checks: [], games: [] })
    return days.get(key)
  }
  for (const r of history) at(dateKey(r.time)).rows.push(r)
  for (const rows of checks)
    if (rows.length) at(dateKey(rows.at(-1).time)).checks.push(rows)
  for (const [slot, entry] of Object.entries(journal))
    for (const [key, seconds] of Object.entries(entry.daily || {}))
      if (seconds > 0) at(key).games.push({ slot, seconds })
  return days
}
export function season(days, year, now = new Date()) {
  const end = new Date(now)
  end.setHours(12, 0, 0, 0)
  const start = new Date(end)
  if (year) {
    start.setFullYear(year, 0, 1)
    end.setFullYear(year, 11, 31)
  } else start.setDate(start.getDate() - 364)
  const cells = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = dateKey(d),
      { rows = [], checks = [], games = [] } = days.get(key) || {}
    const count = rows.length + checks.length + games.length
    cells.push({
      date: new Date(d),
      key,
      rows,
      checks,
      games,
      count,
      tier: count >= 10 ? 4 : count >= 6 ? 3 : count >= 3 ? 2 : count ? 1 : 0,
    })
  }
  return cells
}
