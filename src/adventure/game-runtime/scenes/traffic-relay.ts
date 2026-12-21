import { settings } from '../challenge'
import type { Audience } from '../../audience-policy'
import {
  CITY_SYMBOLS,
  cityPacket,
  type Beacon,
} from '../../expedition-games/attention-speed-mechanics'
import {
  baseState,
  changed,
  distance,
  effect,
  type AdventureScene,
  type GameEffect,
  type GameEntity,
  type GameInput,
  type GameState,
} from '../types'

const W = 960
const H = 600
const BEACONS = {
  west: { x: 66, y: 300, color: '#69c8ff', name: 'WEST' },
  north: { x: 480, y: 78, color: '#ffcf70', name: 'NORTH' },
  east: { x: 894, y: 300, color: '#bba0ff', name: 'EAST' },
} as const
const ARROWS = { west: '←', north: '↑', east: '→' } as const
const TRAFFIC_CLEARANCE_TEXT = [
  'CLEAR: ● or ●★   HOLD: ★',
  'CLEAR: ★ or ●★   HOLD: quarantine',
  'CLEAR: ●★ only   HOLD: quarantine',
] as const
const SAME_Y = 178
const DIFFERENT_Y = 422
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n))
const hash = (seed: number, index: number) =>
  (Math.imul(seed ^ (index + 0x9e3779b9), 1664525) + 1013904223) >>> 0

interface TrafficData {
  spawned: number
  total: number
  required: number
  delivered: number
  correctHolds: number
  falseAlarms: number
  missed: number
  nextSpawn: number
  carrying: string | null
  comfortable: boolean
  cooldown: number
  invulnerable: number
}
interface ShipData {
  eligible: boolean
  quarantine: boolean
  badges: 'circle' | 'star' | 'both'
  direction: Beacon
  speed: number
  drift: number
  lane: number
  age: number
  towing: boolean
}
interface RelayData {
  spawned: number
  target: number
  delivered: number
  missed: number
  nextSpawn: number
  comfortable: boolean
  multiplier: number
  streak: number
  invulnerable: number
  distance: number
}
interface PacketData {
  left: number[]
  right: number[]
  same: boolean
  speed: number
  resolved: boolean
  visibleAt?: number
  laneMs?: number
}

const trafficData = (state: GameState) => state.data as unknown as TrafficData
const shipData = (entity: GameEntity) => entity.data as unknown as ShipData
const relayData = (state: GameState) => state.data as unknown as RelayData
const packetData = (entity: GameEntity) => entity.data as unknown as PacketData

function trafficObjective(state: GameState) {
  const data = trafficData(state)
  state.objective = `Escort ${data.required} cleared ships · ${data.delivered}/${data.required} delivered`
}

function createTraffic(
  seed: number,
  audience: Audience,
  level: number,
): GameState {
  const state = baseState('attention-control', level, 'ship', W, H)
  const required = (audience === 'junior' ? 5 : 7) + level
  state.player = { ...state.player, x: 480, y: 340, speed: 265, radius: 18 }
  state.health = state.maxHealth = audience === 'junior' ? 6 : 5
  // Exactly one restricted craft follows every two cleared craft. The wave cannot
  // be completed by waiting: every cleared craft must be actively delivered.
  state.data = {
    spawned: 0,
    total: required + Math.floor(required / 2),
    required,
    delivered: 0,
    correctHolds: 0,
    falseAlarms: 0,
    missed: 0,
    nextSpawn: 0.25,
    carrying: null,
    comfortable: false,
    cooldown: 0,
    invulnerable: 0,
  } satisfies TrafficData
  state.entities = Object.entries(BEACONS).map(([key, beacon]) => ({
    id: `beacon-${key}`,
    kind: 'beacon',
    x: beacon.x,
    y: beacon.y,
    w: 70,
    h: 70,
    label: beacon.name,
    color: beacon.color,
    interactive: false,
  }))
  trafficObjective(state)
  state.message =
    'Read a ship’s permit and arrow. Fly close, press E to tow, then E at its beacon.'
  spawnTraffic(state, seed)
  return state
}

function spawnTraffic(state: GameState, seed: number) {
  const data = trafficData(state)
  if (data.spawned >= data.total) return
  const index = data.spawned++
  const random = hash(seed + state.level * 313, index)
  const eligible = index % 3 !== 2
  const quarantine = !eligible && state.level > 0 && index % 2 === 0
  const permittedBadges =
    state.level === 0 ? 'circle' : state.level === 1 ? 'star' : 'both'
  const badges = eligible
    ? index % 4 === 0
      ? 'both'
      : permittedBadges
    : quarantine
      ? permittedBadges
      : state.level === 0
        ? 'star'
        : 'circle'
  const direction = (['west', 'north', 'east'] as const)[(random >>> 9) % 3]
  const fromLeft = index % 2 === 0
  const lane = 195 + ((random >>> 4) % 5) * 60
  const info: ShipData = {
    eligible,
    quarantine,
    badges,
    direction,
    speed: (fromLeft ? 1 : -1) * (43 + state.level * 6 + (random % 10)),
    drift: ((random >>> 15) % 5) / 6,
    lane,
    age: 0,
    towing: false,
  }
  state.entities.push({
    id: `traffic-${index}`,
    kind: 'ship',
    x: fromLeft ? 116 : W - 116,
    y: lane,
    w: 42,
    h: 32,
    rotation: fromLeft ? 0 : Math.PI,
    color: quarantine ? '#ff8095' : '#c8e6ff',
    interactive: true,
    data: info as unknown as Record<string, unknown>,
  })
  data.nextSpawn += 3.7
}

function trafficDamage(
  state: GameState,
  effects: GameEffect[],
  message: string,
  at: { x: number; y: number },
) {
  state.health = Math.max(0, state.health - 1)
  effects.push(effect(at, 'hit', message, '#ff8095'))
  changed(state, message)
  if (state.health === 0) state.phase = 'failed'
}

function updateTraffic(
  state: GameState,
  input: GameInput,
  dt: number,
  audience: Audience,
  seed: number,
) {
  const effects: GameEffect[] = []
  if (state.phase !== 'playing') return effects
  const data = trafficData(state)
  data.cooldown = Math.max(0, data.cooldown - dt)
  data.invulnerable = Math.max(0, data.invulnerable - dt)
  state.player.x = clamp(state.player.x, 30, W - 30)
  state.player.y = clamp(state.player.y, 40, H - 40)
  if (input.command === 'pace') {
    data.comfortable = !data.comfortable
    changed(
      state,
      data.comfortable
        ? 'Cruise pace: more time to track the fleet.'
        : 'Patrol pace restored.',
    )
  }
  // The clock advances only while this scene is playing. A resumed save never
  // resolves traffic from wall time spent away from the page.
  const pace = data.comfortable ? 0.7 : settings(state).pace
  data.nextSpawn -= dt * pace
  if (data.nextSpawn <= 0 && data.spawned < data.total)
    spawnTraffic(state, seed)

  const traffic = state.entities.filter(
    (e) => e.kind === 'ship' && e.active !== false,
  )
  for (const ship of traffic) {
    const info = shipData(ship)
    info.age += dt * pace
    if (info.towing) {
      const dx = state.player.x - ship.x
      const dy = state.player.y + 32 - ship.y
      ship.x += dx * Math.min(1, dt * 6)
      ship.y += dy * Math.min(1, dt * 6)
      ship.rotation = state.player.facing
      continue
    }
    ship.x += info.speed * dt * pace
    ship.y = info.lane + Math.sin(info.age * 0.9 + info.drift) * 19
    if (ship.x < -45 || ship.x > W + 45) {
      ship.active = false
      if (info.eligible) {
        data.missed++
        trafficDamage(
          state,
          effects,
          'Cleared ship missed the escort. Retry the patrol.',
          ship,
        )
      } else {
        data.correctHolds++
        state.score += 15
        effects.push(
          effect(
            { x: clamp(ship.x, 50, W - 50), y: ship.y },
            'ping',
            'Restricted craft passed safely',
          ),
        )
        changed(
          state,
          'Good restraint: restricted traffic passed without a false alarm.',
        )
      }
    }
  }

  if ((input.secondary || input.command === 'release') && data.carrying) {
    const ship = traffic.find((e) => e.id === data.carrying)
    if (ship) shipData(ship).towing = false
    data.carrying = null
    changed(state, 'Tow released. The craft has resumed its flight path.')
  }

  if ((input.interact || input.command === 'interact') && data.cooldown === 0) {
    data.cooldown = 0.24
    const cargo = traffic.find((e) => e.id === data.carrying)
    if (cargo) {
      const target = BEACONS[shipData(cargo).direction]
      if (distance(state.player, target) < 90) {
        cargo.active = false
        data.carrying = null
        data.delivered++
        state.score += 100
        effects.push(
          effect(target, 'success', 'Escort delivered', target.color),
        )
        changed(
          state,
          `${data.delivered}/${data.required} escorts delivered. Keep watching the whole fleet.`,
        )
      } else {
        const wrongBeacon = Object.values(BEACONS).find(
          (b) => distance(state.player, b) < 85,
        )
        if (wrongBeacon) {
          trafficDamage(
            state,
            effects,
            `Wrong beacon. This craft needs ${target.name}.`,
            wrongBeacon,
          )
        } else {
          changed(
            state,
            `Tow to the ${target.name} beacon ${ARROWS[shipData(cargo).direction]}, then press E.`,
          )
          effects.push(effect(target, 'ping', target.name, target.color))
        }
      }
    } else {
      const ship = traffic
        .filter((e) => !shipData(e).towing && distance(e, state.player) < 88)
        .sort(
          (a, b) => distance(a, state.player) - distance(b, state.player),
        )[0]
      if (!ship) {
        changed(state, 'Fly closer to a cleared craft to attach your tow beam.')
      } else if (!shipData(ship).eligible) {
        data.falseAlarms++
        ship.active = false
        trafficDamage(
          state,
          effects,
          shipData(ship).quarantine
            ? 'Quarantine breach! Let striped craft pass.'
            : 'Wrong permit. Watch the current clearance rule.',
          ship,
        )
      } else {
        data.carrying = ship.id
        shipData(ship).towing = true
        state.score += 10
        const destination = BEACONS[shipData(ship).direction]
        effects.push(
          effect(
            ship,
            'collect',
            `Tow linked · ${destination.name}`,
            destination.color,
          ),
        )
        changed(
          state,
          `Tow linked. Bring this craft to ${destination.name} ${ARROWS[shipData(ship).direction]}.`,
        )
      }
    }
  }

  // Contact with restricted traffic damages the hull without requiring a key
  // press. Passing close to a cleared vessel remains safe for attaching a tow.
  if (data.invulnerable === 0) {
    const restricted = traffic.find(
      (e) =>
        e.active !== false &&
        !shipData(e).eligible &&
        distance(e, state.player) < 31,
    )
    if (restricted) {
      data.invulnerable = 1.8
      trafficDamage(
        state,
        effects,
        'Restricted traffic collision. Give it space.',
        restricted,
      )
    }
  }
  trafficObjective(state)
  const unresolved = state.entities.some(
    (e) => e.kind === 'ship' && e.active !== false,
  )
  if (state.phase === 'playing' && data.spawned === data.total && !unresolved) {
    state.phase = data.delivered >= data.required ? 'won' : 'failed'
    changed(
      state,
      state.phase === 'won'
        ? 'Sector secure. Every cleared ship reached its beacon.'
        : 'The convoy needs every cleared escort. Retry this sector.',
    )
    effects.push(
      effect(
        state.player,
        state.phase === 'won' ? 'success' : 'hit',
        state.message,
      ),
    )
  }
  // Keep the serialized save compact without losing aggregate patrol counts.
  state.entities = state.entities.filter((e) => e.active !== false)
  void audience
  return effects
}

function roundedPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 9)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = 2
    ctx.stroke()
  }
}

function drawTraffic(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number,
) {
  ctx.save()
  const data = trafficData(state)
  ctx.strokeStyle = '#6ab8ed1f'
  ctx.lineWidth = 1
  ctx.setLineDash([4, 12])
  for (let y = 195; y <= 435; y += 60) {
    ctx.beginPath()
    ctx.moveTo(104, y)
    ctx.lineTo(W - 104, y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  for (const [key, beacon] of Object.entries(BEACONS)) {
    const carrying = state.entities.find((e) => e.id === data.carrying)
    const isTarget = carrying && shipData(carrying).direction === key
    ctx.strokeStyle = beacon.color
    ctx.globalAlpha = isTarget ? 0.65 + Math.sin(time * 4) * 0.25 : 0.2
    ctx.lineWidth = isTarget ? 4 : 2
    ctx.beginPath()
    ctx.arc(
      beacon.x,
      beacon.y,
      54 + (isTarget ? Math.sin(time * 4) * 4 : 0),
      0,
      Math.PI * 2,
    )
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = beacon.color
    ctx.font = 'bold 13px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(beacon.name, beacon.x, beacon.y + 63)
  }
  roundedPanel(ctx, 232, 548, 496, 43, '#07182de8', '#527ca2')
  ctx.fillStyle = '#e5f3ff'
  ctx.font = 'bold 15px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(TRAFFIC_CLEARANCE_TEXT[Math.min(2, state.level)], 480, 574)
  for (const ship of state.entities.filter(
    (e) => e.kind === 'ship' && e.active !== false,
  )) {
    const info = shipData(ship)
    const near = distance(ship, state.player) < 88
    if (info.towing) {
      ctx.strokeStyle = '#82ecdf'
      ctx.lineWidth = 3
      ctx.setLineDash([6, 5])
      ctx.beginPath()
      ctx.moveTo(state.player.x, state.player.y)
      ctx.lineTo(ship.x, ship.y)
      ctx.stroke()
      ctx.setLineDash([])
    }
    // A ship's appearance never directly reveals eligibility: the player must
    // read its actual permits, quarantine stripes and destination arrow.
    roundedPanel(
      ctx,
      ship.x - 42,
      ship.y - 61,
      84,
      33,
      '#07182df0',
      near ? '#e7fbff' : '#5d7fa7',
    )
    ctx.fillStyle = info.quarantine ? '#ff93a1' : '#edf7ff'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(
      `${info.badges === 'circle' ? '●' : info.badges === 'star' ? '★' : '●★'} ${ARROWS[info.direction]}`,
      ship.x,
      ship.y - 37,
    )
    if (info.quarantine) {
      ctx.strokeStyle = '#ff7187'
      ctx.lineWidth = 4
      for (let i = -18; i <= 18; i += 12) {
        ctx.beginPath()
        ctx.moveTo(ship.x + i - 6, ship.y - 10)
        ctx.lineTo(ship.x + i + 6, ship.y + 10)
        ctx.stroke()
      }
    }
    if (near && !data.carrying) {
      ctx.fillStyle = '#d9f5ff'
      ctx.font = 'bold 12px sans-serif'
      ctx.fillText('E · TOW', ship.x, ship.y + 38)
    }
  }
  ctx.restore()
}

export const trafficScene: AdventureScene = {
  domain: 'attention-control',
  title: 'Orbit Interceptor',
  subtitle: 'Patrol the moving convoy',
  accent: '#75caff',
  biome: 1,
  camera: 'fixed',
  controls: 'WASD / arrows: fly · E / Space: tow or deliver · Q: release tow',
  brief: [
    'Pilot your interceptor through live traffic. Read each craft’s permit and destination arrow.',
    'Fly close to a cleared craft, press E to tow it, then press E inside its matching beacon ring.',
    'Let restricted and quarantined craft fly past. False alarms, collisions and missed escorts damage your hull.',
  ],
  create: createTraffic,
  update: updateTraffic,
  readout: (state) => ({
    title: 'Traffic scanner',
    // This repeats visible permit labels and geometry at readable phone size.
    // Eligibility is deliberately absent: players still apply the clearance rule.
    lines: [
      TRAFFIC_CLEARANCE_TEXT[Math.min(2, state.level)],
      ...state.entities
        .filter(
          (entity) =>
            entity.kind === 'ship' &&
            entity.active !== false &&
            entity.x >= 0 &&
            entity.x <= state.width,
        )
        .sort((a, b) => distance(a, state.player) - distance(b, state.player))
        .slice(0, 3)
        .map((ship) => {
          const info = shipData(ship)
          const badge =
            info.badges === 'circle' ? '●' : info.badges === 'star' ? '★' : '●★'
          const side = ship.x < state.player.x ? 'Left' : 'Right'
          return `${side}: ${badge} · ${ARROWS[info.direction]} ${BEACONS[info.direction].name}${info.quarantine ? ' · QUARANTINE' : ''}`
        }),
    ],
  }),
  stats: (state) => {
    const data = trafficData(state)
    return [
      { label: 'Escorts', value: `${data.delivered}/${data.required}` },
      { label: 'Safe holds', value: data.correctHolds },
      { label: 'False alarms', value: data.falseAlarms },
      {
        label: 'Clearance',
        value: ['Circle ●', 'Star ★', 'Both ●★'][Math.min(2, state.level)],
      },
    ]
  },
  actions: (state) => [
    {
      id: 'interact',
      label: trafficData(state).carrying ? 'Deliver at beacon' : 'Attach tow',
      key: 'E',
    },
    {
      id: 'release',
      label: 'Release tow',
      key: 'Q',
      disabled: !trafficData(state).carrying,
    },
    {
      id: 'pace',
      label: trafficData(state).comfortable ? 'Patrol pace' : 'Cruise pace',
    },
  ],
  draw: drawTraffic,
}

function createRelay(
  seed: number,
  audience: Audience,
  level: number,
): GameState {
  const state = baseState('processing-speed', level, 'hovercraft', W, H)
  state.player = { ...state.player, x: 147, y: 300, speed: 300, radius: 19 }
  state.health = state.maxHealth = audience === 'junior' ? 5 : 4
  const target = (audience === 'junior' ? 7 : 10) + level * 2
  state.data = {
    spawned: 0,
    target,
    delivered: 0,
    missed: 0,
    nextSpawn: 0,
    comfortable: false,
    multiplier: 1,
    streak: 0,
    invulnerable: 0,
    distance: 0,
  } satisfies RelayData
  state.entities = Array.from({ length: target }, (_, index) => ({
    id: `district-${index}`,
    kind: 'light' as const,
    x: 270 + (index % 7) * 92,
    y: index < 7 ? 540 : 582,
    w: 24,
    h: 24,
    color: '#334666',
    data: { powered: false },
  }))
  state.objective = `Power ${target} districts · steer through the matching relay lane`
  state.message =
    'Compare the two symbol strips. Steer UP for identical, DOWN for different. Stay in your lane as the gate passes.'
  spawnPacket(state, audience, seed)
  // The opening gate gives the player a clear, generous first approach.
  const opening = state.entities.find((e) => e.kind === 'packet')
  if (opening) opening.x = 790
  return state
}

function spawnPacket(state: GameState, audience: Audience, seed: number) {
  const data = relayData(state)
  const index = data.spawned++
  const packet = cityPacket(
    seed,
    audience === 'junior' ? Math.min(1, state.level) : state.level,
    index,
  )
  const info: PacketData = {
    ...packet,
    speed: (audience === 'junior' ? 102 : 124) + state.level * 17,
    resolved: false,
  }
  state.entities.push({
    id: `packet-${index}`,
    kind: 'packet',
    x: W + 100,
    y: 300,
    w: 40,
    h: 32,
    color: '#80e6de',
    interactive: false,
    data: info as unknown as Record<string, unknown>,
  })
  data.nextSpawn += audience === 'junior' ? 3.6 : 3.05 - state.level * 0.18
}

function updateRelay(
  state: GameState,
  input: GameInput,
  dt: number,
  audience: Audience,
  seed: number,
) {
  const effects: GameEffect[] = []
  if (state.phase !== 'playing') return effects
  const data = relayData(state)
  if (input.command === 'pace') {
    data.comfortable = !data.comfortable
    changed(
      state,
      data.comfortable
        ? 'Cruise mode: stream slowed. This is gameplay practice.'
        : 'Courier speed restored.',
    )
  }
  const pace = data.comfortable ? 0.68 : settings(state).pace
  data.distance += dt * pace * (95 + state.level * 15)
  data.invulnerable = Math.max(0, data.invulnerable - dt)
  state.player.x = clamp(state.player.x, 105, 190)
  state.player.y = clamp(state.player.y, 130, 470)
  state.player.facing = -0.1 + state.player.vy / 1300
  const packets = state.entities.filter(
    (e) => e.kind === 'packet' && e.active !== false,
  )
  data.nextSpawn -= dt * pace
  if (data.nextSpawn <= 0 && data.delivered + packets.length < data.target)
    spawnPacket(state, audience, seed)

  for (const packet of state.entities.filter(
    (e) => e.kind === 'packet' && e.active !== false,
  )) {
    const info = packetData(packet)
    if (packet.x <= W && info.visibleAt === undefined)
      info.visibleAt = state.elapsed
    if (
      info.visibleAt !== undefined &&
      info.laneMs === undefined &&
      Math.abs(state.player.y - (info.same ? SAME_Y : DIFFERENT_Y)) <= 51
    )
      info.laneMs = Math.round((state.elapsed - info.visibleAt) * 1000)
    const oldX = packet.x
    packet.x -= dt * info.speed * pace
    // A crossing is evaluated once, at the actual moving gate plane. Steering
    // afterwards cannot change a receipt, and a save retains that receipt.
    if (!info.resolved && oldX >= state.player.x && packet.x < state.player.x) {
      info.resolved = true
      if (info.laneMs !== undefined) {
        state.data.laneTotal = Number(state.data.laneTotal || 0) + info.laneMs
        state.data.laneCount = Number(state.data.laneCount || 0) + 1
      }
      const correctY = info.same ? SAME_Y : DIFFERENT_Y
      const correct = Math.abs(state.player.y - correctY) <= 51
      if (correct) {
        data.delivered++
        data.streak++
        data.multiplier = Math.min(4, 1 + Math.floor(data.streak / 3))
        state.score += 80 * data.multiplier
        const district = state.entities.find(
          (e) => e.kind === 'light' && e.data?.powered === false,
        )
        if (district) {
          district.data = { powered: true }
          district.color = '#85ffe4'
        }
        effects.push(
          effect(
            state.player,
            'boost',
            `POWER +1${data.multiplier > 1 ? ` · ×${data.multiplier}` : ''}`,
            '#85ffe4',
          ),
        )
        changed(
          state,
          `${data.delivered}/${data.target} districts powered. Next packet incoming.`,
        )
      } else {
        data.missed++
        data.streak = 0
        data.multiplier = 1
        state.health = Math.max(0, state.health - 1)
        data.invulnerable = 0.7
        const lane = info.same ? 'upper SAME' : 'lower DIFFERENT'
        effects.push(effect(state.player, 'hit', 'FUSE LOST', '#ff927f'))
        changed(
          state,
          `Packet needed the ${lane} lane. Compare every symbol, then steer.`,
        )
        if (state.health === 0) state.phase = 'failed'
      }
    }
    if (packet.x < -150) packet.active = false
  }
  if (state.phase === 'playing' && data.delivered >= data.target) {
    state.phase = 'won'
    changed(
      state,
      'Signal City is back online. Your courier powered every district.',
    )
    effects.push(effect(state.player, 'success', 'CITY ONLINE', '#85ffe4'))
  }
  state.objective = `Power ${data.target} districts · ${data.delivered}/${data.target} online · ${state.health} fuses left`
  state.energy = Math.round((data.delivered / data.target) * 100)
  state.entities = state.entities.filter((e) => e.active !== false)
  return effects
}

function drawSymbolRow(
  ctx: CanvasRenderingContext2D,
  symbols: number[],
  x: number,
  y: number,
  size = 24,
) {
  const colors = [
    '#a8b4ff',
    '#ffce78',
    '#8ee4f7',
    '#ff9bbd',
    '#b8f79f',
    '#dfb4ff',
  ]
  ctx.font = `bold ${size}px sans-serif`
  ctx.textAlign = 'center'
  symbols.forEach((symbol, index) => {
    ctx.fillStyle = colors[symbol]
    ctx.fillText(
      CITY_SYMBOLS[symbol],
      x + (index - (symbols.length - 1) / 2) * (size + 8),
      y,
    )
  })
}

function drawRelay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number,
) {
  ctx.save()
  const data = relayData(state)
  roundedPanel(ctx, 30, 120, 900, 116, '#17344d88')
  roundedPanel(ctx, 30, 364, 900, 116, '#17344d88')
  const dashOffset = -(data.distance % 60)
  ctx.setLineDash([28, 32])
  ctx.lineDashOffset = dashOffset
  ctx.strokeStyle = '#83b4cc55'
  ctx.lineWidth = 3
  for (const y of [SAME_Y, DIFFERENT_Y]) {
    ctx.beginPath()
    ctx.moveTo(30, y)
    ctx.lineTo(930, y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.strokeStyle = '#b6f9ee55'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(state.player.x, 118)
  ctx.lineTo(state.player.x, 482)
  ctx.stroke()
  ctx.font = 'bold 15px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#cfedff'
  ctx.fillText('↑ SAME', 32, 109)
  ctx.fillText('↓ DIFFERENT', 32, 506)

  const packets = state.entities
    .filter(
      (e) =>
        e.kind === 'packet' && e.active !== false && !packetData(e).resolved,
    )
    .sort((a, b) => a.x - b.x)
  for (const packet of packets) {
    const info = packetData(packet)
    const front = packet === packets[0]
    const x = packet.x
    ctx.strokeStyle = front ? '#c2fff3' : '#7ca8bf77'
    ctx.lineWidth = front ? 4 : 2
    // Both lanes always look equally open. Comparison, not color, determines
    // which gate delivers this packet and which one trips the fuse.
    for (const y of [SAME_Y, DIFFERENT_Y]) {
      ctx.beginPath()
      ctx.ellipse(x, y, 20, 48, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 0.11
      ctx.fillStyle = '#7ddedc'
      ctx.fill()
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = '#739bb555'
    ctx.lineWidth = 2
    ctx.setLineDash([3, 8])
    ctx.beginPath()
    ctx.moveTo(x, SAME_Y + 48)
    ctx.lineTo(x, DIFFERENT_Y - 48)
    ctx.stroke()
    ctx.setLineDash([])
    if (x > 235 && x < W + 95) {
      const width = Math.max(150, info.left.length * 26 + 30)
      roundedPanel(
        ctx,
        x - width / 2,
        262,
        width,
        76,
        front ? '#102b40ee' : '#102b40b0',
        front ? '#88e9dd' : '#47617d',
      )
      drawSymbolRow(ctx, info.left, x, 292, 20)
      drawSymbolRow(ctx, info.right, x, 322, 20)
    }
  }
  const current = packets[0]
  if (current) {
    const info = packetData(current)
    // A fixed overhead scan display remains readable as its moving gate reaches
    // the courier. It contains only the two visual strings, never the answer.
    roundedPanel(ctx, 305, 10, 350, 91, '#10283cee', '#6491b3')
    ctx.fillStyle = '#d5e9fa'
    ctx.textAlign = 'center'
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('INCOMING PACKET · COMPARE THE STRIPS', 480, 29)
    drawSymbolRow(ctx, info.left, 480, 56, 22)
    drawSymbolRow(ctx, info.right, 480, 85, 22)
  }
  ctx.textAlign = 'left'
  ctx.font = 'bold 12px sans-serif'
  ctx.fillStyle = '#a1c5d9'
  ctx.fillText('DISTRICT GRID', 35, 550)
  for (const district of state.entities.filter(
    (e) => e.kind === 'light' && e.data?.powered === true,
  )) {
    ctx.fillStyle = `rgba(126, 255, 224, ${0.08 + Math.sin(time * 3 + district.x) * 0.025})`
    ctx.beginPath()
    ctx.arc(district.x, district.y, 27, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export const relayScene: AdventureScene = {
  domain: 'processing-speed',
  title: 'Signal City Courier',
  subtitle: 'Ride the live packet stream',
  accent: '#7fe6d9',
  biome: 3,
  camera: 'fixed',
  controls:
    'W / S or ↑ / ↓: steer lanes · touch: hold the movement pad · compare before each gate',
  brief: [
    'Drive a hovercraft through the city’s moving relay gates. The next packet’s two symbol strips appear overhead.',
    'Steer to the upper SAME lane if every symbol matches, or the lower DIFFERENT lane if any symbol changed.',
    'Hold your lane as each gate reaches your craft. Correct deliveries power districts; wrong lanes burn fuses. Cruise pace slows the stream.',
  ],
  create: createRelay,
  update: updateRelay,
  readout: (state) => {
    const incoming = state.entities
      .filter(
        (entity) =>
          entity.kind === 'packet' &&
          entity.active !== false &&
          !packetData(entity).resolved,
      )
      .sort((a, b) => a.x - b.x)[0]
    if (!incoming)
      return {
        title: 'Packet scanner',
        lines: ['Waiting for the next packet.'],
      }
    const packet = packetData(incoming)
    // Match the overhead scanner exactly; never reveal the hidden comparison
    // result or highlight the changed position on behalf of the player.
    return {
      title: 'Incoming packet · compare the strips',
      lines: [
        `Source: ${packet.left.map((symbol) => CITY_SYMBOLS[symbol]).join(' ')}`,
        `Received: ${packet.right.map((symbol) => CITY_SYMBOLS[symbol]).join(' ')}`,
      ],
    }
  },
  stats: (state) => {
    const data = relayData(state)
    return [
      { label: 'Districts', value: `${data.delivered}/${data.target}` },
      { label: 'Fuses', value: state.health },
      { label: 'Streak', value: data.streak },
      { label: 'Pace', value: data.comfortable ? 'Cruise' : 'Courier' },
    ]
  },
  actions: (state) => [
    {
      id: 'pace',
      label: relayData(state).comfortable ? 'Courier speed' : 'Cruise pace',
    },
  ],
  draw: drawRelay,
}
