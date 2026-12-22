import { encode, decode, starter, swap } from './src/islandCodes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generate,
  step,
  initial,
  replay,
  solve,
  result,
  award,
  skyXP,
  count,
} from './src/sky.js'
import { rating, compare } from './src/mastery.js'
import { questProgress, bonus } from './src/journey.js'
import { item } from './src/items.js'

test('Workshop codes are bounded, unique and solvable before play', () => {
  for (const stage of [0, 3, 6]) {
    const board = decode(starter(stage))
    assert(board.par > 0)
    assert.equal(encode(board), starter(stage))
    assert.equal(swap(board, board.start, board.shard), starter(stage))
    const edited = decode(swap(board, board.lamps[0], board.shard))
    assert.equal(edited.shard, board.lamps[0])
    assert.equal(edited.lamps[0], board.shard)
  }
  for (const code of [
    '',
    'L1-0-111111',
    'L1-0-2FG0E_',
    'L1-0-2FG0EH',
    'L1-0-2FG0EIextra',
    'L1-3-2FG0EI',
    null,
  ])
    assert.equal(decode(code), null)
  const blocked = decode('L1-0-2F783C')
  assert(blocked.minimum && !blocked.par)
})
test('Campaign length increases and every gem is optional', () => {
  let prev = 0
  for (let i = 0; i < count; i++) {
    const b = generate(i, 'campaign')
    assert(b.par > prev && b.minimum < b.par)
    assert.equal(replay(b, solve(b)).shard, false)
    prev = b.par
  }
})
test('Daily dates are shared, deterministic and distinct', () => {
  const today = generate(5, '2026-12-08')
  assert.deepEqual(today, generate(5, '2026-12-08'))
  assert.notDeepEqual(today, generate(5, '2026-12-09'))
})
test('Lantern order, closed gates, waiting, blocked moves and portals', () => {
  const b = generate(5, 'campaign'),
    s = initial(b)
  const adjacent = (id) => ({
    ...s,
    at: b.cells[id].links.find((t) => t >= 0 && !b.holes.includes(t)),
  })
  assert.equal(step(b, s, -1), null)
  assert.equal(step(b, s, b.exit), null)
  assert.equal(step(b, adjacent(b.lamps[1]), b.lamps[1]).lit, 0)
  const gate = b.gates[1],
    near = adjacent(gate)
  assert.equal(step(b, near, gate), null)
  assert.equal(step(b, step(b, near, near.at), gate).at, gate)
  assert.equal(step(b, adjacent(b.warps[0]), b.warps[0]).at, b.warps[1])
})
test('Stars require completion and the best record only awards XP once', () => {
  const b = generate(0, 'campaign')
  const run = {
    path: solve(b, initial(b), true),
    hints: 0,
    undos: 0,
    allowance: 0,
  }
  const win = result(b, run)
  assert.equal(result(b, { ...run, path: [] }), null)
  assert.equal(result(b, { ...run, path: solve(b) }).stars, 1)
  assert.equal(result(b, { ...run, hints: 1 }).stars, 2)
  assert.equal(win.stars, 3)
  const extra = [run.path[0], b.start, ...run.path]
  assert.equal(result(b, { ...run, path: extra }).stars, 2)
  assert.equal(result(b, { ...run, path: extra, allowance: 2 }).stars, 3)
  let old = {}
  for (let i = 0; i < 60; i++)
    old = award(old, '0', i % 2 ? { ...win, stars: 2 } : win, '2026-12-12')
  assert.equal(skyXP(old), 30)
  assert.equal(old.history.length, 50)
})
test('Expedition goals and repeat comparisons preserve difficulty, pace and world', () => {
  const row = {
    outcome: 'won',
    slot: 'memory:adult',
    level: 0,
    tier: 'guided',
    cruise: false,
    errors: 0,
    aids: 0,
    stars: 3,
  }
  assert.equal(rating('memory', row), 3)
  assert.equal(rating('memory', { ...row, aids: 1 }), 2)
  assert.equal(rating('memory', { ...row, outcome: 'failed' }), 0)
  const earlier = { ...row, stars: 1 }
  assert.deepEqual(
    compare([
      row,
      ...[
        { level: 1 },
        { tier: 'steady' },
        { cruise: true },
        { slot: 'memory:junior' },
        { stars: 0 },
      ].map((x) => ({ ...row, ...x })),
      earlier,
      row,
    ]),
    [[row, earlier]],
  )
})
test('Sector replay cannot erase a medal or farm expedition XP', () => {
  const data = {
    level: 0,
    score: 30,
    domain: 'memory',
    phase: 'won',
    tier: 'guided',
    elapsed: 30,
    metrics: { errors: 0 },
    data: { aidCount: 0 },
  }
  const a = questProgress(null, { data }, 'adult')
  const b = questProgress(
    a,
    { data: { ...data, elapsed: 0, phase: 'playing' } },
    'adult',
  )
  const c = questProgress(
    b,
    { data: { ...data, data: { aidCount: 1 } } },
    'adult',
  )
  assert.equal(c.attempts.length, 2)
  assert.equal(c.medals[0], 3)
  assert.equal(bonus({ c }), 30)
})
test('Practice blocks switch rules, preserve classic items and vary answers', () => {
  const orders = new Set()
  for (let block = 0; block < 6; block++) {
    const keys = [0, 1, 2].map((turn) => item({ d: 2, l: 1 }, turn, block).key)
    assert.equal(new Set(keys).size, 2)
    orders.add(keys.join())
  }
  assert.equal(orders.size, 6)
  assert.equal(item({ d: 4, l: 4 }, 0, null).answer, 8)
  let tail = false,
    answers = new Set()
  for (let i = 0; i < 120; i++) {
    const q = item({ d: 1, l: 4 })
    assert.equal(q.prompt.split(' ').filter((x) => x === '◆').length, q.answer)
    if (q.prompt.split(' ').slice(9).includes('◆')) tail = true
    const p = item({ d: 4, l: 4 }),
      a = p.prompt.split(' , ').slice(0, -1).map(Number)
    assert.equal(p.answer, a.at(-1) + a.at(-2))
    answers.add(p.answer)
  }
  assert(tail && answers.size > 5)
})
