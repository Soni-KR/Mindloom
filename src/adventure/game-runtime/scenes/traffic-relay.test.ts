import { describe, expect, it } from 'vitest'
import type { Audience } from '../../audience-policy'
import type { AdventureScene, GameEntity, GameInput, GameState } from '../types'
import { relayScene, trafficScene } from './traffic-relay'

const idle: GameInput = { x: 0, y: 0, interact: false, secondary: false }
const dt = 1 / 60

// Mirrors the host's fixed-step ordering: move the actor, advance the active
// clock, then let the scene resolve its moving world and interaction edges.
function frame(
  scene: AdventureScene,
  state: GameState,
  audience: Audience,
  seed: number,
  input = idle,
) {
  if (state.phase !== 'playing') return []
  state.player.vx = input.x * state.player.speed
  state.player.vy = input.y * state.player.speed
  state.player.x += state.player.vx * dt
  state.player.y += state.player.vy * dt
  state.elapsed += dt
  return scene.update(state, input, dt, audience, seed)
}

function toward(state: GameState, target: { x: number; y: number }): GameInput {
  const dx = target.x - state.player.x
  const dy = target.y - state.player.y
  const length = Math.hypot(dx, dy)
  return {
    ...idle,
    x: length < 5 ? 0 : dx / length,
    y: length < 5 ? 0 : dy / length,
  }
}

function entities(state: GameState, kind: GameEntity['kind']) {
  return state.entities.filter((e) => e.kind === kind && e.active !== false)
}

function flyPatrol(state: GameState, audience: Audience, seed: number) {
  for (let tick = 0; tick < 60 * 180 && state.phase === 'playing'; tick++) {
    const carrying = entities(state, 'ship').find(
      (e) => e.id === state.data.carrying,
    )
    let target: { x: number; y: number }
    let interact = false
    if (carrying) {
      target = {
        west: { x: 66, y: 300 },
        north: { x: 480, y: 78 },
        east: { x: 894, y: 300 },
      }[carrying.data?.direction as 'west' | 'north' | 'east']
      interact =
        Math.hypot(target.x - state.player.x, target.y - state.player.y) < 65
    } else {
      const ship = entities(state, 'ship')
        .filter((e) => e.data?.eligible)
        .sort((a, b) => Number(b.data?.age) - Number(a.data?.age))[0]
      target = ship ?? { x: 480, y: 550 }
      interact =
        !!ship &&
        Math.hypot(ship.x - state.player.x, ship.y - state.player.y) < 70
    }
    frame(trafficScene, state, audience, seed, {
      ...toward(state, target),
      interact,
    })
  }
  return state
}

function driveCourier(state: GameState, audience: Audience, seed: number) {
  for (let tick = 0; tick < 60 * 180 && state.phase === 'playing'; tick++) {
    const next = entities(state, 'packet')
      .filter((e) => !e.data?.resolved && e.x >= state.player.x)
      .sort((a, b) => a.x - b.x)[0]
    const y = next ? (next.data?.same ? 178 : 422) : 300
    const difference = y - state.player.y
    frame(relayScene, state, audience, seed, {
      ...idle,
      y: Math.abs(difference) > 4 ? Math.sign(difference) : 0,
    })
  }
  return state
}

describe('Orbit Interceptor live patrol', () => {
  it('exposes only the visible clearance and nearest three permit labels in its phone scanner', () => {
    const state = trafficScene.create(1451, 'standard', 1)
    const template = entities(state, 'ship')[0]
    state.entities = [
      ...state.entities.filter((entity) => entity.kind !== 'ship'),
      ...[60, 120, 180, 240].map((offset, index) => ({
        ...template,
        id: `scanner-craft-${index}`,
        x: state.player.x + offset,
        y: state.player.y,
        data: {
          ...template.data,
          badges: 'both',
          quarantine: index === 0,
          direction: 'north',
          eligible: index !== 0,
        },
      })),
    ]
    const result = trafficScene.readout!(state)
    expect(result.title).toBe('Traffic scanner')
    expect(result.lines).toEqual([
      'CLEAR: ★ or ●★   HOLD: quarantine',
      'Right: ●★ · ↑ NORTH · QUARANTINE',
      'Right: ●★ · ↑ NORTH',
      'Right: ●★ · ↑ NORTH',
    ])
    const hiddenAnswersFlipped = JSON.parse(JSON.stringify(state)) as GameState
    for (const ship of entities(hiddenAnswersFlipped, 'ship'))
      ship.data!.eligible = !ship.data!.eligible
    expect(trafficScene.readout!(hiddenAnswersFlipped)).toEqual(result)
    expect(JSON.stringify(result)).not.toMatch(/eligible|true|false|correct/i)
  })

  it('generates reproducible moving convoys and retains them through a JSON save', () => {
    const first = trafficScene.create(1451, 'standard', 1)
    const other = trafficScene.create(1451, 'standard', 1)
    expect(first).toEqual(other)
    const startX = entities(first, 'ship')[0].x
    for (let i = 0; i < 120; i++) frame(trafficScene, first, 'standard', 1451)
    expect(entities(first, 'ship')[0].x).not.toBe(startX)
    const restored = JSON.parse(JSON.stringify(first)) as GameState
    expect(frame(trafficScene, restored, 'standard', 1451)).toEqual(
      frame(trafficScene, first, 'standard', 1451),
    )
    expect(restored).toEqual(first)
  })

  it('requires correct withholding and penalizes a real false alarm against an in-flight restricted craft', () => {
    const state = trafficScene.create(25, 'standard', 1)
    state.player.y = 550
    let restricted: GameEntity | undefined
    for (let tick = 0; tick < 60 * 12 && !restricted; tick++) {
      frame(trafficScene, state, 'standard', 25)
      restricted = entities(state, 'ship').find((e) => !e.data?.eligible)
    }
    expect(restricted).toBeDefined()
    expect(restricted?.data?.quarantine).toBe(true)
    state.player.x = restricted!.x + 45
    state.player.y = restricted!.y
    const before = state.health
    const effects = frame(trafficScene, state, 'standard', 25, {
      ...idle,
      interact: true,
    })
    expect(state.health).toBe(before - 1)
    expect(state.data.falseAlarms).toBe(1)
    expect(state.data.carrying).toBeNull()
    expect(effects.some((e) => e.type === 'hit')).toBe(true)

    const hold = trafficScene.create(25, 'standard', 0)
    hold.player.y = 550
    // Waiting allows restricted traffic to leave safely, but misses cleared
    // escorts. A no-input run is therefore never a successful patrol.
    for (let tick = 0; tick < 60 * 60 && hold.phase === 'playing'; tick++)
      frame(trafficScene, hold, 'standard', 25)
    expect(Number(hold.data.correctHolds)).toBeGreaterThan(0)
    expect(hold.data.falseAlarms).toBe(0)
    expect(hold.phase).toBe('failed')
    expect(hold.data.delivered).toBe(0)
  })

  it('cannot deliver to the wrong beacon or win by only attaching a tow', () => {
    const state = trafficScene.create(349, 'standard', 0)
    const ship = entities(state, 'ship')[0]
    state.player.x = ship.x + 45
    state.player.y = ship.y
    frame(trafficScene, state, 'standard', 349, { ...idle, interact: true })
    expect(state.data.carrying).toBe(ship.id)
    expect(state.data.delivered).toBe(0)
    for (let i = 0; i < 20; i++) frame(trafficScene, state, 'standard', 349)
    const wrong =
      ship.data?.direction === 'west' ? { x: 894, y: 300 } : { x: 66, y: 300 }
    state.player.x = wrong.x
    state.player.y = wrong.y
    frame(trafficScene, state, 'standard', 349, { ...idle, interact: true })
    expect(state.health).toBe(state.maxHealth - 1)
    expect(state.data.delivered).toBe(0)
    expect(state.phase).toBe('playing')
  })

  for (const audience of ['junior', 'standard'] as const) {
    for (let level = 0; level < (audience === 'junior' ? 2 : 3); level++) {
      it(`${audience} sector ${level + 1} is playable by chasing, towing and delivering every permitted craft`, () => {
        const state = flyPatrol(
          trafficScene.create(981, audience, level),
          audience,
          981,
        )
        expect(state.phase).toBe('won')
        expect(state.data.delivered).toBe(state.data.required)
        expect(state.data.correctHolds).toBe(
          Math.floor(Number(state.data.required) / 2),
        )
        expect(state.data.falseAlarms).toBe(0)
      })
    }
  }

  it('never advances a paused or finished patrol', () => {
    const state = trafficScene.create(981, 'standard', 1)
    state.phase = 'paused'
    const saved = JSON.stringify(state)
    expect(
      trafficScene.update(
        state,
        { ...idle, interact: true },
        60,
        'standard',
        981,
      ),
    ).toEqual([])
    expect(JSON.stringify(state)).toBe(saved)
  })
})

describe('Signal City scrolling courier', () => {
  it('repeats the incoming packet symbol strips for phones without exposing the comparison answer', () => {
    const state = relayScene.create(61, 'standard', 2)
    const packet = entities(state, 'packet')[0]
    packet.data = {
      ...packet.data,
      left: [0, 1, 2],
      right: [0, 1, 4],
      same: false,
    }
    const result = relayScene.readout!(state)
    expect(result).toEqual({
      title: 'Incoming packet · compare the strips',
      lines: ['Source: ◆ ● ▲', 'Received: ◆ ● ■'],
    })
    packet.data.same = true
    expect(relayScene.readout!(state)).toEqual(result)
    expect(JSON.stringify(result)).not.toMatch(
      /same|different|true|false|correct/i,
    )
    packet.data.resolved = true
    expect(relayScene.readout!(state)).toEqual({
      title: 'Packet scanner',
      lines: ['Waiting for the next packet.'],
    })
  })

  it('moves a seeded symbol stream instead of waiting for answer buttons', () => {
    const state = relayScene.create(61, 'standard', 2)
    expect(state).toEqual(relayScene.create(61, 'standard', 2))
    const initial = entities(state, 'packet')[0].x
    for (let i = 0; i < 60; i++) frame(relayScene, state, 'standard', 61)
    expect(entities(state, 'packet')[0].x).toBeLessThan(initial - 100)
    expect(relayScene.actions?.(state).map((action) => action.id)).toEqual([
      'pace',
    ])
  })

  it('resolves a moving gate once at the craft, lights a district on success and burns a fuse in the wrong lane', () => {
    const success = relayScene.create(44, 'standard', 0)
    const incoming = entities(success, 'packet')[0]
    incoming.x = success.player.x + 1
    success.player.y = incoming.data?.same ? 178 : 422
    const effects = frame(relayScene, success, 'standard', 44)
    expect(success.data.delivered).toBe(1)
    expect(
      entities(success, 'light').filter((e) => e.data?.powered),
    ).toHaveLength(1)
    expect(effects.some((e) => e.type === 'boost')).toBe(true)
    for (let i = 0; i < 10; i++) frame(relayScene, success, 'standard', 44)
    expect(success.data.delivered).toBe(1)
    const wrong = relayScene.create(44, 'standard', 0)
    const wrongPacket = entities(wrong, 'packet')[0]
    wrongPacket.x = wrong.player.x + 1
    wrong.player.y = wrongPacket.data?.same ? 422 : 178
    frame(relayScene, wrong, 'standard', 44)
    expect(wrong.data.delivered).toBe(0)
    expect(wrong.health).toBe(wrong.maxHealth - 1)
    expect(wrong.data.missed).toBe(1)
  })

  it('cruise pace changes real-time approach speed while preserving the packet comparison', () => {
    const fast = relayScene.create(4, 'standard', 1)
    const cruise = relayScene.create(4, 'standard', 1)
    frame(relayScene, cruise, 'standard', 4, { ...idle, command: 'pace' })
    frame(relayScene, fast, 'standard', 4)
    for (let i = 0; i < 120; i++) {
      frame(relayScene, fast, 'standard', 4)
      frame(relayScene, cruise, 'standard', 4)
    }
    const fastPacket = entities(fast, 'packet')[0]
    const slowPacket = entities(cruise, 'packet')[0]
    expect(slowPacket.x).toBeGreaterThan(fastPacket.x + 60)
    expect(slowPacket.data?.left).toEqual(fastPacket.data?.left)
    expect(slowPacket.data?.same).toBe(fastPacket.data?.same)
  })

  for (const audience of ['junior', 'standard'] as const) {
    for (let level = 0; level < (audience === 'junior' ? 2 : 3); level++) {
      it(`${audience} city stage ${level + 1} can be completed through continuous lane steering`, () => {
        const state = driveCourier(
          relayScene.create(661, audience, level),
          audience,
          661,
        )
        expect(state.phase).toBe('won')
        expect(state.data.delivered).toBe(state.data.target)
        expect(state.health).toBe(state.maxHealth)
        expect(state.energy).toBe(100)
      })
    }
  }

  it('fails without steering and resumes deterministically from a mid-stream save', () => {
    const state = relayScene.create(771, 'standard', 1)
    for (let i = 0; i < 120; i++) frame(relayScene, state, 'standard', 771)
    const restored = JSON.parse(JSON.stringify(state)) as GameState
    for (let i = 0; i < 60; i++) {
      frame(relayScene, state, 'standard', 771)
      frame(relayScene, restored, 'standard', 771)
    }
    expect(restored).toEqual(state)
    for (let i = 0; i < 60 * 45 && state.phase === 'playing'; i++)
      frame(relayScene, state, 'standard', 771)
    expect(state.phase).toBe('failed')
    expect(state.data.delivered).toBe(0)
    expect(state.health).toBe(0)
  })
})
