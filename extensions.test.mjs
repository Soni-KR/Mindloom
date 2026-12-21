import test from 'node:test'
import assert from 'node:assert/strict'
import { profile, forecast } from './src/model.js'
import { curriculum, slowdown } from './src/learning.js'
import { boardFor, play, adjacent, cells, games } from './src/boards.js'
import { questProgress, needsSupport } from './src/journey.js'
import report from './results.json' with { type: 'json' }
const now = Date.now(),
  day = 86400000
const rows = Array.from({ length: 12 }, (_, i) => ({
  d: 0,
  l: 2,
  ok: true,
  id: i,
  time: now,
  ms: 1000,
}))
test('A break discounts older evidence without adding trials', () => {
  const fresh = profile(rows, now)[0],
    later = profile(rows, now + 45 * day)[0]
  assert.equal(fresh.n, later.n)
  assert.ok(Math.abs(later.mean - fresh.mean / 2) < 1e-9)
  assert.equal(forecast(fresh, 2, 45).chance, forecast(later, 2).chance)
  assert.ok(later.sd > fresh.sd)
  assert.deepEqual(
    profile(
      [...rows, { ...rows[0], time: now + 40 * day, hints: 1 }],
      now + 45 * day,
    )[0],
    later,
  )
  assert.ok(fresh.change > 0)
})
test('Schedule covers the six skills and repeats the first on Sunday', () => {
  const w = curriculum([], {}, new Date())
  assert.equal(new Set(w.map((x) => x.a.d)).size, 6)
  assert.equal(w.at(-1).a.d, w[0].a.d)
  const today = w.find((x) => x.today)
  const after = curriculum(
    rows.slice(0, 3).map((x) => ({ ...x, d: today.a.d })),
    {},
  )
  assert.equal(after.find((x) => x.today).count, 3)
  assert.deepEqual(
    after.map((x) => x.a.d),
    w.map((x) => x.a.d),
  )
})
test('Pace compares matched unassisted trials', () => {
  const slow = rows.slice(-3).map((x) => ({ ...x, id: 44, ms: 2100 }))
  assert.ok(slowdown([...rows, ...slow]))
  assert.equal(slowdown([...rows, ...slow.map((x) => ({ ...x, l: 3 }))]), false)
})
test('Telemetry deduplicates saves and activates support after two failures', () => {
  const save = (elapsed, phase = 'paused') => ({
    data: {
      phase,
      elapsed,
      level: 0,
      score: 0,
      health: 3,
      maxHealth: 5,
      energy: 20,
      data: { delivered: 1, missed: 2 },
      metrics: { distance: 120, actions: 3, errors: 0, rotations: 0 },
    },
  })
  let e
  for (const x of [
    save(1),
    save(2, 'failed'),
    save(2, 'failed'),
    save(0),
    save(1),
    save(2, 'failed'),
  ])
    e = questProgress(e, x, 'junior', now)
  assert.equal(e.attempts.length, 2)
  assert.equal(e.attempts[1].missed, 2)
  assert.ok(needsSupport(e))
  for (let i = 0; i < 70; i++) {
    e = questProgress(e, save(0), 'junior', now)
    e = questProgress(e, save(2, 'won'), 'junior', now)
  }
  assert.equal(e.attempts.length, 60)
  assert.equal(needsSupport(e), false)
})
test('Cohort sizes and calibration bins cover each simulated response exactly once', () => {
  for (const [name, c] of Object.entries(report.cohorts)) {
    assert.equal(c.rows.length, 7)
    for (const r of c.rows) {
      assert.equal(r.n, name === 'All' ? 1000 : 200)
      assert.equal(
        r.bins.reduce((a, b) => a + b.n, 0),
        r.n * 60,
      )
      assert.ok(r.mae[0] >= r.mae[1] && r.mae[0] <= r.mae[2])
    }
  }
})
function solve(s, seen = new Set()) {
  if (s.phase === 'won') return true
  if (s.phase === 'lost') return false
  const key = [s.position, s.collected, s.turn].join('-')
  if (seen.has(key)) return false
  seen.add(key)
  return cells.some(
    (i) =>
      adjacent(i, s.position) &&
      !s.blocked.includes(i) &&
      solve(play(s, i), seen),
  )
}
games.forEach((name, d) =>
  test(name + ' can be won at every tier', () => {
    for (let i = 0; i < 60; i++) {
      let s = boardFor(d, i % 3)
      if (d === 5) {
        assert.ok(solve(s))
        continue
      }
      if (d === 0) s.phase = 'play'
      if (d === 4) assert.ok(s.board.some(Boolean))
      for (let j = 0; j < 12 && s.phase === 'play'; j++) {
        const answer =
          d === 4 || d === 0
            ? s.sequence[j]
            : d === 2
              ? (s.arrow + (s.reverse ? 2 : 0)) % 4
              : s.target
        s = play(s, answer)
      }
      assert.equal(s.phase, 'won')
    }
  }),
)
