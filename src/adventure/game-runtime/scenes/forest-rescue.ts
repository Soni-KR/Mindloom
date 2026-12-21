import { settings } from '../challenge'
import {
  createForestBoard,
  forestGateOpen,
  forestRuleLabel,
  type ForestBoard,
} from '../../expedition-games/flexibility-expedition-mechanics'
import {
  createRescueBoard,
  type RescueBoard,
  type RescueLoadout,
} from '../../expedition-games/planning-expedition-mechanics'
import {
  baseState,
  changed,
  distance,
  effect,
  nearest,
  type AdventureScene,
  type GameEffect,
  type GameEntity,
  type GameState,
  type Vec2,
} from '../types'

// Both scenes share authored, solver-verified topology, but play in continuous
// world coordinates. The perimeter matters: walking around a board is not a route.
export const TERRAIN_TILE = 224
const ORIGIN = { x: 240, y: 120 }
const WORLD = { width: 1600, height: 1400 }
export function terrainPoint(cell: number): Vec2 {
  return {
    x: ORIGIN.x + ((cell % 5) + 0.5) * TERRAIN_TILE,
    y: ORIGIN.y + (Math.floor(cell / 5) + 0.5) * TERRAIN_TILE,
  }
}
function terrainCell(point: Vec2): number | null {
  const col = Math.floor((point.x - ORIGIN.x) / TERRAIN_TILE)
  const row = Math.floor((point.y - ORIGIN.y) / TERRAIN_TILE)
  return col < 0 || col > 4 || row < 0 || row > 4 ? null : row * 5 + col
}
function entity(
  id: string,
  kind: GameEntity['kind'],
  point: Vec2,
  size: number,
  extra: Partial<GameEntity> = {},
): GameEntity {
  return { id, kind, ...point, w: size, h: size, active: true, ...extra }
}
function perimeter(kind: 'tree' | 'rock'): GameEntity[] {
  const center = {
    x: ORIGIN.x + TERRAIN_TILE * 2.5,
    y: ORIGIN.y + TERRAIN_TILE * 2.5,
  }
  return [
    entity('edge-north', kind, { x: center.x, y: ORIGIN.y - 90 }, 180, {
      w: TERRAIN_TILE * 5 + 360,
      solid: true,
    }),
    entity(
      'edge-south',
      kind,
      { x: center.x, y: ORIGIN.y + TERRAIN_TILE * 5 + 90 },
      180,
      { w: TERRAIN_TILE * 5 + 360, solid: true },
    ),
    entity('edge-west', kind, { x: ORIGIN.x - 90, y: center.y }, 180, {
      h: TERRAIN_TILE * 5,
      solid: true,
    }),
    entity(
      'edge-east',
      kind,
      { x: ORIGIN.x + TERRAIN_TILE * 5 + 90, y: center.y },
      180,
      { h: TERRAIN_TILE * 5, solid: true },
    ),
  ]
}
function moved(state: GameState, last: Vec2) {
  const amount = distance(state.player, last)
  last.x = state.player.x
  last.y = state.player.y
  return amount
}
function drawTerrain(
  ctx: CanvasRenderingContext2D,
  cells: number[],
  color: string,
) {
  ctx.save()
  ctx.fillStyle = color
  for (const cell of cells) {
    const point = terrainPoint(cell)
    ctx.beginPath()
    ctx.roundRect(
      point.x - TERRAIN_TILE / 2 + 8,
      point.y - TERRAIN_TILE / 2 + 8,
      TERRAIN_TILE - 16,
      TERRAIN_TILE - 16,
      20,
    )
    ctx.fill()
  }
  ctx.restore()
}

interface ForestData {
  board: ForestBoard
  collected: number
  last: Vec2
  initialEnergy: number
  shifts: number
}
function forestData(state: GameState) {
  return state.data as unknown as ForestData
}
function updateForestGates(state: GameState, data: ForestData) {
  const rule = data.board.rules[Math.min(data.collected, 2)]!
  for (const gate of data.board.gates) {
    const model = state.entities.find(
      (item) => item.id === `forest-gate-${gate.cell}`,
    )!
    const open = forestGateOpen(gate, rule)
    model.solid = !open
    model.color = open ? '#7ce5b4' : '#e3aa54'
    model.label = `${gate.color} ${gate.shape} · ${open ? 'OPEN' : 'LOCKED'}`
    model.data = { open, shape: gate.shape, feature: gate.color }
  }
}
function forestObjective(state: GameState, data: ForestData) {
  state.objective =
    data.collected < 3
      ? `Find rune ${data.collected + 1}/3 · gates follow ${forestRuleLabel(data.board.rules[Math.min(data.collected, 2)]!)}`
      : 'All runes linked. Return their light to the grove exit.'
}
export const forestScene: AdventureScene = {
  domain: 'flexibility',
  title: 'The Shifting Canopy',
  subtitle: 'A living forest changes its paths as you restore the runes.',
  accent: '#84dea7',
  biome: 2,
  camera: 'follow',
  controls:
    'Move with WASD / arrows or the touch stick. E / Space links a nearby rune. Read the gate rule after each shift.',
  brief: [
    'Explore the grove and collect runes 1, 2 and 3 in order. Then reach the glowing exit.',
    'Each rune changes which gate feature matters. Gates that opened for a color may close when the rule changes to a shape.',
    'Walking spends energy; tangled ground costs twice as much. Blocked movement costs nothing. Plan a route before you commit.',
  ],
  create(seed, audience, level) {
    const board = createForestBoard(audience, seed, level)
    const state = baseState(
      'flexibility',
      level,
      'explorer',
      WORLD.width,
      WORLD.height,
    )
    const start = terrainPoint(board.start)
    state.player = { ...state.player, ...start, speed: 250, radius: 19 }
    state.energy = board.energy * 10 + 8
    const data: ForestData = {
      board,
      collected: 0,
      last: { ...start },
      initialEnergy: state.energy,
      shifts: 0,
    }
    state.data = data as unknown as Record<string, unknown>
    state.entities = perimeter('tree')
    for (let cell = 0; cell < 25; cell++) {
      if (!board.walkable.includes(cell))
        state.entities.push(
          entity(
            `forest-wall-${cell}`,
            'tree',
            terrainPoint(cell),
            TERRAIN_TILE,
            { solid: true, color: '#203d35' },
          ),
        )
    }
    for (const [index, cell] of board.runes.entries())
      state.entities.push(
        entity(`rune-${index}`, 'rune', terrainPoint(cell), 58, {
          interactive: true,
          label: `Rune ${index + 1}`,
          color: ['#8ce4b7', '#f2d482', '#c6adff'][index],
          data: { order: index },
        }),
      )
    for (const gate of board.gates)
      state.entities.push(
        entity(
          `forest-gate-${gate.cell}`,
          'gate',
          terrainPoint(gate.cell),
          TERRAIN_TILE,
          { solid: true, label: `${gate.color} ${gate.shape}` },
        ),
      )
    state.entities.push(
      entity('forest-exit', 'portal', terrainPoint(board.exit), 90, {
        interactive: true,
        label: 'Grove exit',
        color: '#92ecb7',
      }),
    )
    updateForestGates(state, data)
    forestObjective(state, data)
    state.message =
      'The forest is awake. Follow the numbered runes, and watch the gate rule.'
    return state
  },
  update(state, input) {
    if (state.phase !== 'playing') return []
    const data = forestData(state)
    const effects: GameEffect[] = []
    const amount = moved(state, data.last)
    const cell = terrainCell(state.player)
    state.energy = Math.max(
      0,
      state.energy -
        (amount / TERRAIN_TILE) *
          settings(state).cost *
          10 *
          (cell !== null && data.board.rough.includes(cell) ? 2 : 1),
    )
    if (input.interact) {
      const target = nearest(state, undefined, 105)
      if (target?.kind === 'rune') {
        const order = Number(target.data?.order)
        if (order !== data.collected) {
          if (state.metrics) state.metrics.errors++
          changed(
            state,
            `This rune is still sleeping. Link rune ${data.collected + 1} first.`,
          )
        } else {
          target.active = false
          data.collected++
          state.score += 100
          effects.push(
            effect(target, 'collect', `Rune ${data.collected}`, target.color),
          )
          if (data.collected < 3) {
            data.shifts++
            updateForestGates(state, data)
            effects.push(
              effect(state.player, 'switch', 'THE CANOPY SHIFTS', '#f5d895'),
            )
            changed(
              state,
              `The canopy shifted. Follow ${forestRuleLabel(data.board.rules[data.collected]!)} now. Earlier gate rules no longer apply.`,
            )
          } else
            changed(
              state,
              'The last rune is linked. Find the glowing grove exit.',
            )
        }
      } else if (target?.id === 'forest-exit' && data.collected < 3)
        changed(
          state,
          `The exit needs all three runes. Rune ${data.collected + 1} is next.`,
        )
      else if (!target)
        changed(
          state,
          'Move closer to a numbered rune to link it. Check the current rule before crossing a gate.',
        )
    }
    const exit = terrainPoint(data.board.exit)
    if (data.collected === 3 && distance(state.player, exit) < 64) {
      state.phase = 'won'
      state.score += Math.round(state.energy)
      changed(
        state,
        'The grove is restored. You adapted to both canopy shifts and brought the light home.',
      )
      effects.push(effect(exit, 'success', 'GROVE RESTORED', '#a7f1c6'))
    } else if (state.energy <= 0) {
      state.phase = 'failed'
      changed(
        state,
        'Your lantern ran out of energy. Retry this grove and choose a shorter route through the changing gates.',
      )
      effects.push(effect(state.player, 'hit', 'LANTERN EMPTY'))
    }
    forestObjective(state, data)
    return effects
  },
  stats(state) {
    const data = forestData(state)
    return [
      { label: 'Runes', value: `${data.collected}/3` },
      { label: 'Lantern', value: `${Math.ceil(state.energy)}` },
      {
        label: 'Gate rule',
        value: forestRuleLabel(data.board.rules[Math.min(data.collected, 2)]!),
      },
    ]
  },
  draw(ctx, state, time) {
    const data = forestData(state)
    drawTerrain(ctx, data.board.rough, '#b6994933')
    const next = state.entities.find(
      (item) => item.id === `rune-${data.collected}`,
    )
    if (state.tier !== 'stretch' && next && next.active !== false) {
      ctx.save()
      ctx.strokeStyle = '#a7efb799'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(next.x, next.y, 55 + Math.sin(time * 2) * 5, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  },
}

interface RescueData {
  board: RescueBoard
  last: Vec2
  loadout: RescueLoadout
  cargoOrder: (keyof RescueLoadout)[]
  launched: boolean
  key: boolean
  relay: boolean
  rescued: number[]
  route: number[]
  planning: boolean
  auto: boolean
  axis: string
}
function rescueData(state: GameState) {
  return state.data as unknown as RescueData
}
function cargoMass(data: RescueData) {
  return (
    data.loadout.oxygen + data.loadout.repair * 2 + data.loadout.battery * 2
  )
}
function gearLabel(kind: keyof RescueLoadout) {
  return kind === 'oxygen'
    ? 'oxygen tank'
    : kind === 'repair'
      ? 'repair kit'
      : 'fuel battery'
}
function rescueObjective(state: GameState, data: RescueData) {
  state.objective = !data.launched
    ? `Pack cargo at base · ${data.board.crew.length} crew awaiting rescue · capacity ${cargoMass(data)}/${data.board.capacity}`
    : data.rescued.length === data.board.crew.length && data.relay
      ? 'Everyone is aboard. Return the rover to base.'
      : `Rescue crew ${data.rescued.length}/${data.board.crew.length}${data.board.relay !== null && !data.relay ? ' · restore the relay bridge' : ''}`
}
function launch(state: GameState, data: RescueData) {
  if (data.launched) return
  data.launched = true
  data.planning = false
  for (const item of state.entities)
    if (item.id.startsWith('gear-')) item.active = false
  changed(
    state,
    'Rover launched. Cargo is locked. Bring the crew home and preserve enough fuel for the return journey.',
  )
}
function interactRover(
  state: GameState,
  data: RescueData,
  target: GameEntity,
  effects: GameEffect[],
  automatic = false,
) {
  if (target.id.startsWith('gear-') && !data.launched) {
    const kind = target.data?.gear as keyof RescueLoadout
    const mass = kind === 'oxygen' ? 1 : 2
    if (cargoMass(data) + mass > data.board.capacity) {
      changed(
        state,
        'Cargo bay full. Press Q at base to unload the last crate, then choose what the rescue needs.',
      )
      return
    }
    data.loadout[kind]++
    data.cargoOrder.push(kind)
    if (kind === 'battery') state.energy += 80
    target.active = false
    state.score += 10
    changed(
      state,
      `${gearLabel(kind)} loaded. ${cargoMass(data)}/${data.board.capacity} cargo mass. Press Q to unload the last crate.`,
    )
    effects.push(
      effect(target, 'collect', gearLabel(kind).toUpperCase(), '#e9b775'),
    )
  } else if (target.id === 'rescue-key' && !data.key) {
    data.key = true
    target.active = false
    const gate = state.entities.find((item) => item.id === 'rescue-door')
    if (gate) {
      gate.solid = false
      gate.color = '#9ee0cb'
      gate.label = 'Access gate · OPEN'
      gate.data = { open: true }
    }
    changed(state, 'Access key secured. The canyon gate is open.')
    effects.push(effect(target, 'switch', 'GATE UNLOCKED', '#a6ebcf'))
  } else if (target.id === 'rescue-relay' && !data.relay) {
    if (data.loadout.repair < 1) {
      if (!automatic)
        changed(
          state,
          'The relay needs a repair kit. Retry the sector to revise your cargo if you launched without one.',
        )
      return
    }
    data.loadout.repair--
    data.relay = true
    target.solid = false
    target.color = '#a7ecd0'
    target.label = 'Relay bridge · RESTORED'
    target.data = { repaired: true }
    state.score += 150
    changed(
      state,
      'Relay bridge restored. The repair kit was consumed; the bridge remains open.',
    )
    effects.push(effect(target, 'switch', 'BRIDGE RESTORED', '#acebd6'))
  } else if (target.kind === 'crew' && target.active !== false) {
    if (data.loadout.oxygen < 1) {
      const message =
        'No oxygen tank remains for this astronaut. Retry the sector and pack one tank for each crew member.'
      if (state.message !== message) changed(state, message)
      return
    }
    data.loadout.oxygen--
    data.rescued.push(Number(target.data?.cell))
    target.active = false
    state.score += 200
    changed(
      state,
      `Astronaut aboard · ${data.rescued.length}/${data.board.crew.length} rescued. Save enough fuel to return to base.`,
    )
    effects.push(effect(target, 'collect', 'CREW RESCUED', '#dfd6b3'))
  } else if (target.id === 'rescue-base' && !data.launched && !automatic)
    launch(state, data)
}
function appendWaypoint(state: GameState, data: RescueData, cell: number) {
  const previous = data.route.at(-1) ?? terrainCell(state.player)
  if (previous === null || previous === undefined) return
  const difference = Math.abs(previous - cell)
  const adjacent =
    difference === 5 ||
    (difference === 1 && Math.floor(previous / 5) === Math.floor(cell / 5))
  if (!adjacent || data.board.walls.includes(cell)) {
    changed(
      state,
      'Plot one neighboring ground tile at a time. Canyon walls cannot be part of the rover route.',
    )
    return
  }
  if (data.route.length >= 60) {
    changed(
      state,
      'The route holds 60 waypoints. Run or clear it before adding more.',
    )
    return
  }
  data.route.push(cell)
  changed(
    state,
    `${data.route.length} route waypoints plotted. Run the route to watch the rover execute it.`,
  )
}
function setRoverAuto(state: GameState, data: RescueData) {
  if (data.planning) {
    state.autoMove = { x: 0, y: 0 }
    return
  }
  if (!data.auto) {
    state.autoMove = null
    return
  }
  let target = data.route[0]
  if (target === undefined) {
    data.auto = false
    state.autoMove = null
    changed(state, 'Route complete. Add another route or take manual control.')
    return
  }
  const point = terrainPoint(target)
  if (distance(state.player, point) < 12) {
    data.route.shift()
    changed(state)
    target = data.route[0]
    if (target === undefined) {
      data.auto = false
      state.autoMove = null
      return
    }
  }
  const next = terrainPoint(target)
  const gateBlocked = data.board.door === target && !data.key
  const relayBlocked =
    data.board.relay === target && !data.relay && data.loadout.repair < 1
  if (gateBlocked || relayBlocked) {
    data.auto = false
    state.autoMove = null
    changed(
      state,
      gateBlocked
        ? 'Route stopped: collect the access key before this gate. Clear or revise the route.'
        : 'Route stopped: the relay needs a repair kit. Retry to repack if needed.',
    )
    return
  }
  const dx = next.x - state.player.x
  const dy = next.y - state.player.y
  const length = Math.hypot(dx, dy)
  state.autoMove = { x: dx / Math.max(1, length), y: dy / Math.max(1, length) }
}
export const rescueScene: AdventureScene = {
  domain: 'planning',
  title: 'Mars: Last Rescue Window',
  subtitle: 'A rover, a finite cargo bay, and a crew counting on your return.',
  accent: '#efa577',
  biome: 5,
  camera: 'follow',
  controls:
    'Drive with WASD / arrows or the touch stick. E / Space loads cargo and rescues crew. Q unloads at base or stops autopilot. Plot route lets you mark neighboring world tiles.',
  brief: [
    'Load physical crates at base: an oxygen tank serves one astronaut, a battery adds 80 fuel, and a repair kit restores a relay.',
    'Cargo mass is limited. Launch locks the loadout. Canyon rocks block movement and rough ground doubles fuel use.',
    'Drive yourself or plot neighboring route tiles and run autopilot. Secure access keys, restore the relay, rescue every astronaut, then return to base.',
  ],
  create(seed, audience, level) {
    const board = createRescueBoard(audience, seed, level)
    const state = baseState(
      'planning',
      level,
      'rover',
      WORLD.width,
      WORLD.height,
    )
    const base = terrainPoint(board.base)
    state.player = { ...state.player, ...base, speed: 235, radius: 22 }
    state.energy = board.fuel * 10 + 10
    const data: RescueData = {
      board,
      last: { ...base },
      loadout: { oxygen: 0, repair: 0, battery: 0 },
      cargoOrder: [],
      launched: false,
      key: false,
      relay: board.relay === null,
      rescued: [],
      route: [],
      planning: false,
      auto: false,
      axis: '0:0',
    }
    state.data = data as unknown as Record<string, unknown>
    state.entities = perimeter('rock')
    for (const cell of board.walls)
      state.entities.push(
        entity(`canyon-${cell}`, 'rock', terrainPoint(cell), TERRAIN_TILE, {
          solid: true,
          color: '#865442',
        }),
      )
    state.entities.push(
      entity('rescue-base', 'base', base, 120, {
        interactive: true,
        label: 'Rover base',
        color: '#d0d7d4',
      }),
    )
    const gear: (keyof RescueLoadout)[] = [
      ...Array.from({ length: board.crew.length }, () => 'oxygen' as const),
      'battery',
      ...(board.relay === null ? [] : ['repair' as const]),
    ]
    const offsets = [
      { x: -65, y: -65 },
      { x: 65, y: -65 },
      { x: -65, y: 65 },
      { x: 65, y: 65 },
      { x: 0, y: 82 },
    ]
    gear.forEach((kind, index) => {
      const offset = offsets[index]!
      state.entities.push(
        entity(
          `gear-${index}`,
          'crate',
          { x: base.x + offset.x, y: base.y + offset.y },
          38,
          {
            interactive: true,
            label: gearLabel(kind),
            color:
              kind === 'oxygen'
                ? '#b4d9f1'
                : kind === 'battery'
                  ? '#f3ce75'
                  : '#b6dda5',
            data: { gear: kind },
          },
        ),
      )
    })
    for (const [index, cell] of board.crew.entries())
      state.entities.push(
        entity(`crew-${cell}`, 'crew', terrainPoint(cell), 48, {
          interactive: true,
          label: `Astronaut ${index + 1}`,
          data: { cell },
        }),
      )
    if (board.key !== null)
      state.entities.push(
        entity('rescue-key', 'artifact', terrainPoint(board.key), 46, {
          interactive: true,
          label: 'Access key',
          color: '#f6d477',
        }),
      )
    if (board.door !== null)
      state.entities.push(
        entity('rescue-door', 'gate', terrainPoint(board.door), TERRAIN_TILE, {
          solid: true,
          label: 'Canyon gate · LOCKED',
          color: '#c17c62',
          data: { open: false },
        }),
      )
    if (board.relay !== null)
      state.entities.push(
        entity('rescue-relay', 'relay', terrainPoint(board.relay), 100, {
          interactive: true,
          label: 'Damaged relay bridge',
          color: '#e7a67e',
        }),
      )
    state.message =
      'Walk up to the supply crates and press E to load them. Review your cargo before launching.'
    rescueObjective(state, data)
    return state
  },
  update(state, input) {
    if (state.phase !== 'playing') return []
    const data = rescueData(state)
    const effects: GameEffect[] = []
    const base = terrainPoint(data.board.base)
    const amount = moved(state, data.last)
    if (!data.launched && distance(state.player, base) > 200)
      launch(state, data)
    if (data.launched) {
      const cell = terrainCell(state.player)
      state.energy = Math.max(
        0,
        state.energy -
          (amount / TERRAIN_TILE) *
            (state.tier === 'steady' ? 0.9 : settings(state).cost) *
            10 *
            (cell !== null && data.board.rough.includes(cell) ? 2 : 1),
      )
    }
    if (input.command === 'launch') launch(state, data)
    if (input.command === 'plot-route') {
      data.planning = !data.planning
      data.auto = false
      state.player.vx = 0
      state.player.vy = 0
      changed(
        state,
        data.planning
          ? 'Route plotting: click neighboring ground tiles, or tap a direction once per waypoint. Run route when ready.'
          : 'Manual control restored. Your plotted route is saved.',
      )
    }
    if (input.command === 'clear-route') {
      data.route = []
      data.auto = false
      changed(
        state,
        'Route cleared. Plot a new plan from the rover’s current position.',
      )
    }
    if (input.command === 'run-route' && data.route.length) {
      launch(state, data)
      data.auto = true
      data.planning = false
      const current = terrainCell(state.player)
      if (
        current !== null &&
        distance(state.player, terrainPoint(current)) > 12
      )
        data.route.unshift(current)
      changed(
        state,
        'Autopilot running. The rover follows your plotted route; press Q to stop and revise.',
      )
      effects.push(effect(state.player, 'boost', 'AUTOPILOT'))
    }
    if (input.secondary) {
      if (data.auto || data.planning) {
        data.auto = false
        data.planning = false
        state.autoMove = null
        changed(
          state,
          'Autopilot stopped. Manual control restored; remaining waypoints stay saved.',
        )
      } else if (!data.launched && data.cargoOrder.length) {
        const kind = data.cargoOrder.pop()!
        data.loadout[kind]--
        if (kind === 'battery') state.energy -= 80
        const crate = state.entities.find(
          (item) =>
            item.id.startsWith('gear-') &&
            item.data?.gear === kind &&
            item.active === false,
        )
        if (crate) crate.active = true
        changed(
          state,
          `${gearLabel(kind)} unloaded. Choose the cargo your rescue plan needs.`,
        )
      }
    }
    if (data.planning) {
      const axis = `${Math.sign(input.x)}:${Math.sign(input.y)}`
      if (axis !== data.axis && axis !== '0:0') {
        const previous = data.route.at(-1) ?? terrainCell(state.player)
        if (previous !== null && previous !== undefined) {
          const cell =
            previous +
            (Math.abs(input.x) >= Math.abs(input.y)
              ? Math.sign(input.x)
              : Math.sign(input.y) * 5)
          if (cell >= 0 && cell < 25) appendWaypoint(state, data, cell)
        }
      }
      data.axis = axis
      if (input.pointer?.pressed) {
        const cell = terrainCell(input.pointer)
        if (cell !== null) appendWaypoint(state, data, cell)
      }
    }
    if (input.interact && !data.planning) {
      const target = nearest(state, undefined, 105)
      if (target) interactRover(state, data, target, effects)
      else
        changed(
          state,
          'Drive closer to a supply crate, astronaut, key or relay, then press E.',
        )
    }
    if (data.launched) {
      // Keys and rescued crew also resolve at the center of a plotted waypoint,
      // so an autonomous route is an executable rescue plan, not a teleport.
      for (const target of state.entities) {
        if (target.active === false || distance(state.player, target) > 55)
          continue
        if (
          target.id === 'rescue-key' ||
          (data.auto &&
            (target.kind === 'crew' || target.id === 'rescue-relay'))
        )
          interactRover(state, data, target, effects, true)
      }
    }
    setRoverAuto(state, data)
    if (
      data.launched &&
      data.rescued.length === data.board.crew.length &&
      data.relay &&
      distance(state.player, base) < 74
    ) {
      state.phase = 'won'
      state.autoMove = null
      data.auto = false
      state.score += Math.round(state.energy)
      changed(
        state,
        'The entire crew is home. Your route, cargo and repair order made the rescue work.',
      )
      effects.push(effect(base, 'success', 'CREW HOME', '#ffe3a0'))
    } else if (state.energy <= 0) {
      state.phase = 'failed'
      state.autoMove = null
      data.auto = false
      changed(
        state,
        'The rover is out of fuel. Retry this sector: revise the route or make room for a battery.',
      )
      effects.push(effect(state.player, 'hit', 'FUEL EMPTY'))
    }
    rescueObjective(state, data)
    return effects
  },
  stats(state) {
    const data = rescueData(state)
    return [
      {
        label: 'Crew',
        value: `${data.rescued.length}/${data.board.crew.length}`,
      },
      { label: 'Fuel', value: Math.ceil(state.energy) },
      { label: 'Oxygen', value: data.loadout.oxygen },
      { label: 'Repair', value: data.loadout.repair },
      { label: 'Cargo', value: `${cargoMass(data)}/${data.board.capacity}` },
    ]
  },
  actions(state) {
    const data = rescueData(state)
    return [
      ...(!data.launched
        ? [
            {
              id: 'launch',
              label: 'Launch rover',
              key: 'E',
              disabled: data.loadout.oxygen < 1,
            },
          ]
        : []),
      {
        id: 'plot-route',
        label: data.planning ? 'Leave route view' : 'Plot route',
        active: data.planning,
      },
      {
        id: 'run-route',
        label: 'Run route',
        disabled: data.route.length === 0 || data.auto,
      },
      {
        id: 'clear-route',
        label: 'Clear route',
        disabled: data.route.length === 0,
      },
    ]
  },
  draw(ctx, state, time) {
    const data = rescueData(state)
    drawTerrain(ctx, data.board.rough, '#deaf6244')
    ctx.save()
    if (data.planning) {
      ctx.strokeStyle = '#f3c69355'
      ctx.lineWidth = 2
      for (let row = 0; row <= 5; row++) {
        ctx.beginPath()
        ctx.moveTo(ORIGIN.x, ORIGIN.y + row * TERRAIN_TILE)
        ctx.lineTo(ORIGIN.x + TERRAIN_TILE * 5, ORIGIN.y + row * TERRAIN_TILE)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(ORIGIN.x + row * TERRAIN_TILE, ORIGIN.y)
        ctx.lineTo(ORIGIN.x + row * TERRAIN_TILE, ORIGIN.y + TERRAIN_TILE * 5)
        ctx.stroke()
      }
    }
    if (data.route.length) {
      ctx.strokeStyle = '#f6cf83'
      ctx.lineWidth = 5
      ctx.setLineDash([12, 10])
      ctx.lineDashOffset = -time * 20
      ctx.beginPath()
      ctx.moveTo(state.player.x, state.player.y)
      for (const cell of data.route) {
        const point = terrainPoint(cell)
        ctx.lineTo(point.x, point.y)
      }
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffe0a0'
      data.route.forEach((cell, index) => {
        const point = terrainPoint(cell)
        ctx.beginPath()
        ctx.arc(point.x, point.y, 7, 0, Math.PI * 2)
        ctx.fill()
        if (data.planning) {
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText(`${index + 1}`, point.x + 13, point.y - 10)
        }
      })
    }
    ctx.restore()
  },
}
