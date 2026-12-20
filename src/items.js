import { sequenceBank, evaluateSequence } from './legacy/sequence-recall.ts'
import { questions } from './legacy/number-pattern.ts'
import { cards, ruleForTrial } from './legacy/rule-switching.ts'
import { targetPositions } from './legacy/target-detection.ts'
const rand = (n) => Math.floor(Math.random() * n)
function mix(a) {
  a = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const metadata = [
  'recall',
  'count',
  'switch',
  'match',
  'pattern',
  'route',
].map((key, d) => ({
  key,
  d,
  seconds: 20,
  indicators: ['correct', 'ms', 'hints', 'error'],
  scoring: 'binary',
  access: d === 0 ? 'self-paced preview' : 'untimed keyboard choices',
}))
export function item({ d, l }, turn = 0) {
  let prompt = '',
    key = metadata[d].key,
    options,
    answer
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  if (d === 0) {
    const map = mix(nums)
    answer = sequenceBank[rand(3)].slice(0, l + 2).map((i) => map[i])
    options = nums
    prompt = answer.join('  ')
  } else if (d === 1) {
    answer = 1 + rand(4)
    let pos = targetPositions(rand(9))
    const indexes = [
      ...mix(pos),
      ...mix(nums.map((x) => x - 1).filter((i) => !pos.includes(i))),
      ...Array.from({ length: l * 3 }, (_, i) => 9 + i),
    ]
    prompt = indexes
      .map((_, i) =>
        indexes.slice(0, answer).includes(i)
          ? '◆'
          : ['◇', '○', '△', '□'][rand(4)],
      )
      .join(' ')
    options = [1, 2, 3, 4]
  } else if (d === 2) {
    const rule = ruleForTrial((turn % 2) * 4),
      card = cards[rand(cards.length)]
    key = rule
    const shape = card.shape === 'circle' ? '●' : '■',
      num = 1 + rand(9)
    prompt = Array.from({ length: l * 2 + 1 }, (_, i) =>
      i === l ? shape + num : (rand(2) ? '●' : '■') + (1 + rand(9)),
    ).join(' ')
    answer = rule === 'shape' ? shape : num % 2 ? 'odd' : 'even'
    options = ['●', '■', 'odd', 'even']
  } else if (d === 3) {
    answer = mix(nums)
      .slice(0, l + 2)
      .join('')
    prompt = answer
    let choices = new Set([answer])
    while (choices.size < 4) {
      let a = answer.split('')
      a[rand(a.length)] = String(rand(10))
      choices.add(a.join(''))
    }
    options = mix(choices)
  } else if (d === 4) {
    let q = questions[l],
      offset = l === 4 ? 0 : rand(12)
    prompt = q.pattern
      .split(', ')
      .map((x) => (x === '?' ? x : Number(x) + offset))
      .join(' , ')
    answer = q.answer + offset
    options = mix(q.options.map((x) => x + offset))
  } else {
    let stops = mix(['A', 'B', 'C', 'D', 'E', 'F', 'G']).slice(0, l + 3)
    prompt = mix(stops.slice(1).map((s, i) => stops[i] + ' → ' + s)).join(
      '    ',
    )
    answer = stops.join('')
    let choices = new Set([answer])
    while (choices.size < 4) choices.add(mix(stops).join(''))
    options = mix(choices)
  }
  return { key, prompt, options, answer }
}
export function check(q, input) {
  return q.key === 'recall'
    ? evaluateSequence(input, q.answer)
    : input === q.answer
}
