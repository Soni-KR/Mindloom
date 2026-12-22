import { generate, initial, solve } from './sky.js'
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_'
const templates = new Map()
function template(stage) {
  if (!templates.has(stage)) templates.set(stage, generate(stage, 'workshop'))
  return templates.get(stage)
}
// Codes carry only tile positions, in a fixed order. No player data.
export function encode(b) {
  return (
    'L1-' +
    b.stage +
    '-' +
    [...b.lamps, b.shard, ...b.warps, ...b.gates, ...b.holes]
      .map((i) => alphabet[i])
      .join('')
  )
}
export const starter = (stage) => encode(template(stage))
export function decode(code) {
  if (typeof code !== 'string' || !/^L1-[036]-[0-9A-Z_]{6,25}$/.test(code))
    return null
  const b = template(Number(code[3]))
  const ids = [...code.slice(5)].map((x) => alphabet.indexOf(x))
  if (
    code.length !== encode(b).length ||
    new Set(ids).size !== ids.length ||
    ids.some(
      (i) => i < 0 || i >= b.cells.length || i === b.start || i === b.exit,
    )
  )
    return null
  const take = (n) => ids.splice(0, n)
  const board = {
    ...b,
    lamps: take(b.lamps.length),
    shard: ids.shift(),
    warps: take(b.warps.length),
    gates: take(b.gates.length),
    holes: ids,
  }
  board.minimum = solve(board)?.length
  board.par = solve(board, initial(board), true)?.length
  return board
}
export function swap(b, a, c) {
  if ([a, c].some((i) => !b.cells[i] || i === b.start || i === b.exit))
    return encode(b)
  const change = (i) => (i === a ? c : i === c ? a : i)
  return encode({
    ...b,
    lamps: b.lamps.map(change),
    shard: change(b.shard),
    warps: b.warps.map(change),
    gates: b.gates.map(change),
    holes: b.holes.map(change),
  })
}
