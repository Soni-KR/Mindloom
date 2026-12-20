import { describe, expect, it } from 'vitest'
import type { Audience } from '../../audience-policy'
import type { AdventureScene, GameEntity, GameState } from '../types'
import { stepGame } from '../engine'
import { islandsScene, vaultScene } from './islands-vault'

function interact(
  scene: AdventureScene,
  state: GameState,
  entity: GameEntity,
  audience: Audience = 'standard',
) {
  state.player.x = entity.x
  state.player.y = entity.y
  state.elapsed += 2
  return scene.update(
    state,
    { x: 0, y: 0, interact: true, secondary: false },
    1 / 60,
    audience,
    42,
  )
}
function command(
  scene: AdventureScene,
  state: GameState,
  action: string,
  audience: Audience = 'standard',
) {
  state.elapsed += 1 / 60
  return scene.update(
    state,
    { x: 0, y: 0, interact: false, secondary: false, command: action },
    1 / 60,
    audience,
    42,
  )
}
const entity = (state: GameState, id: string) =>
  state.entities.find((item) => item.id === id)!
const restored = (state: GameState): GameState =>
  JSON.parse(JSON.stringify(state)) as GameState

function travel(scene: AdventureScene, state: GameState, x: number, y: number) {
  for (let frame = 0; frame < 2400; frame++) {
    const dx = x - state.player.x,
      dy = y - state.player.y
    const length = Math.hypot(dx, dy)
    if (length < 7) {
      state.player.vx = 0
      state.player.vy = 0
      return
    }
    stepGame(
      scene,
      state,
      { x: dx / length, y: dy / length, interact: false, secondary: false },
      1 / 60,
      'standard',
      42,
    )
    if (state.phase !== 'playing')
      throw new Error(`Voyage stopped: ${state.message}`)
  }
  throw new Error(
    `Physical route blocked before ${x},${y}: ${state.player.x},${state.player.y}`,
  )
}

function pressE(scene: AdventureScene, state: GameState) {
  stepGame(
    scene,
    state,
    { x: 0, y: 0, interact: true, secondary: false },
    1 / 60,
    'standard',
    42,
  )
}

function solveVoyage(original: GameState, audience: Audience) {
  let state = original
  if (state.level === 0) {
    for (const crate of state.entities.filter(
      (item) => item.kind === 'crate',
    )) {
      interact(islandsScene, state, crate, audience)
    }
    const manifest = state.data.manifest as {
      station: number
      cargo: number
      delivered: boolean
    }[]
    for (const entry of manifest) {
      // The first delivery can change the two remaining orders. Read the actual
      // radio-updated manifest rather than assuming the initial route is valid.
      const cargo = state.data.cargo as number[]
      while (cargo[Number(state.data.selected)] !== entry.cargo)
        command(islandsScene, state, 'cycle-cargo', audience)
      interact(
        islandsScene,
        state,
        entity(state, `island-${entry.station}`),
        audience,
      )
      state = restored(state)
    }
  } else {
    for (const stop of state.data.order as number[]) {
      interact(islandsScene, state, entity(state, `island-${stop}`), audience)
      state = restored(state)
    }
  }
  expect(state.phase).toBe('playing')
  expect(state.data.returning).toBe(true)
  interact(islandsScene, state, entity(state, 'harbor'), audience)
  return state
}

function solveTransformations(original: GameState, audience: Audience) {
  let state = original
  for (const index of [0, 1, 2]) {
    const socket = entity(state, `socket-${index}`)
    const artifact = state.entities.find(
      (item) =>
        item.kind === 'artifact' && item.data?.glyph === socket.data?.glyph,
    )!
    interact(vaultScene, state, artifact, audience)
    while (artifact.data?.orientation !== socket.data?.orientation)
      command(vaultScene, state, 'rotate', audience)
    interact(vaultScene, state, socket, audience)
    state = restored(state)
  }
  expect(entity(state, 'gate-a').solid).toBe(false)
  expect(entity(state, 'gate-b').solid).toBe(false)
  expect(state.phase).toBe('playing')
  interact(vaultScene, state, entity(state, 'exit'), audience)
  return state
}

describe('Lighthouse Isles physical voyages', () => {
  it('allows a whole real-time cargo voyage around reefs and squalls using only steering, loading, cycling and docking', () => {
    const state = islandsScene.create(42, 'standard', 0)
    for (const crate of state.entities.filter(
      (item) => item.kind === 'crate',
    )) {
      travel(islandsScene, state, crate.x, crate.y)
      pressE(islandsScene, state)
    }
    const outerChannel = () => {
      if (state.player.y < 300) {
        travel(islandsScene, state, state.player.x, 60)
        travel(islandsScene, state, 1490, 60)
      } else if (state.player.x > 1200) {
        travel(islandsScene, state, 1490, state.player.y)
      } else travel(islandsScene, state, state.player.x, 950)
      travel(islandsScene, state, 1490, 950)
    }
    for (const entry of state.data.manifest as {
      station: number
      cargo: number
    }[]) {
      outerChannel()
      const dock = entity(state, `island-${entry.station}`)
      if (dock.y < 300) {
        travel(islandsScene, state, 1490, 60)
        travel(islandsScene, state, dock.x, 60)
      } else {
        travel(islandsScene, state, dock.x, 950)
      }
      travel(islandsScene, state, dock.x, dock.y)
      while (
        (state.data.cargo as number[])[Number(state.data.selected)] !==
        entry.cargo
      )
        command(islandsScene, state, 'cycle-cargo')
      pressE(islandsScene, state)
    }
    outerChannel()
    travel(islandsScene, state, 60, 950)
    travel(islandsScene, state, 60, 490)
    travel(islandsScene, state, 180, 490)
    pressE(islandsScene, state)
    expect(state.phase).toBe('won')
    expect(state.health).toBe(state.maxHealth)
    expect(state.data.departed).toBe(true)
  })
  it.each<Audience>(['junior', 'standard'])(
    'completes actual loading, radio rerouting, deliveries and homecoming for %s',
    (audience) => {
      const state = islandsScene.create(42, audience, 0)
      const expected = audience === 'junior' ? 3 : 4
      expect(
        state.entities.filter((item) => item.kind === 'crate'),
      ).toHaveLength(expected)
      const final = solveVoyage(state, audience)
      expect(final.phase).toBe('won')
      expect(final.data.radioSent).toBe(true)
      expect(final.data.cargo).toEqual([])
      expect(
        (final.data.manifest as { delivered: boolean }[]).every(
          (item) => item.delivered,
        ),
      ).toBe(true)
      expect(final.complete).toBe(false) // Only the runtime finishes a whole expedition.
    },
  )

  it('requires a boat to be physically beside crates and docks, and preserves cargo after a wrong delivery', () => {
    const state = islandsScene.create(11, 'standard', 0)
    const crate = state.entities.find((item) => item.kind === 'crate')!
    state.player = { ...state.player, x: 1500, y: 950 }
    islandsScene.update(
      state,
      { x: 0, y: 0, interact: true, secondary: false },
      1 / 60,
      'standard',
      11,
    )
    expect(state.data.cargo).toEqual([])
    interact(islandsScene, state, crate)
    const entry = (
      state.data.manifest as { station: number; cargo: number }[]
    ).find((item) => item.cargo !== crate.data?.cargo)!
    const health = state.health
    interact(islandsScene, state, entity(state, `island-${entry.station}`))
    expect(state.health).toBe(health - 1)
    expect(state.data.cargo).toEqual([crate.data?.cargo])
    expect(state.data.step).toBe(0)
  })

  it.each([1, 2])(
    'has a serializable ordered recovery/circuit objective at voyage %i',
    (level) => {
      const state = islandsScene.create(45, 'standard', level)
      const order = state.data.order as number[]
      interact(islandsScene, state, entity(state, `island-${order[1]}`))
      expect(state.data.step).toBe(0)
      expect(state.health).toBe(4)
      const final = solveVoyage(restored(state), 'standard')
      expect(final.phase).toBe('won')
      expect(final.data.step).toBe(level === 2 ? 5 : 4)
      expect(
        final.entities.filter(
          (item) => item.kind === 'beacon' && item.data?.lit,
        ),
      ).toHaveLength(level === 2 ? 5 : 4)
    },
  )

  it('fails a depleted blackout generator, keeps paused voyages still, and does not mutate a won voyage', () => {
    const state = islandsScene.create(2, 'standard', 2)
    state.data.departed = true
    state.energy = 0.001
    state.player.x = 400
    state.player.y = 950
    state.player.vx = 200
    islandsScene.update(
      state,
      { x: 1, y: 0, interact: false, secondary: false },
      1 / 60,
      'standard',
      2,
    )
    expect(state.phase).toBe('failed')
    state.phase = 'paused'
    const snapshot = JSON.stringify(state)
    command(islandsScene, state, 'recall-chart')
    // Elapsed is advanced by the test driver; the scene itself changes nothing.
    state.elapsed -= 1 / 60
    expect(JSON.stringify(state)).toBe(snapshot)
    const won = solveVoyage(islandsScene.create(9, 'junior', 0), 'junior')
    const wonSnapshot = JSON.stringify(won)
    islandsScene.update(
      won,
      { x: 0, y: 0, interact: true, secondary: true },
      1 / 60,
      'junior',
      9,
    )
    expect(JSON.stringify(won)).toBe(wonSnapshot)
  })
})

describe('Clockwork Temple carried rune puzzles', () => {
  it('can be completed by walking physical passages, carrying relics and crossing unlocked gates without teleporting', () => {
    const state = vaultScene.create(42, 'standard', 0)
    // The initial rightward route really collides with the first closed gate.
    for (let frame = 0; frame < 180; frame++)
      stepGame(
        vaultScene,
        state,
        { x: 1, y: 0, interact: false, secondary: false },
        1 / 60,
        'standard',
        42,
      )
    expect(state.player.x).toBeLessThan(550)
    for (let index = 0; index < 3; index++) {
      const socket = entity(state, `socket-${index}`)
      const artifact = state.entities.find(
        (item) =>
          item.kind === 'artifact' && item.data?.glyph === socket.data?.glyph,
      )!
      if (state.player.x > 550) {
        travel(vaultScene, state, 600, 510)
        travel(vaultScene, state, 480, 510)
      }
      travel(vaultScene, state, artifact.x, artifact.y)
      pressE(vaultScene, state)
      expect(state.data.held).toBe(artifact.id)
      while (artifact.data?.orientation !== socket.data?.orientation)
        command(vaultScene, state, 'rotate')
      if (socket.x > 550) {
        travel(vaultScene, state, 480, 510)
        travel(vaultScene, state, 600, 510)
      }
      travel(vaultScene, state, socket.x, socket.y)
      pressE(vaultScene, state)
      expect(socket.data?.locked).toBe(true)
    }
    travel(vaultScene, state, 1100, 510)
    travel(vaultScene, state, 1200, 510)
    travel(vaultScene, state, 1450, 500)
    pressE(vaultScene, state)
    expect(state.phase).toBe('won')
    expect(state.health).toBe(state.maxHealth)
  })
  it.each([0, 1])(
    'requires picking up and rotating actual relics to open both physical gates at chamber %i',
    (level) => {
      const state = vaultScene.create(24, 'standard', level)
      expect(entity(state, 'gate-a').solid).toBe(true)
      expect(entity(state, 'gate-b').solid).toBe(true)
      const final = solveTransformations(state, 'standard')
      expect(final.phase).toBe('won')
      expect(final.data.solved).toBe(3)
      expect(
        final.entities.filter(
          (item) => item.kind === 'socket' && item.data?.locked,
        ),
      ).toHaveLength(3)
    },
  )

  it('rejects incorrect rotations without losing the held relic and only opens the first gate after its own seal', () => {
    const state = vaultScene.create(77, 'junior', 0)
    const socket = entity(state, 'socket-0')
    const artifact = state.entities.find(
      (item) =>
        item.kind === 'artifact' && item.data?.glyph === socket.data?.glyph,
    )!
    interact(vaultScene, state, artifact, 'junior')
    expect(artifact.data?.orientation).not.toBe(socket.data?.orientation)
    interact(vaultScene, state, socket, 'junior')
    expect(state.health).toBe(6)
    expect(state.data.held).toBe(artifact.id)
    expect(socket.data?.artifactId).toBeNull()
    expect(entity(state, 'gate-a').solid).toBe(true)
    while (artifact.data?.orientation !== socket.data?.orientation)
      command(vaultScene, state, 'rotate', 'junior')
    interact(vaultScene, state, socket, 'junior')
    expect(state.data.held).toBeNull()
    expect(entity(state, 'gate-a').solid).toBe(false)
    expect(entity(state, 'gate-b').solid).toBe(true)
    expect(state.phase).toBe('playing')
  })

  it('restores a carried, rotated relic and fails only after the temple energy is actually exhausted', () => {
    let state = vaultScene.create(91, 'standard', 0)
    const socket = entity(state, 'socket-0')
    const artifact = state.entities.find(
      (item) =>
        item.kind === 'artifact' && item.data?.glyph === socket.data?.glyph,
    )!
    interact(vaultScene, state, artifact)
    command(vaultScene, state, 'rotate')
    const orientation = artifact.data?.orientation
    state = restored(state)
    expect(state.data.held).toBe(artifact.id)
    expect(entity(state, artifact.id).data?.orientation).toBe(orientation)
    while (
      entity(state, artifact.id).data?.orientation !== socket.data?.orientation
    )
      command(vaultScene, state, 'rotate')
    // Deliberately undo the correct turn and try the wrong placement repeatedly.
    command(vaultScene, state, 'rotate')
    for (let attempt = 0; attempt < 5; attempt++)
      interact(vaultScene, state, entity(state, 'socket-0'))
    expect(state.health).toBe(0)
    expect(state.phase).toBe('failed')
    expect(state.data.held).toBe(artifact.id)
    expect(entity(state, 'gate-a').solid).toBe(true)
  })

  it('ignores remote interaction and treats the four-seal arrangement as a reversible construction', () => {
    const state = vaultScene.create(3, 'standard', 2)
    state.player.x = 1450
    state.player.y = 900
    command(vaultScene, state, 'interact')
    expect(state.data.held).toBeNull()
    const artifact = entity(state, 'artifact-0')
    interact(vaultScene, state, artifact)
    interact(vaultScene, state, entity(state, 'socket-2'))
    expect(state.data.held).toBeNull()
    expect(entity(state, 'socket-2').data?.artifactId).toBe(artifact.id)
    interact(vaultScene, state, entity(state, 'socket-2'))
    expect(state.data.held).toBe(artifact.id)
    expect(entity(state, 'socket-2').data?.artifactId).toBeNull()
  })

  it.each([0, 1, 2, 3])(
    'generates one uniquely solvable four-seal constraint puzzle and validates the carried arrangement (seed %i)',
    (seed) => {
      let state = vaultScene.create(seed, 'standard', 2)
      const permutations: number[][] = []
      const permute = (values: number[], prefix: number[] = []) => {
        if (!values.length) {
          permutations.push(prefix)
          return
        }
        for (const value of values)
          permute(
            values.filter((item) => item !== value),
            [...prefix, value],
          )
      }
      permute([1, 2, 3, 4])
      const matches = permutations.filter(
        ([n, e, s, w]) =>
          n + s === 5 &&
          e === n + Number(state.data.eastDelta) &&
          w === s + Number(state.data.westDelta) &&
          n < s === state.data.northLess,
      )
      expect(matches).toHaveLength(1)
      for (let index = 0; index < 4; index++) {
        const socket = entity(state, `socket-${index}`)
        const artifact = state.entities.find(
          (item) =>
            item.kind === 'artifact' && item.data?.value === matches[0][index],
        )!
        interact(vaultScene, state, artifact)
        while (artifact.data?.orientation !== [2, 3, 0, 1][index])
          command(vaultScene, state, 'rotate')
        interact(vaultScene, state, socket)
        state = restored(state)
      }
      expect(entity(state, 'gate-b').solid).toBe(true)
      interact(vaultScene, state, entity(state, 'inscription'))
      expect(state.data.opened).toBe(true)
      expect(entity(state, 'gate-b').solid).toBe(false)
      interact(vaultScene, state, entity(state, 'exit'))
      expect(state.phase).toBe('won')
    },
  )
})
