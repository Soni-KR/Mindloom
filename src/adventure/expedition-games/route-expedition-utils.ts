export type ExpeditionDirection = 'up' | 'right' | 'down' | 'left'

export const EXPEDITION_DIRECTIONS = [
  { id: 'up', label: 'North', icon: '↑' },
  { id: 'left', label: 'West', icon: '←' },
  { id: 'down', label: 'South', icon: '↓' },
  { id: 'right', label: 'East', icon: '→' },
] as const

export function neighboringCell(
  cell: number,
  direction: ExpeditionDirection,
  size: number,
) {
  const row = Math.floor(cell / size)
  const col = cell % size
  if (direction === 'up') return row ? cell - size : null
  if (direction === 'down') return row < size - 1 ? cell + size : null
  if (direction === 'left') return col ? cell - 1 : null
  return col < size - 1 ? cell + 1 : null
}

/** Eight authored-map orientations retain their routes, costs, and constraints. */
export function orientCell(cell: number, size: number, variant: number) {
  let row = Math.floor(cell / size)
  let col = cell % size
  if (variant & 4) col = size - 1 - col
  for (let turn = 0; turn < (variant & 3); turn++) {
    ;[row, col] = [col, size - 1 - row]
  }
  return row * size + col
}

export function cellCoordinate(cell: number, size = 5) {
  return `${String.fromCharCode(65 + (cell % size))}${Math.floor(cell / size) + 1}`
}

export function directionBetween(from: number, to: number, size = 5) {
  return EXPEDITION_DIRECTIONS.find(
    ({ id }) => neighboringCell(from, id, size) === to,
  )!.id
}
