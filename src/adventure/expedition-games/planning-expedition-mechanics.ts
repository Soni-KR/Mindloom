import type { Audience } from '../audience-policy'
import {
  EXPEDITION_DIRECTIONS,
  neighboringCell,
  orientCell,
  type ExpeditionDirection,
} from './route-expedition-utils'

export interface RescueBoard {
  title: string
  size: 5
  base: number
  walls: number[]
  rough: number[]
  crew: number[]
  key: number | null
  door: number | null
  relay: number | null
  capacity: number
  fuel: number
}
export interface RescueLoadout {
  oxygen: number
  repair: number
  battery: number
}
export interface RescueState {
  complete: boolean
  stage: number
  stageComplete: boolean
  position: number
  loadout: RescueLoadout
  launched: boolean
  fuel: number
  oxygen: number
  repair: number
  key: boolean
  relay: boolean
  rescued: number[]
  program: ExpeditionDirection[]
  cursor: number
  running: boolean
  trail: number[]
  retries: number
  hint: boolean
  message: string
}

export function rescueStageCount(audience: Audience) {
  return audience === 'junior' ? 2 : 3
}
export function rescueCargoMass(loadout: RescueLoadout) {
  return loadout.oxygen + loadout.repair * 2 + loadout.battery * 2
}
export function createRescueBoard(
  audience: Audience,
  seed: number,
  stage: number,
): RescueBoard {
  const variant = ((seed >>> 0) + stage * 5) % 8
  const at = (cell: number) => orientCell(cell, 5, variant)
  const advanced = stage > 0
  const juniorFirst = audience === 'junior' && !advanced
  return {
    title: [
      'The Outpost Evacuation',
      'Restore the Canyon Relay',
      'The Last Rescue Window',
    ][Math.min(stage, 2)]!,
    size: 5,
    base: at(0),
    walls: (advanced ? [6, 8, 11, 13, 16, 18] : [6, 8, 16, 18]).map(at),
    rough: (advanced ? [7, 19] : juniorFirst ? [7] : [3, 15]).map(at),
    crew: (juniorFirst
      ? [12]
      : stage === 2
        ? [4, 20, 24]
        : advanced
          ? [4, 24]
          : [4, 20]
    ).map(at),
    key: advanced ? at(2) : null,
    door: advanced ? at(14) : null,
    relay: advanced ? at(12) : null,
    capacity: juniorFirst ? 4 : stage === 2 ? 7 : advanced ? 6 : 4,
    fuel: juniorFirst ? 12 : stage === 2 ? 16 : 12,
  }
}
export function initialRescueState(board: RescueBoard, stage = 0): RescueState {
  return {
    complete: false,
    stage,
    stageComplete: false,
    position: board.base,
    loadout: { oxygen: 0, repair: 0, battery: 0 },
    launched: false,
    fuel: board.fuel,
    oxygen: 0,
    repair: 0,
    key: false,
    relay: board.relay === null,
    rescued: [],
    program: [],
    cursor: 0,
    running: false,
    trail: [board.base],
    retries: 0,
    hint: false,
    message:
      'Pack your cargo, plan the full rescue, and return every astronaut to base.',
  }
}
export function changeRescueCargo(
  state: RescueState,
  board: RescueBoard,
  item: keyof RescueLoadout,
  change: number,
): RescueState {
  if (state.launched)
    return {
      ...state,
      message: 'Cargo is locked after launch. Retry this sector to repack.',
    }
  const limit = item === 'oxygen' ? 3 : 1
  const loadout = {
    ...state.loadout,
    [item]: Math.max(0, Math.min(limit, state.loadout[item] + change)),
  }
  if (rescueCargoMass(loadout) > board.capacity)
    return {
      ...state,
      message:
        'That crate exceeds the cargo capacity. Remove another crate first.',
    }
  return {
    ...state,
    loadout,
    fuel: board.fuel + loadout.battery * 8,
    oxygen: loadout.oxygen,
    repair: loadout.repair,
    message:
      'Loadout updated. Oxygen serves one astronaut; a repair kit restores the relay; a battery adds eight fuel.',
  }
}
export function queueRescueMove(
  state: RescueState,
  direction: ExpeditionDirection,
): RescueState {
  if (state.running || state.stageComplete) return state
  if (state.program.length >= 60)
    return {
      ...state,
      message:
        'The program holds 60 moves. Execute a section or remove a move.',
    }
  return {
    ...state,
    program: [...state.program, direction],
    message: 'Move queued. Inspect the route before launch.',
  }
}
export function launchRescueProgram(state: RescueState): RescueState {
  if (!state.program.length || state.running || state.stageComplete)
    return state
  return {
    ...state,
    running: true,
    launched: true,
    cursor: 0,
    message:
      'Program armed. Execute each move to inspect fuel, supplies, and the rescue trace.',
  }
}
export function stopRescueProgram(state: RescueState): RescueState {
  return {
    ...state,
    running: false,
    program: state.program.slice(state.cursor),
    cursor: 0,
    message:
      'Execution stopped. Your position, inventory, and unexecuted moves are saved. Revise the remaining route.',
  }
}
export function stepRescueProgram(
  state: RescueState,
  board: RescueBoard,
  lastStage: boolean,
): RescueState {
  if (!state.running || state.stageComplete) return state
  const direction = state.program[state.cursor]
  if (!direction) return stopRescueProgram(state)
  const next = neighboringCell(state.position, direction, board.size)
  function blocked(message: string) {
    return { ...stopRescueProgram(state), message }
  }
  if (next === null || board.walls.includes(next))
    return blocked(
      'Route blocked by a canyon wall. No fuel was spent. Remove or replace the first remaining command.',
    )
  if (next === board.door && !state.key)
    return blocked(
      'The canyon gate needs its access key. Route through the key site first. No fuel was spent.',
    )
  if (next === board.relay && !state.relay && state.repair < 1)
    return blocked(
      'The relay bridge needs a repair kit. Retry this sector to repack if none remains. No fuel was spent.',
    )
  const cost = board.rough.includes(next) ? 2 : 1
  if (state.fuel < cost)
    return blocked(
      'Fuel is too low for the next move. Retry this sector and revise the loadout or route.',
    )
  const repairs = next === board.relay && !state.relay
  const relay = state.relay || repairs
  const key = state.key || next === board.key
  const waitingCrew = board.crew.includes(next) && !state.rescued.includes(next)
  const collected = waitingCrew && state.oxygen > 0
  const rescued = collected ? [...state.rescued, next] : state.rescued
  const stageComplete =
    next === board.base && rescued.length === board.crew.length && relay
  const lastCommand = state.cursor + 1 >= state.program.length
  return {
    ...state,
    position: next,
    fuel: state.fuel - cost,
    oxygen: state.oxygen - Number(collected),
    repair: state.repair - Number(repairs),
    relay,
    key,
    rescued,
    cursor: lastCommand || stageComplete ? 0 : state.cursor + 1,
    program: lastCommand || stageComplete ? [] : state.program,
    running: !lastCommand && !stageComplete,
    trail: [...state.trail, next],
    stageComplete,
    complete: stageComplete && lastStage,
    message: stageComplete
      ? 'The crew is home and the sector is secure.'
      : collected
        ? `Astronaut rescued. ${rescued.length} of ${board.crew.length} aboard. Remember the return to base.`
        : repairs
          ? 'Relay bridge repaired. One kit used; the bridge stays open.'
          : next === board.key && !state.key
            ? 'Access key recovered. The canyon gate now opens.'
            : waitingCrew
              ? 'This astronaut needs an oxygen crate. You have none left; repack and retry this sector.'
              : lastCommand
                ? 'Program complete. You can add another route from this position. The crew must return to base.'
                : `Move executed. ${state.fuel - cost} fuel remains.`,
  }
}

/** Finds a complete resource-aware route for authored-map validation. */
export function solveRescueBoard(board: RescueBoard): number[] | null {
  const maximumFuel = board.fuel + 8
  const queue = [
    {
      cell: board.base,
      mask: 0,
      key: false,
      relay: board.relay === null,
      cost: 0,
      path: [board.base],
    },
  ]
  const best = new Map<string, number>()
  const allCrew = (1 << board.crew.length) - 1
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost)
    const state = queue.shift()!
    const signature = `${state.cell}:${state.mask}:${state.key}:${state.relay}`
    if ((best.get(signature) ?? Infinity) <= state.cost) continue
    best.set(signature, state.cost)
    if (state.cell === board.base && state.mask === allCrew && state.relay)
      return state.path
    for (const { id } of EXPEDITION_DIRECTIONS) {
      const cell = neighboringCell(state.cell, id, board.size)
      if (
        cell === null ||
        board.walls.includes(cell) ||
        (cell === board.door && !state.key)
      )
        continue
      const cost = state.cost + (board.rough.includes(cell) ? 2 : 1)
      if (cost > maximumFuel) continue
      const crewIndex = board.crew.indexOf(cell)
      queue.push({
        cell,
        mask: crewIndex < 0 ? state.mask : state.mask | (1 << crewIndex),
        key: state.key || cell === board.key,
        relay: state.relay || cell === board.relay,
        cost,
        path: [...state.path, cell],
      })
    }
  }
  return null
}
