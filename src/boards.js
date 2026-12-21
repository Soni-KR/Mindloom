export const games = [
  'Echo Caverns',
  'Shadow Watch',
  'Polarity Run',
  'Neon Dash',
  'Mechanical Lab',
  'Colony Architect',
]
export const cells = Array.from({ length: 16 }, (_, i) => i)
export const adjacent = (a, b) =>
  Math.abs((a % 4) - (b % 4)) +
    Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) ===
  1
export const flip = (board, i) =>
  board.map((v, j) => (i === j || adjacent(i, j) ? !v : v))
function pick(pool) {
  return pool[Math.floor(Math.random() * pool.length)]
}
export function boardFor(d, level) {
  const sequence = []
  const moves = level + 3
  while (sequence.length < moves)
    sequence.push(pick(cells.filter((i) => !sequence.includes(i))))
  let board = sequence.reduce(
    flip,
    cells.map(() => false),
  )
  if (!board.some(Boolean)) board = flip(board, sequence.pop())
  // Guarantee at least one route by building it first, then placing obstacles.
  let path = [0]
  while (path.at(-1) !== 15)
    path.push(
      pick(cells.filter((i) => i > path.at(-1) && adjacent(i, path.at(-1)))),
    )
  const blocked = []
  while (blocked.length < 3 + level)
    blocked.push(
      pick(cells.filter((i) => !path.includes(i) && !blocked.includes(i))),
    )
  const supply = pick(path.slice(1, -1))
  return {
    phase: d === 0 ? 'watch' : 'play',
    d,
    level,
    sequence,
    board,
    blocked,
    supply,
    position: 0,
    collected: false,
    turn: 0,
    hits: 0,
    misses: 0,
    target: pick(cells),
    reverse: Math.random() < 0.5,
    arrow: pick([0, 1, 2, 3]),
  }
}
export function play(state, i) {
  if (state.phase !== 'play') return state
  const { d, level, hits, turn, position, target } = state
  const s = { ...state, turn: turn + 1 }
  if (d === 5) {
    if (!adjacent(position, i) || state.blocked.includes(i)) return state
    s.position = i
    s.collected = state.collected || i === state.supply
    if (i === 15 && s.collected) s.phase = 'won'
    else if (s.turn >= 10 - 2 * level) s.phase = 'lost'
    return s
  }
  if (d === 4) {
    s.board = flip(state.board, i)
    if (!s.board.some(Boolean)) s.phase = 'won'
    else if (s.turn >= state.sequence.length + 4) s.phase = 'lost'
    return s
  }
  const answer =
    d === 0
      ? state.sequence[hits]
      : d === 2
        ? (state.arrow + (state.reverse ? 2 : 0)) % 4
        : target
  if (i === answer) s.hits++
  else s.misses++
  if (s.misses >= 3) s.phase = 'lost'
  if (s.hits === (d === 0 ? state.sequence.length : 5 + level * 2))
    s.phase = 'won'
  if (d !== 0) {
    s.target = pick(cells.filter((j) => j !== target))
    s.arrow = pick([0, 1, 2, 3])
    s.reverse = turn % 2 === 0 ? !state.reverse : Math.random() < 0.5
  }
  return s
}
