export const calendarKey = (time) => new Date(time).toDateString()
export function activity(history, now = new Date()) {
  const byDay = new Map()
  for (const r of history) {
    const key = calendarKey(r.time)
    if (!byDay.has(key)) byDay.set(key, [])
    byDay.get(key).push(r)
  }
  function at(offset) {
    const date = new Date(now)
    date.setDate(date.getDate() + offset)
    return { date, rows: byDay.get(calendarKey(date)) || [] }
  }
  let streak = 0
  const skip = at(0).rows.length ? 0 : 1
  while (at(-skip - streak).rows.length) streak++
  let longest = 0
  for (const key of byDay.keys()) {
    const date = new Date(key)
    date.setDate(date.getDate() - 1)
    if (byDay.has(calendarKey(date))) continue
    let n = 0
    do {
      date.setDate(date.getDate() + 1)
      n++
    } while (byDay.has(calendarKey(date)))
    longest = Math.max(longest, n - 1)
  }
  const xp = history.length * 10
  return {
    xp,
    level: 1 + Math.floor(xp / 100),
    streak,
    longest,
    days: byDay.size,
    calendar: Array.from({ length: 28 }, (_, i) => at(i - 27)),
    covered: new Set(history.map((r) => r.d)).size,
  }
}
