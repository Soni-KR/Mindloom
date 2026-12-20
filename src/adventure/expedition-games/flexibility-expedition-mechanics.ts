import type { Audience } from '../audience-policy'
import {
  EXPEDITION_DIRECTIONS,
  neighboringCell,
  orientCell,
  type ExpeditionDirection,
} from './route-expedition-utils'

type ForestColor = 'amber' | 'blue'
type ForestShape = 'circle' | 'triangle'
export type ForestRule =
  | { feature: 'color'; value: ForestColor }
  | { feature: 'shape'; value: ForestShape }
export interface ForestGate {
  cell: number
  color: ForestColor
  shape: ForestShape
}
export interface ForestBoard {
  title: string
  size: 5
  start: number
  exit: number
  walkable: number[]
  runes: number[]
  rough: number[]
  gates: ForestGate[]
  rules: ForestRule[]
  energy: number
}
export interface ForestState {
  complete: boolean
  stage: number
  stageComplete: boolean
  position: number
  runes: number
  energy: number
  trail: number[]
  totalMoves: number
  retries: number
  hint: boolean
  message: string
}

export function forestStageCount(audience: Audience) {
  return audience === 'junior' ? 2 : 3
}
export function forestRuleLabel(rule: ForestRule) {
  return rule.feature === 'color'
    ? `${rule.value} color`
    : `${rule.value} shape`
}
export function forestGateOpen(gate: ForestGate, rule: ForestRule) {
  return gate[rule.feature] === rule.value
}

export function createForestBoard(
  audience: Audience,
  seed: number,
  stage: number,
): ForestBoard {
  const variant = ((seed >>> 0) + stage * 3) % 8
  const at = (cell: number) => orientCell(cell, 5, variant)
  const rules: ForestRule[][] = [
    [
      { feature: 'color', value: 'amber' },
      { feature: 'shape', value: 'triangle' },
      { feature: 'color', value: 'blue' },
    ],
    [
      { feature: 'shape', value: 'circle' },
      { feature: 'color', value: 'amber' },
      { feature: 'shape', value: 'triangle' },
    ],
    [
      { feature: 'color', value: 'blue' },
      { feature: 'shape', value: 'circle' },
      { feature: 'color', value: 'amber' },
    ],
  ]
  const gateFeatures: Omit<ForestGate, 'cell'>[][] = [
    [
      { color: 'amber', shape: 'circle' },
      { color: 'blue', shape: 'triangle' },
      { color: 'blue', shape: 'circle' },
    ],
    [
      { color: 'blue', shape: 'circle' },
      { color: 'amber', shape: 'triangle' },
      { color: 'blue', shape: 'triangle' },
    ],
    [
      { color: 'blue', shape: 'triangle' },
      { color: 'amber', shape: 'circle' },
      { color: 'amber', shape: 'triangle' },
    ],
  ]
  const index = Math.min(stage, 2)
  return {
    title: ['The Amber Approach', 'The Reversed Canopy', 'The Heartwood Relay'][
      index
    ]!,
    size: 5,
    start: at(20),
    exit: at(index === 2 ? 12 : 22),
    walkable: [
      0, 1, 2, 3, 4, 5, 7, 9, 10, 12, 14, 15, 17, 19, 20, 21, 22, 23, 24,
    ].map(at),
    runes: [0, 4, 24].map(at),
    rough: (index === 0 ? [] : [5, 3, 19, 23]).map(at),
    gates: [10, 2, 14].map((cell, gate) => ({
      cell: at(cell),
      ...gateFeatures[index]![gate]!,
    })),
    rules: rules[index]!,
    energy: index === 0 ? 18 : index === 1 ? 22 : 25,
    ...(audience === 'junior' ? { energy: index === 0 ? 22 : 26 } : {}),
  }
}

export function initialForestState(board: ForestBoard, stage = 0): ForestState {
  return {
    complete: false,
    stage,
    stageComplete: false,
    position: board.start,
    runes: 0,
    energy: board.energy,
    trail: [board.start],
    totalMoves: 0,
    retries: 0,
    hint: false,
    message: 'Collect the numbered runes in order, then reach the exit.',
  }
}

export function moveInForest(
  state: ForestState,
  board: ForestBoard,
  direction: ExpeditionDirection,
  lastStage: boolean,
): ForestState {
  if (state.complete || state.stageComplete) return state
  const next = neighboringCell(state.position, direction, board.size)
  if (next === null || !board.walkable.includes(next))
    return {
      ...state,
      message: 'Dense trees block that route. No energy used.',
    }
  const rule = board.rules[Math.min(state.runes, 2)]!
  const gate = board.gates.find((item) => item.cell === next)
  if (gate && !forestGateOpen(gate, rule))
    return {
      ...state,
      message: `That gate is closed. The current rule is ${forestRuleLabel(rule)}; the earlier rule no longer applies. No energy used.`,
    }
  const cost = board.rough.includes(next) ? 2 : 1
  if (state.energy < cost)
    return {
      ...state,
      message:
        'Too little energy for this move. Retry this grove with a shorter route.',
    }
  const runeCollected = board.runes[state.runes] === next
  const runes = state.runes + Number(runeCollected)
  const stageComplete = runes === 3 && next === board.exit
  const shifted = runeCollected && runes < 3
  return {
    ...state,
    position: next,
    energy: state.energy - cost,
    runes,
    trail: [...state.trail, next],
    totalMoves: state.totalMoves + 1,
    stageComplete,
    complete: stageComplete && lastStage,
    message: stageComplete
      ? 'All three runes are linked. This grove is restored.'
      : shifted
        ? `Rune ${runes} secured. The canopy shifted! Now use ${forestRuleLabel(board.rules[runes]!)}.`
        : runeCollected
          ? 'The final rune is secured. Bring the light to the exit.'
          : board.runes.includes(next) && !runeCollected
            ? `This rune waits for rune ${runes + 1}. Follow the numbered order.`
            : `Moved safely. ${state.energy - cost} energy remains.`,
  }
}

/** A state-space route check includes the gate rule after each collected rune. */
export function solveForestBoard(board: ForestBoard): number[] | null {
  const queue = [{ cell: board.start, runes: 0, cost: 0, path: [board.start] }]
  const best = new Map<string, number>()
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost)
    const current = queue.shift()!
    const key = `${current.cell}:${current.runes}`
    if ((best.get(key) ?? Infinity) <= current.cost) continue
    best.set(key, current.cost)
    if (current.runes === 3 && current.cell === board.exit) return current.path
    const rule = board.rules[Math.min(current.runes, 2)]!
    for (const { id } of EXPEDITION_DIRECTIONS) {
      const cell = neighboringCell(current.cell, id, board.size)
      if (cell === null || !board.walkable.includes(cell)) continue
      const gate = board.gates.find((item) => item.cell === cell)
      if (gate && !forestGateOpen(gate, rule)) continue
      const cost = current.cost + (board.rough.includes(cell) ? 2 : 1)
      if (cost > board.energy) continue
      queue.push({
        cell,
        runes: current.runes + Number(board.runes[current.runes] === cell),
        cost,
        path: [...current.path, cell],
      })
    }
  }
  return null
}
