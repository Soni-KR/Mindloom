// Axial coordinates, pointy-top hexes. A turn is one hop or a wait.
export const dirs = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [1, -1],
  [-1, 1],
  [0, 1],
]
export const keys = ['a', 'd', 'q', 'e', 'z', 'c']
export const count = 9
export function randomFor(key) {
  let seed = 12345
  for (const c of key) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
const cached = new Map()
function layout(radius) {
  if (cached.has(radius)) return cached.get(radius)
  const cells = []
  for (let r = -radius; r <= radius; r++)
    for (let q = -radius; q <= radius; q++)
      if (Math.abs(q + r) <= radius)
        cells.push({ id: cells.length, q, r, x: q + r / 2, y: r })
  for (const cell of cells)
    cell.links = dirs.map(
      ([q, r]) =>
        cells.find((t) => t.q === q + cell.q && t.r === r + cell.r)?.id ?? -1,
    )
  cached.set(radius, cells)
  return cells
}
export function initial(board) {
  return { at: board.start, lit: 0, shard: false, phase: 0 }
}
export function complete(board, s) {
  return s.at === board.exit && s.lit === board.lamps.length
}
export function step(b, s, to) {
  if (complete(b, s)) return null
  const wait = to === s.at
  if (wait && !b.gates.length) return null
  if (
    !wait &&
    (to < 0 || !b.cells[s.at].links.includes(to) || b.holes.includes(to))
  )
    return null
  if (!wait && b.gates.includes(to) && b.gates.indexOf(to) % 2 !== s.phase)
    return null
  const at =
    !wait && b.warps.includes(to) ? b.warps[1 - b.warps.indexOf(to)] : to
  return {
    at,
    lit: s.lit + Number(at === b.lamps[s.lit]),
    shard: s.shard || at === b.shard,
    phase: b.gates.length ? 1 - s.phase : 0,
  }
}
// Search the whole state, since the same tile can open different routes after a turn.
export function solve(
  board,
  state = initial(board),
  collect = false,
  noWarp = false,
  noWait = false,
) {
  const index = (s) =>
    ((s.lit * 2 + Number(s.shard)) * 2 + s.phase) * 100 + s.at
  const queue = [{ s: state, path: [] }],
    seen = new Set([index(state)])
  for (let i = 0; i < queue.length; i++) {
    const { s, path } = queue[i]

    if (complete(board, s) && (!collect || s.shard)) return path
    for (const to of [...board.cells[s.at].links, s.at]) {
      if ((noWarp && board.warps.includes(to)) || (noWait && s.at === to))
        continue
      const next = step(board, s, to)
      if (next && !seen.has(index(next))) {
        seen.add(index(next))
        queue.push({ s: next, path: [...path, to] })
      }
    }
  }
  return null
}
export function generate(stage, seed) {
  // Curate the transition to larger islands before adding portals.
  if (seed === 'campaign')
    seed = { 2: 'campaign-6', 3: 'campaign-0', 4: 'campaign-6' }[stage] || seed
  const rng = randomFor('sky-v1:' + stage + ':' + seed)
  const radius = stage < 3 ? 2 : 3,
    cells = layout(radius)
  const start = cells.find(
    (t) => t.r === radius && t.q === -Math.ceil(radius / 2),
  ).id
  const exit = cells.find(
    (t) => t.r === -radius && t.q === Math.ceil(radius / 2),
  ).id
  let best = null
  for (let attempt = 0; attempt < 100; attempt++) {
    const pool = cells.map((t) => t.id).filter((i) => i !== start && i !== exit)
    const draw = (n) =>
      Array.from(
        { length: n },
        () => pool.splice(Math.floor(rng() * pool.length), 1)[0],
      )
    const lamps = draw(stage < 2 ? 2 : stage < 6 ? 3 : 4)
    const shard = draw(1)[0]
    const warps = draw(stage >= 5 ? 2 : 0)
    const gates = draw(stage < 2 ? 0 : stage < 4 ? 4 : stage < 7 ? 6 : 8)
    const holes = draw(stage < 2 ? 3 : stage === 2 ? 4 : stage < 6 ? 8 : 10)
    const b = {
      cells,
      start,
      exit,
      lamps,
      shard,
      holes,
      gates,
      warps,
      radius,
      stage,
    }
    const plain = solve(b)
    if (!plain) continue
    const path = solve(b, initial(b), true)
    if (!path) continue
    const withoutWarp = warps.length ? solve(b, initial(b), true, true) : null
    const withoutWait = gates.length
      ? solve(b, initial(b), true, false, true)
      : null
    const warpUseful =
      warps.length && (!withoutWarp || withoutWarp.length > path.length)
    const waitUseful =
      gates.length && (!withoutWait || withoutWait.length > path.length)
    const quality =
      Number(path.length > plain.length) * 3 +
      Number(!!warpUseful) * 4 +
      Number(!!waitUseful) * 2 +
      Number(plain.length >= 5 + stage)
    if (!best || quality > best.quality)
      best = { ...b, quality, minimum: plain.length, par: path.length }
    if (quality === 4 + (warps.length ? 4 : 0) + (gates.length ? 2 : 0)) break
  }
  // The audited campaign is a deterministic fallback for an unlucky daily seed.
  if (!best && /^\d{4}-\d{2}-\d{2}$/.test(seed))
    return generate(stage, 'campaign')
  if (!best) throw Error('No connected layout')
  return best
}
export function replay(b, path) {
  let s = initial(b)
  for (const to of path) {
    s = step(b, s, to)
    if (!s) return null
  }
  return s
}
export function result(b, run) {
  const s = replay(b, run.path)
  if (!s || !complete(b, s)) return null
  return {
    stars:
      1 +
      Number(s.shard) +
      Number(s.shard && !run.hints && run.path.length <= b.par + run.allowance),
    moves: run.path.length,
    extra: run.path.length - (s.shard ? b.par : b.minimum),
    hints: run.hints,
    undos: run.undos,
    shard: s.shard,
    par: b.par,
    allowance: run.allowance,
  }
}
export function award(old, id, round, date) {
  const prev = old.records?.[id]
  const best =
    !prev ||
    prev.stars < round.stars ||
    (prev.stars === round.stars && prev.moves > round.moves)
      ? round
      : prev
  return {
    ...old,
    records: { ...old.records, [id]: best },
    history: [{ ...round, id, date }, ...(old.history || [])].slice(0, 50),
  }
}
export const skyXP = (sky) =>
  Object.values(sky.records || {}).reduce((n, r) => n + r.stars * 10, 0)
