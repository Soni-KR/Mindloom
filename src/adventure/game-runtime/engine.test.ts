import { describe, expect, it } from 'vitest'
import {
  EMPTY_INPUT,
  enterSector,
  finishSector,
  gameSnapshot,
  movePlayer,
  restoreGame,
  restartSector,
  stepGame,
} from './engine'
import { createParticles, viewportFor } from './renderer'
import { ADVENTURE_SCENES } from './scenes'
import { baseState, type AdventureScene, type GameState } from './types'

const right = { ...EMPTY_INPUT, x: 1 }
const scene: AdventureScene = {
  domain: 'memory',
  title: 'Runtime test world',
  subtitle: '',
  accent: '#fff',
  biome: 0,
  controls: '',
  brief: [],
  camera: 'follow',
  create: (...args) => baseState('memory', args[2], 'explorer', 2000, 1600),
  update: (state, input) => {
    if (input.interact) state.score++
    return []
  },
  stats: () => [],
}
const create = () => scene.create(91, 'standard', 0)
function advance(state: GameState, x: number, y = 0, frames = 120) {
  for (let frame = 0; frame < frames; frame++)
    stepGame(scene, state, { ...EMPTY_INPUT, x, y }, 1 / 60, 'standard', 91)
}

describe('continuous adventure physics', () => {
  it('accelerates smoothly, coasts to rest and keeps diagonal speed normalized', () => {
    const straight = create(),
      diagonal = create()
    const origin = { ...straight.player }
    advance(straight, 1, 0, 1)
    expect(straight.player.vx).toBeGreaterThan(0)
    expect(straight.player.vx).toBeLessThan(straight.player.speed)
    advance(straight, 1, 0, 119)
    advance(diagonal, 1, 1)
    const straightDistance = straight.player.x - origin.x
    expect(
      Math.hypot(diagonal.player.x - origin.x, diagonal.player.y - origin.y),
    ).toBeCloseTo(straightDistance, 6)
    const releaseX = straight.player.x
    advance(straight, 0)
    expect(straight.player.x).toBeGreaterThan(releaseX)
    expect(Math.abs(straight.player.vx)).toBeLessThan(0.001)
  })

  it('slides along a wall without crossing its collider', () => {
    const state = create()
    state.player.x = 100
    state.player.y = 200
    state.entities.push({
      id: 'wall',
      kind: 'rock',
      x: 160,
      y: 400,
      w: 20,
      h: 800,
      solid: true,
    })
    advance(state, 1, 1)
    expect(state.player.x).toBeLessThanOrEqual(150 - state.player.radius)
    expect(state.player.y).toBeGreaterThan(450)
  })

  it('cannot tunnel through a thin gate at the highest supported speed', () => {
    const state = create()
    state.player.x = 60
    state.player.speed = state.player.vx = 1400
    state.entities.push({
      id: 'thin-gate',
      kind: 'gate',
      x: 120,
      y: 800,
      w: 2,
      h: 1600,
      solid: true,
    })
    movePlayer(state, right, 1 / 20)
    expect(state.player.x + state.player.radius).toBeLessThanOrEqual(119)
    expect(state.player.vx).toBe(0)
  })

  it('respects world bounds while allowing passage through inactive or open gates', () => {
    const state = create()
    state.player.x = state.width - 20
    advance(state, 1)
    expect(state.player.x).toBe(state.width - state.player.radius)
    state.player.x = 100
    state.entities = [
      {
        id: 'gate',
        kind: 'gate',
        x: 160,
        y: 800,
        w: 20,
        h: 1600,
        solid: true,
        active: false,
      },
    ]
    advance(state, 1, 0, 60)
    expect(state.player.x).toBeGreaterThan(200)
    state.entities[0].active = true
    state.entities[0].solid = false
    advance(state, -1, 0, 60)
    expect(state.player.x).toBeLessThan(160)
  })

  it('runs automatic routes through the same physical collisions', () => {
    const state = create()
    state.player.x = 100
    state.autoMove = { x: 1, y: 0 }
    state.entities.push({
      id: 'wall',
      kind: 'rock',
      x: 180,
      y: 800,
      w: 20,
      h: 1600,
      solid: true,
    })
    advance(state, -1)
    expect(state.player.x).toBeGreaterThan(100)
    expect(state.player.x + state.player.radius).toBeLessThanOrEqual(170)
  })

  it.each(['paused', 'won', 'failed', 'complete'] as const)(
    'freezes all simulation and interaction while %s',
    (phase) => {
      const state = create()
      state.phase = phase
      state.player.vx = 200
      const before = JSON.stringify(state)
      expect(
        stepGame(
          scene,
          state,
          { ...right, interact: true },
          10,
          'standard',
          91,
        ),
      ).toEqual([])
      expect(JSON.stringify(state)).toBe(before)
    },
  )

  it('caps long frame gaps and ignores invalid time increments', () => {
    const state = create()
    stepGame(scene, state, right, 10, 'standard', 91)
    expect(state.elapsed).toBeCloseTo(0.05)
    expect(state.player.x).toBeLessThan(172)
    stepGame(scene, state, EMPTY_INPUT, Number.NaN, 'standard', 91)
    stepGame(scene, state, EMPTY_INPUT, -1, 'standard', 91)
    expect(state.elapsed).toBeCloseTo(0.05)
  })

  it('ends a damaged run and only completes the final won sector', () => {
    const state = create()
    state.health = 0
    stepGame(scene, state, EMPTY_INPUT, 1 / 60, 'standard', 91)
    expect(state.phase).toBe('failed')
    expect(finishSector(state, 3)).toBe(false)
    state.phase = 'won'
    expect(finishSector(state, 3)).toBe(false)
    state.level = 2
    expect(finishSector(state, 3)).toBe(true)
    expect(state.phase).toBe('complete')
    expect(state.complete).toBe(true)
  })
})

describe('saved adventure state', () => {
  it('carries cleared-sector points and discards points from a restarted sector', () => {
    const first = enterSector(scene, 91, 'standard', 0)
    expect(first.score).toBe(0)
    first.score = 300
    const second = enterSector(scene, 91, 'standard', 1, first.score)
    expect(second.score).toBe(300)
    expect(second.sectorEntryScore).toBe(300)
    for (let attempt = 0; attempt < 3; attempt++) {
      second.score += 500
      const restarted = restartSector(scene, second, 'standard', 91)
      expect(restarted.level).toBe(1)
      expect(restarted.score).toBe(300)
      expect(restarted.sectorEntryScore).toBe(300)
      second.score = restarted.score
    }
    expect(second.score).toBe(300)
  })

  it('preserves a sector checkpoint through saves and supports older saves without one', () => {
    const state = enterSector(scene, 91, 'standard', 0, 250)
    state.score = 650
    const restored = restoreGame(scene, gameSnapshot(state), 'standard', 91)!
    expect(restartSector(scene, restored, 'standard', 91).score).toBe(250)
    delete restored.sectorEntryScore
    expect(restoreGame(scene, restored, 'standard', 91)).not.toBeNull()
    expect(restartSector(scene, restored, 'standard', 91).score).toBe(0)
  })

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid sector checkpoint %s',
    (value) => {
      const state = create()
      state.sectorEntryScore = value
      expect(restoreGame(scene, state, 'standard', 91)).toBeNull()
    },
  )

  it('snapshots a deep copy paused, clears held motion, and does not mutate the live run', () => {
    const state = create()
    advance(state, 1, 0, 20)
    state.autoMove = { x: 1, y: 0 }
    const saved = gameSnapshot(state)
    expect(saved.phase).toBe('paused')
    expect(saved.player.vx).toBe(0)
    expect(saved.autoMove).toBeNull()
    saved.player.x = 500
    expect(state.phase).toBe('playing')
    expect(state.player.vx).toBeGreaterThan(0)
    expect(state.player.x).not.toBe(500)
  })

  for (const world of Object.values(ADVENTURE_SCENES)) {
    it(`restores every authored ${world.domain} sector for both age experiences`, () => {
      for (const audience of ['junior', 'standard'] as const) {
        for (let level = 0; level < (audience === 'junior' ? 2 : 3); level++) {
          const state = world.create(91, audience, level)
          const restored = restoreGame(
            world,
            JSON.parse(JSON.stringify(state)),
            audience,
            91,
          )
          expect(restored, `${audience} sector ${level}`).not.toBeNull()
          expect(restored?.phase).toBe('paused')
          expect(restored?.data).toEqual(state.data)
        }
      }
    })
  }

  it.each([
    [
      'another world',
      (state: GameState) => {
        state.domain = 'planning'
      },
    ],
    [
      'unsupported age sector',
      (state: GameState) => {
        state.level = 2
      },
    ],
    [
      'negative speed',
      (state: GameState) => {
        state.player.speed = -3
      },
    ],
    [
      'outside the world',
      (state: GameState) => {
        state.player.x = -5
      },
    ],
    [
      'invalid numeric state',
      (state: GameState) => {
        state.elapsed = Number.NaN
      },
    ],
    [
      'invalid completion flag',
      (state: GameState) => {
        state.complete = true
      },
    ],
    [
      'non-numeric nested payload',
      (state: GameState) => {
        state.data = { route: [Number.POSITIVE_INFINITY] }
      },
    ],
    [
      'cyclic payload',
      (state: GameState) => {
        state.data.loop = state.data
      },
    ],
    [
      'invalid collider',
      (state: GameState) => {
        state.entities = [
          { id: 'bad', kind: 'rock', x: 100, y: 100, w: -10, h: 20 },
        ]
      },
    ],
    [
      'duplicate objects',
      (state: GameState) => {
        state.entities = [
          { id: 'same', kind: 'rock', x: 100, y: 100, w: 10, h: 20 },
          { id: 'same', kind: 'rock', x: 200, y: 200, w: 10, h: 20 },
        ]
      },
    ],
  ])('rejects %s instead of crashing a resumed scene', (_, corrupt) => {
    const state = create()
    corrupt(state)
    expect(restoreGame(scene, state, 'junior', 91)).toBeNull()
  })

  it('rejects malformed members in authored numeric arrays', () => {
    const world = ADVENTURE_SCENES.memory
    const state = world.create(91, 'standard', 0)
    ;(state.data.order as unknown[])[0] = 'broken index'
    expect(restoreGame(world, state, 'standard', 91)).toBeNull()
  })
})

describe('game camera and effects', () => {
  it('centers the whole fixed arena with even letterboxing', () => {
    const state = create()
    state.width = 960
    state.height = 600
    const view = viewportFor(state, { ...scene, camera: 'fixed' }, 400, 600)
    expect(view.zoom).toBeCloseTo(400 / 960)
    expect(view.x).toBeCloseTo(0)
    expect((state.height / 2 - view.y) * view.zoom).toBeCloseTo(300)
  })

  it('follows smoothly, clamps to the edges and recenters on a resize', () => {
    const state = create()
    const before = viewportFor(state, scene, 1000, 600)
    state.player.x = 1800
    const target = viewportFor(state, scene, 1000, 600)
    const eased = viewportFor(state, scene, 1000, 600, before)
    expect(eased.x).toBeGreaterThan(before.x)
    expect(eased.x).toBeLessThan(target.x)
    expect(target.x).toBe(state.width - 1000)
    expect(viewportFor(state, scene, 900, 500, before)).toEqual(
      viewportFor(state, scene, 900, 500),
    )
  })

  it('centers follow worlds smaller than the viewport', () => {
    const state = create()
    state.width = 500
    state.height = 300
    const view = viewportFor(state, scene, 1000, 600)
    expect((state.width / 2 - view.x) * view.zoom).toBe(500)
    expect((state.height / 2 - view.y) * view.zoom).toBe(300)
  })

  it('keeps event feedback while suppressing particle bursts for reduced motion', () => {
    const event = { x: 1, y: 2, type: 'collect' as const, text: 'Cargo loaded' }
    expect(createParticles(event, false)).toHaveLength(15)
    expect(createParticles(event, true)).toEqual([
      expect.objectContaining({ text: 'Cargo loaded' }),
    ])
  })
})
