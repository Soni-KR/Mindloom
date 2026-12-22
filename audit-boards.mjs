import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { generate, initial, solve, replay, complete, count } from './src/sky.js'

// Independent distance check using layered sets instead of the solver's path queue.
// Track both kinds of finish. A player can't walk out of a finished board.
function distances(b) {
  const signature = (state) => state.join(',')
  let layer = [[b.start, 0, false, 0]]
  const visited = new Set(layer.map(signature))
  let minimum
  for (let depth = 0; layer.length; depth++) {
    const next = []
    for (const [at, n, gem, phase] of layer) {
      if (n === b.lamps.length && at === b.exit) {
        minimum ??= depth
        if (gem) return { minimum, par: depth }
        continue
      }
      const choices = b.cells[at].links.filter(
        (x) =>
          x >= 0 &&
          !b.holes.includes(x) &&
          (!b.gates.includes(x) || b.gates.indexOf(x) % 2 === phase),
      )
      if (b.gates.length) choices.push(at)
      for (const tile of choices) {
        const end =
          tile !== at && b.warps.includes(tile)
            ? b.warps.find((i) => i !== tile)
            : tile
        const state = [
          end,
          n + Number(end === b.lamps[n]),
          gem || b.shard === end,
          b.gates.length ? 1 - phase : 0,
        ]
        if (visited.has(signature(state))) continue
        visited.add(signature(state))
        next.push(state)
      }
    }
    layer = next
  }
  throw Error('Unreachable gem finish')
}
function audit(b) {
  const { par, minimum } = distances(b)
  assert.equal(b.minimum, minimum)
  assert.equal(b.par, par)
  for (const gem of [false, true]) {
    const route = solve(b, initial(b), gem)
    const end = replay(b, route)
    assert(complete(b, end) && (!gem || end.shard))
    assert.equal(route.length, gem ? par : minimum)
  }
  const needs = (noWarp, noWait) =>
    (solve(b, initial(b), true, noWarp, noWait)?.length ?? Infinity) > par
  return {
    minimum,
    par,
    portal: !!b.warps.length && needs(true, false),
    wait: !!b.gates.length && needs(false, true),
  }
}
const campaign = Array.from({ length: count }, (_, i) =>
  audit(generate(i, 'campaign')),
)
const days = Array.from(
  { length: 31 },
  (_, i) => '2026-12-' + String(i + 1).padStart(2, '0'),
)
const daily = days.map((seed) => audit(generate(5, seed)))
const all = [...campaign, ...daily]
const report = {
  campaign,
  first: days[0],
  last: days.at(-1),
  total: all.length,
  detours: all.filter((x) => x.par > x.minimum).length,
  portal: all.filter((x) => x.portal).length,
  wait: all.filter((x) => x.wait).length,
}
const output = JSON.stringify(report, null, 2) + '\n'
const file = new URL('./sky-audit.json', import.meta.url)
if (process.argv.includes('--check')) {
  const { readFileSync } = await import('node:fs')
  assert.deepEqual(JSON.parse(readFileSync(file)), report)
} else writeFileSync(file, output)
console.log(report)
