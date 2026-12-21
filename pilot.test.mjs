import test from 'node:test'
import assert from 'node:assert/strict'
import { profile, rank, forecast } from './src/model.js'
import {
  validateStudy,
  analyze,
  questions,
  total,
  protocol,
  nextTrial,
} from './src/protocol.js'
import audit from './calibration.json' with { type: 'json' }
import { score, paired } from './src/metrics.js'
import weights from './src/weights.js'
function record() {
  const rows = []
  for (let i = 0; i < total; i++)
    rows.push({
      ...nextTrial(rows),
      hints: +(i === 0),
      ok: i % 3 !== 1,
      seconds: 4,
    })
  return {
    protocol,
    lang: 'en',
    code: '0123456789abcdef',
    rows,
    ratings: Object.fromEntries(questions.map((k) => [k, null])),
    quest: { steps: 0, seconds: 0, loaded: 0, aids: 0, errors: 0 },
    forecastUsed: false,
  }
}
test('Fitting and test seeds are distinct and the live weights match the audit', () => {
  assert.ok(audit.fitSeeds.every((x) => !audit.testSeeds.includes(x)))
  assert.deepEqual(weights, audit.weights)
  assert.equal(audit.all.raw.n, 60000)
  assert.equal(audit.all.raw.n, audit.cold.raw.n + audit.repeat.raw.n)
  assert.ok(audit.all.interval[1] < 0)
  assert.ok(audit.all.chance.ece < audit.all.raw.ece)
})
test('Forecast and rank agree at each level and ignore hinted evidence', () => {
  for (let i = 0; i < 18; i++) {
    const rows = Array.from({ length: i }, (_, j) => ({
      d: j % 3,
      l: j % 5,
      ok: j % 2 === 0,
    }))
    const twin = profile(rows)
    const ranked = rank(twin, rows)
    for (const x of twin) {
      const chances = []
      for (let l = 0; l < 5; l++) {
        const f = forecast(x, l)
        assert.ok(f.low <= f.chance && f.chance <= f.high)
        assert.equal(
          f.chance,
          ranked.find((r) => r.d === x.d && r.l === l).chance,
        )
        chances.push(f.chance)
      }
      assert.deepEqual(
        chances,
        [...chances].sort((a, b) => b - a),
      )
    }
    assert.deepEqual(
      profile([...rows, { d: 3, l: 4, ok: true, hints: 1 }]),
      twin,
    )
  }
})
test('Each study half covers six domains in three-round blocks', () => {
  const { rows } = record()
  for (const start of [0, 18])
    for (let d = 0; d < 6; d++) {
      const group = rows.slice(start, start + 18).filter((x) => x.d === d)
      assert.equal(group.length, 3)
      assert.equal(new Set(group.map((x) => x.l)).size, 1)
    }
})
test('Reject duplicates, added data, invalid ratings, forecasts and incomplete reports', () => {
  const sample = record()
  assert.ok(validateStudy(sample))
  assert.throws(() => analyze([sample, sample]), /duplicate/)
  for (const change of [
    (s) => s.rows.pop(),
    (s) => (s.rows[4].input = 'private'),
    (s) => (s.protocol = 'older'),
    (s) => (s.lang = 'bad'),
    (s) => (s.quest.seconds = -1),
    (s) => (s.rows[5].raw += 0.1),
    (s) => (s.ratings.ease = 6),
    (s) => (s.code = 'bad'),
    (s) => (s.rows[0].d = null),
  ]) {
    const r = structuredClone(sample)
    change(r)
    assert.equal(validateStudy(r), false)
  }
})
test('Exports exclude codes, handle missing ratings and ignore hints', () => {
  const x = record()
  const summary = analyze([x])
  assert.equal(summary.all.raw.n, 35)
  assert.equal(summary.first.raw.n, 17)
  assert.equal(summary.repeat.raw.n, 18)
  assert.equal(summary.ratings.ease.mean, null)
  assert.ok(!JSON.stringify(summary).includes(x.code))
  assert.equal(summary.all.interval, null)
  assert.equal(paired([[]]), null)
})
test('Metrics handle endpoint probabilities and equal learner weighting', () => {
  const a = { raw: 1, chance: 0, ok: false },
    b = { raw: 0, chance: 1, ok: false }
  assert.equal(paired([[a], [b, b, b]]).delta, 0)
  assert.equal(score([a, b], 'chance').ece, 0.5)
  assert.equal(score([a, b], 'chance').brier, 0.5)
})
