import { profile, rank, forecast } from './model.js'
import { paired } from './metrics.js'
import { version } from './calibration.js'
export const protocol = 'ML-P1-' + version
export const questions = [
  'ease',
  'clarity',
  'challenge',
  'useful',
  'access',
  'return',
]
export const total = 36
export function nextTrial(rows) {
  const twin = profile(rows, 0)
  const pos = rows.length % 18
  const prior = rows.at(-1)
  const a =
    pos % 3
      ? prior
      : rank(twin, rows).find(
          (x) => !rows.slice(rows.length - pos).some((y) => y.d === x.d),
        )
  const { d, l } = a
  const { raw, chance } = forecast(twin[d], l)
  return { d, l, raw, chance }
}
const integer = (x, max) => Number.isInteger(x) && x >= 0 && x <= max
const exact = (o, keys) =>
  o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.keys(o).length === keys.length &&
  keys.every((k) => Object.hasOwn(o, k))
export function validateStudy(s) {
  if (
    !exact(s, [
      'protocol',
      'code',
      'lang',
      'rows',
      'quest',
      'ratings',
      'forecastUsed',
    ]) ||
    s.protocol !== protocol ||
    typeof s.code !== 'string' ||
    !/^[a-f0-9]{16}$/.test(s.code) ||
    !['en', 'fr', 'ar'].includes(s.lang) ||
    typeof s.forecastUsed !== 'boolean'
  )
    return false
  if (
    !exact(s.ratings, questions) ||
    !questions.every(
      (k) =>
        s.ratings[k] === null || (integer(s.ratings[k], 5) && s.ratings[k] > 0),
    )
  )
    return false
  if (
    !exact(s.quest, ['seconds', 'steps', 'aids', 'errors', 'loaded']) ||
    !integer(s.quest.loaded, 1) ||
    !Object.values(s.quest).every((n) => integer(n, 86400))
  )
    return false
  if (!Array.isArray(s.rows) || s.rows.length !== total) return false
  const history = []
  for (const r of s.rows) {
    if (
      !exact(r, ['d', 'l', 'raw', 'chance', 'ok', 'hints', 'seconds']) ||
      typeof r.ok !== 'boolean' ||
      !integer(r.hints, 1) ||
      !integer(r.seconds, 3600)
    )
      return false
    const expected = nextTrial(history)
    for (const key of ['d', 'l', 'raw', 'chance'])
      if (
        !Number.isFinite(r[key]) ||
        Math.abs(expected[key] - r[key]) > 1e-10 ||
        (['d', 'l'].includes(key) && !Number.isInteger(r[key]))
      )
        return false
    history.push(r)
  }
  return true
}
export function analyze(files) {
  const seen = new Set()
  for (const s of files) {
    if (!validateStudy(s)) throw Error('invalid')
    if (seen.has(s.code)) throw Error('duplicate')
    seen.add(s.code)
  }
  const mean = (xs) =>
    xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
  const one = (fn) =>
    paired(files.map((s) => s.rows.filter((r, i) => !r.hints && fn(i))))
  const ratings = Object.fromEntries(
    questions.map((k) => {
      const values = files.map((s) => s.ratings[k]).filter((n) => n !== null)
      return [
        k,
        {
          n: values.length,
          mean: mean(values),
          counts: [1, 2, 3, 4, 5].map(
            (n) => values.filter((x) => x === n).length,
          ),
        },
      ]
    }),
  )
  return {
    protocol,
    participants: files.length,
    all: one(() => true),
    first: one((i) => i < 18),
    repeat: one((i) => i >= 18),
    assisted: files.flatMap((s) => s.rows).filter((x) => x.hints).length,
    forecastUsed: files.filter((s) => s.forecastUsed).length,
    questPlayed: files.filter((s) => s.quest.seconds > 0).length,
    crateLoaded: files.filter((s) => s.quest.loaded).length,
    ratings,
  }
}
