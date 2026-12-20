import { describe, expect, it } from 'vitest'
import type { Audience } from '../../audience-policy'
import {
  createForestBoard,
  solveForestBoard,
} from '../../expedition-games/flexibility-expedition-mechanics'
import {
  createRescueBoard,
  solveRescueBoard,
} from '../../expedition-games/planning-expedition-mechanics'
import { EMPTY_INPUT, gameSnapshot, restoreGame, stepGame } from '../engine'
import type { AdventureScene, GameInput, GameState, Vec2 } from '../types'
import { distance } from '../types'
import { forestScene, rescueScene, terrainPoint } from './forest-rescue'

function tick(
  scene: AdventureScene,
  state: GameState,
  audience: Audience,
  seed: number,
  input: Partial<GameInput> = {},
) {
  return stepGame(
    scene,
    state,
    { ...EMPTY_INPUT, ...input },
    1 / 60,
    audience,
    seed,
  )
}

// Drive through the real acceleration/collision engine. No checkpoint or player
// position is injected when following an authored path.
function drive(
  scene: AdventureScene,
  state: GameState,
  audience: Audience,
  seed: number,
  target: Vec2,
) {
  for (let frame = 0; frame < 1200 && state.phase === 'playing'; frame++) {
    const dx = target.x - state.player.x
    const dy = target.y - state.player.y
    const length = Math.hypot(dx, dy)
    if (length < 2 && Math.hypot(state.player.vx, state.player.vy) < 8) return
    tick(scene, state, audience, seed, {
      x: dx / Math.max(35, length),
      y: dy / Math.max(35, length),
    })
  }
  if (state.phase === 'playing')
    expect(distance(state.player, target), state.message).toBeLessThan(4)
}

function pack(state: GameState, audience: Audience, seed: number) {
  for (const crate of state.entities.filter((item) =>
    item.id.startsWith('gear-'),
  )) {
    drive(rescueScene, state, audience, seed, crate)
    tick(rescueScene, state, audience, seed, { interact: true })
    expect(crate.active, crate.label).toBe(false)
  }
  const base = state.entities.find((item) => item.id === 'rescue-base')!
  drive(rescueScene, state, audience, seed, base)
}

describe.each<Audience>(['junior', 'standard'])(
  '%s continuous expedition maps',
  (audience) => {
    it('physically traverses every forest orientation, shifts both gate rules, and wins within the energy budget', () => {
      const levels = audience === 'junior' ? 2 : 3
      for (let seed = 0; seed < 8; seed++) {
        for (let level = 0; level < levels; level++) {
          const board = createForestBoard(audience, seed, level)
          const path = solveForestBoard(board)!
          expect(path).not.toBeNull()
          const state = forestScene.create(seed, audience, level)
          const shifts = new Set<string>()
          shifts.add(
            JSON.stringify(
              state.entities
                .filter((item) => item.kind === 'gate')
                .map((item) => item.solid),
            ),
          )
          for (const cell of path.slice(1)) {
            drive(forestScene, state, audience, seed, terrainPoint(cell))
            tick(forestScene, state, audience, seed, { interact: true })
            shifts.add(
              JSON.stringify(
                state.entities
                  .filter((item) => item.kind === 'gate')
                  .map((item) => item.solid),
              ),
            )
          }
          expect(state.phase, `${seed}:${level} ${state.message}`).toBe('won')
          expect(state.energy).toBeGreaterThan(0)
          expect(state.data.shifts).toBe(2)
          expect(shifts.size).toBeGreaterThanOrEqual(2)
          expect(state.complete).toBe(false)
        }
      }
    })

    it('physically rescues every authored sector with the required cargo, repairs and return journey', () => {
      const levels = audience === 'junior' ? 2 : 3
      for (let seed = 0; seed < 8; seed++) {
        for (let level = 0; level < levels; level++) {
          const board = createRescueBoard(audience, seed, level)
          const path = solveRescueBoard(board)!
          const state = rescueScene.create(seed, audience, level)
          pack(state, audience, seed)
          tick(rescueScene, state, audience, seed, { command: 'launch' })
          for (const cell of path.slice(1)) {
            drive(rescueScene, state, audience, seed, terrainPoint(cell))
            tick(rescueScene, state, audience, seed, { interact: true })
          }
          expect(state.phase, `${seed}:${level} ${state.message}`).toBe('won')
          expect(state.energy).toBeGreaterThan(0)
          expect(state.data.rescued).toHaveLength(board.crew.length)
          expect(state.data.relay).toBe(true)
          expect(state.complete).toBe(false)
        }
      }
    })
  },
)

describe('forest and rescue runtime consequences', () => {
  it('blocks physical movement against a locked gate without spending energy for the blocked part', () => {
    const seed = 0
    const state = forestScene.create(seed, 'standard', 0)
    const gate = state.entities.find(
      (item) => item.kind === 'gate' && item.solid,
    )!
    state.player.x = gate.x - gate.w / 2 - state.player.radius - 2
    state.player.y = gate.y
    state.data.last = { x: state.player.x, y: state.player.y }
    const before = state.energy
    for (let frame = 0; frame < 180; frame++)
      tick(forestScene, state, 'standard', seed, { x: 1 })
    expect(state.player.x).toBeLessThan(gate.x - gate.w / 2)
    expect(before - state.energy).toBeLessThan(1)
  })

  it('fails with an explicit retry state when either lantern energy or rover fuel is exhausted', () => {
    for (const scene of [forestScene, rescueScene]) {
      const state = scene.create(0, 'standard', 0)
      state.energy = 0
      tick(scene, state, 'standard', 0)
      expect(state.phase).toBe('failed')
      expect(state.message).toMatch(/retry/i)
      expect(state.complete).toBe(false)
    }
  })

  it('keeps oxygen and capacity meaningful and lets the player revise cargo before launch', () => {
    const state = rescueScene.create(0, 'standard', 1)
    const oxygen = state.entities.find((item) => item.data?.gear === 'oxygen')!
    drive(rescueScene, state, 'standard', 0, oxygen)
    tick(rescueScene, state, 'standard', 0, { interact: true })
    expect((state.data.loadout as { oxygen: number }).oxygen).toBe(1)
    tick(rescueScene, state, 'standard', 0, { secondary: true })
    expect((state.data.loadout as { oxygen: number }).oxygen).toBe(0)
    expect(oxygen.active).toBe(true)
    const crew = state.entities.find((item) => item.kind === 'crew')!
    state.player.x = crew.x
    state.player.y = crew.y
    state.data.last = { x: crew.x, y: crew.y }
    tick(rescueScene, state, 'standard', 0, { interact: true })
    expect(crew.active).toBe(true)
    expect(state.data.rescued).toEqual([])
    expect(state.message).toMatch(/oxygen/i)
  })

  it('runs a plotted route through actual acceleration and physical collision, rescues crew, then returns home', () => {
    const audience = 'standard'
    const seed = 3
    const board = createRescueBoard(audience, seed, 1)
    const state = rescueScene.create(seed, audience, 1)
    pack(state, audience, seed)
    tick(rescueScene, state, audience, seed, { command: 'plot-route' })
    const path = solveRescueBoard(board)!
    for (const cell of path.slice(1))
      tick(rescueScene, state, audience, seed, {
        pointer: { ...terrainPoint(cell), pressed: true },
      })
    expect(state.data.route).toEqual(path.slice(1))
    tick(rescueScene, state, audience, seed, { command: 'run-route' })
    const start = { x: state.player.x, y: state.player.y }
    tick(rescueScene, state, audience, seed)
    expect(distance(state.player, start)).toBeLessThan(6)
    for (let frame = 0; frame < 12000 && state.phase === 'playing'; frame++)
      tick(rescueScene, state, audience, seed)
    expect(state.phase, state.message).toBe('won')
    expect(state.data.rescued).toHaveLength(board.crew.length)
    expect(state.data.key).toBe(true)
    expect(state.data.relay).toBe(true)
  })

  it('serializes mid-route with coherent objectives and resumes paused without spending resources', () => {
    const state = rescueScene.create(2, 'standard', 1)
    pack(state, 'standard', 2)
    tick(rescueScene, state, 'standard', 2, { command: 'launch' })
    for (let frame = 0; frame < 30; frame++)
      tick(rescueScene, state, 'standard', 2, { y: 1 })
    const saved = gameSnapshot(state)
    const restored = restoreGame(
      rescueScene,
      JSON.parse(JSON.stringify(saved)),
      'standard',
      2,
    )!
    expect(restored).not.toBeNull()
    expect(restored.phase).toBe('paused')
    expect(restored.data).toEqual(saved.data)
    const fuel = restored.energy
    tick(rescueScene, restored, 'standard', 2, { x: 1, interact: true })
    expect(restored.energy).toBe(fuel)
    expect(restored.player.x).toBe(saved.player.x)
  })
})
