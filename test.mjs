import test from 'node:test'
import assert from 'node:assert/strict'
import { item, check } from './src/items.js'
import {
  profile,
  plan,
  rank,
  domains,
  levels,
  coachFacts,
} from './src/model.js'
import { validate } from './coach.mjs'
import { words } from './src/words.js'
test('Posterior shifts with difficulty and ignores hints', () => {
  const estimate = (l, ok = true, hints = 0) =>
    profile([{ d: 0, l, ok, hints }])[0]
  assert.ok(estimate(4).mean > estimate(1).mean)
  assert.ok(estimate(2, false).mean < 0)
  assert.ok(estimate(2).sd < profile([])[0].sd)
  assert.deepEqual(estimate(2, true, 1), profile([])[0])
})
test('All candidates and distinct plans', () => {
  for (let mode = 0; mode < 3; mode++) {
    const list = rank(profile([]), [], { mode })
    assert.equal(list.length, 30)
    assert.ok(list.every((x) => x.gain >= 0 && x.chance > 0 && x.chance < 1))
    assert.equal(new Set(plan([], { mode }, 6).map((a) => a.d)).size, 6)
    assert.equal(plan([], { mode, fav: 5 }, 1)[0].d, 5)
  }
})
test('All tasks have a reachable solution', () => {
  for (let d of domains)
    for (let l of levels)
      for (let i = 0; i < 30; i++) {
        const q = item({ d, l }, i)
        assert.ok(check(q, q.answer))
        assert.equal(new Set(q.options).size, q.options.length)
        assert.ok([q.answer].flat().every((v) => q.options.includes(v)))
      }
})
test('50 coach profiles preserve evidence and recommendation', () => {
  for (let n = 0; n < 50; n++) {
    const history = Array.from({ length: n }, (_, i) => ({
      d: i % 6,
      l: i % 5,
      ok: i % 3 !== 0,
      hints: i % 7 === 0,
    }))
    const a = plan(history, {}, 1)[0],
      f = coachFacts(history, a)
    assert.equal(f.domain, a.d)
    assert.equal(f.level, a.l + 1)
    assert.equal(f.expected, Math.round(a.chance * 100))
    assert.equal(f.count, history.filter((r) => r.d === a.d && !r.hints).length)
  }
  assert.throws(() => validate('{"intent":"diagnose"}'))
  assert.deepEqual(validate('{"intent":"why","score":200}'), { intent: 'why' })
})
test('All locales have complete strings', () => {
  for (let i = 0; i <= 114; i++)
    for (let lang = 0; lang < 3; lang++) assert.ok(words(lang)(i))
})

import { routeQuestion } from './src/intent.js'
test('Offline routing in three languages', () => {
  for (const q of [
    'Why this exercise?',
    'Pourquoi cet exercice ?',
    'لماذا هذا التمرين؟',
  ])
    assert.equal(routeQuestion(q), 'why')
  assert.equal(routeQuestion('Comment est ma progression ?'), 'progress')
  assert.equal(routeQuestion('ما الذي أتدرب عليه اليوم؟'), 'routine')
  assert.equal(routeQuestion('Do I have dementia?'), 'other')
})
import { activity } from './src/activity.js'
test('Calendar, level, longest and ongoing streak count participation independently', () => {
  const now = new Date(2026, 11, 20, 12)
  const rows = [1, 1, 2, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
    d: n % 2,
    time: new Date(2026, 11, 20 - n, 12).getTime(),
  }))
  const a = activity(rows, now)
  assert.deepEqual(
    [a.days, a.streak, a.longest, a.xp, a.level, a.covered],
    [9, 2, 7, 100, 2, 2],
  )
  assert.equal(a.calendar[26].rows.length, 2)
  assert.equal(activity([], now).streak, 0)
})
import { growth, questProgress, bonus } from './src/journey.js'
test('Companion progression uses earned XP and caps at constellation', () => {
  assert.deepEqual(
    [0, 399, 400, 899, 900, 1399, 1400, 2222].map((x) => growth(x).stage),
    [0, 0, 1, 1, 2, 2, 3, 3],
  )
  assert.equal(growth(900).remaining, 500)
  assert.equal(growth(1500).remaining, 0)
})
test('Sector clears and finish bonuses cannot be farmed by replay', () => {
  let record
  for (const [level, phase, xp] of [
    [0, 'playing', 0],
    [0, 'won', 30],
    [0, 'won', 30],
    [1, 'paused', 30],
    [1, 'won', 60],
    [1, 'complete', 110],
    [0, 'playing', 110],
    [1, 'complete', 110],
  ]) {
    record = questProgress(
      record,
      { data: { level, phase, score: 20 }, complete: phase === 'complete' },
      'junior',
    )
    assert.equal(bonus({ memory: record }), xp)
  }
})
import { dateKey, ledger, season } from './src/season.js'
test('Rolling year and leap year include real local dates', () => {
  const now = new Date(2024, 11, 31, 18)
  const days = ledger([{ time: now }], [[{ time: now }]], {
    q: { daily: { '2024-12-31': 15 } },
  })
  const cells = season(days, 2024, now)
  assert.equal(cells.length, 366)
  assert.equal(cells[59].key, '2024-02-29')
  assert.equal(cells.at(-1).count, 3)
  assert.equal(season(days, 0, now).length, 365)
  assert.equal(dateKey(new Date(2024, 0, 1)), '2024-01-01')
})
test('Autosaves never duplicate time and old saves do not invent activity', () => {
  const now = new Date(2026, 3, 1)
  const snap = (elapsed) => ({
    data: { level: 0, phase: 'paused', elapsed, score: 10 },
  })
  const old = { save: snap(20) }
  const a = questProgress(old, snap(20), 'junior', now)
  assert.deepEqual(a.daily, {})
  const b = questProgress(a, snap(23), 'junior', now)
  assert.deepEqual(questProgress(b, snap(23), 'junior', now).daily, {
    '2026-04-01': 3,
  })
})
