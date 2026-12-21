import { canvasLabel } from '../language'
import { settings } from '../challenge'
import type { Audience } from '../../audience-policy'
import {
  baseState,
  changed,
  distance,
  effect,
  nearest,
  type AdventureScene,
  type GameEffect,
  type GameEntity,
  type GameInput,
  type GameState,
} from '../types'

// Every changing part of these worlds lives in GameState. A paused voyage or a
// half assembled vault can be serialized and resumed without rebuilding a puzzle.
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const result = [...items]
  let value = seed >>> 0 || 1
  for (let i = result.length - 1; i > 0; i--) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    const j = value % (i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const STATIONS = [
  { name: 'Amber', x: 1340, y: 210, color: '#ffc56f' },
  { name: 'Jade', x: 1330, y: 800, color: '#7de9b0' },
  { name: 'Violet', x: 750, y: 830, color: '#c5a4ff' },
  { name: 'Coral', x: 810, y: 190, color: '#ff9c99' },
  { name: 'Azure', x: 380, y: 150, color: '#8edbff' },
] as const
const CARGO = ['Medicine', 'Lens', 'Battery', 'Blanket', 'Chart'] as const
const CARGO_COLORS = ['#ff9c99', '#8edbff', '#ffc56f', '#c5a4ff', '#7de9b0']
const EVENTS = [
  'a distress flare rose',
  'the rescue boat departed',
  'the radio mast fell',
  'the survivors reached shelter',
  'the final signal returned',
] as const

interface VoyageData {
  mode: 'cargo' | 'diary' | 'blackout'
  manifest: { station: number; cargo: number; delivered: boolean }[]
  cargo: number[]
  selected: number
  order: number[]
  step: number
  departed: boolean
  returning: boolean
  radio: string
  radioUntil: number
  radioSent: boolean
  chartUntil: number
  hurtUntil: number
  aidCount: number
}
const voyageData = (state: GameState) => state.data as unknown as VoyageData

function dispatchText(data: VoyageData) {
  if (data.mode === 'cargo') {
    return data.manifest
      .map((entry) => `${STATIONS[entry.station].name}: ${CARGO[entry.cargo]}`)
      .join(' · ')
  }
  if (data.mode === 'diary') {
    return data.order
      .map((station, i) => `${i + 1}. ${STATIONS[station].name}: ${EVENTS[i]}`)
      .join(' · ')
  }
  return data.order.map((station) => STATIONS[station].name).join(' → ')
}

function createIslands(
  seed: number,
  audience: Audience,
  level: number,
): GameState {
  seed >>>= 0
  const state = baseState('memory', level, 'boat')
  state.player.x = 190
  state.player.y = 490
  state.player.speed = 250
  state.health = audience === 'junior' ? 7 : 5
  state.maxHealth = state.health
  const count = audience === 'junior' ? 3 : level === 2 ? 5 : 4
  const order = shuffled(
    STATIONS.map((_, i) => i),
    seed + level * 171,
  ).slice(0, count)
  const cargos = shuffled(
    CARGO.map((_, i) => i),
    seed + 37,
  ).slice(0, count)
  const mode = level === 0 ? 'cargo' : level === 1 ? 'diary' : 'blackout'
  const data: VoyageData = {
    mode,
    manifest: order.map((station, i) => ({
      station,
      cargo: cargos[i],
      delivered: false,
    })),
    cargo: [],
    selected: 0,
    order,
    step: 0,
    departed: false,
    returning: false,
    radio: '',
    radioUntil: 0,
    radioSent: false,
    chartUntil: 0,
    hurtUntil: 0,
    aidCount: 0,
  }
  state.data = { ...data }
  state.entities = [
    {
      id: 'harbor',
      kind: 'base',
      x: 180,
      y: 490,
      w: 115,
      h: 110,
      color: '#8edbff',
      label: 'Lighthouse harbor',
      interactive: true,
    },
    ...STATIONS.map((station, index): GameEntity => ({
      id: `island-${index}`,
      kind: 'beacon',
      x: station.x,
      y: station.y,
      w: 95,
      h: 100,
      color: station.color,
      label: `${station.name} island`,
      interactive: true,
      data: { station: index, lit: false },
    })),
    {
      id: 'reef-0',
      kind: 'reef',
      x: 560,
      y: 460,
      w: 160,
      h: 160,
      solid: true,
      color: '#436a69',
    },
    {
      id: 'reef-1',
      kind: 'reef',
      x: 1050,
      y: 460,
      w: 190,
      h: 120,
      solid: true,
      color: '#436a69',
    },
    {
      id: 'reef-2',
      kind: 'reef',
      x: 1040,
      y: 710,
      w: 115,
      h: 100,
      solid: true,
      color: '#436a69',
    },
    {
      id: 'reef-3',
      kind: 'reef',
      x: 590,
      y: 180,
      w: 110,
      h: 120,
      solid: true,
      color: '#436a69',
    },
    {
      id: 'storm-0',
      kind: 'storm',
      x: 840,
      y: 520,
      w: 115,
      h: 100,
      color: '#aeb1da',
      data: { phase: 0 },
    },
    {
      id: 'storm-1',
      kind: 'storm',
      x: 1240,
      y: 500,
      w: 100,
      h: 90,
      color: '#aeb1da',
      data: { phase: 2.8 },
    },
  ]
  if (mode === 'cargo') {
    state.entities.push(
      ...cargos.map((cargo, i): GameEntity => ({
        id: `stock-${cargo}`,
        kind: 'crate',
        x: 160 + (i % 3) * 135,
        y: 700 + Math.floor(i / 3) * 125,
        w: 60,
        h: 55,
        color: CARGO_COLORS[cargo],
        label: CARGO[cargo],
        interactive: true,
        data: { cargo },
      })),
    )
    state.objective =
      'Read the harbor dispatch, load the crates, and deliver each cargo to its island. Return to light the lighthouse.'
    state.message =
      'Sail next to a crate and press E to load it. The harbor chart shows who needs what. Q changes the cargo on deck.'
  } else if (mode === 'diary') {
    state.objective =
      'Remember the storm diary. Recover the island records in the order the events happened, then return home.'
    state.message =
      'Read the diary beside the harbor. Visit its islands in chronological order and press E to recover each record.'
  } else {
    state.objective =
      'Remember the blackout circuit. Restore the beacons in that order and return to power the lighthouse.'
    state.message =
      'The lighthouse chart holds the beacon circuit. Memorize it before sailing; the sea has lost its lights.'
  }
  return state
}

function voyageDamage(
  state: GameState,
  effects: GameEffect[],
  message: string,
) {
  const data = voyageData(state)
  if (state.elapsed < data.hurtUntil) return
  state.health--
  data.hurtUntil = state.elapsed + 1.6
  changed(state, message)
  effects.push(effect(state.player, 'hit', '-1 hull', '#ff9c99'))
  if (state.health <= 0) {
    state.phase = 'failed'
    changed(
      state,
      'The harbor rescue tug found you. Retry this voyage with a fresh hull; your completed voyages are safe.',
    )
  }
}

function islandsUpdate(
  state: GameState,
  input: GameInput,
  dt: number,
): GameEffect[] {
  const effects: GameEffect[] = []
  if (state.phase !== 'playing') return effects
  const data = voyageData(state)
  for (const storm of state.entities.filter(
    (entity) => entity.kind === 'storm',
  )) {
    const phase = Number(storm.data?.phase ?? 0)
    storm.x =
      (storm.id === 'storm-0' ? 820 : 1220) +
      Math.sin(state.elapsed * 0.36 + phase) * 155
    storm.y = 485 + Math.cos(state.elapsed * 0.48 + phase) * 130
    if (distance(storm, state.player) < 58) {
      voyageDamage(
        state,
        effects,
        'Storm damage! Steer out of the violet squall before it strikes again.',
      )
    }
  }
  if (state.phase !== 'playing') return effects
  if (!data.departed && distance(state.player, { x: 180, y: 490 }) > 360) {
    data.departed = true
    changed(
      state,
      data.mode === 'cargo'
        ? 'Open water. The dispatch is now covered. Deliver the cargo from memory and watch for a radio update.'
        : 'Open water. The harbor log is covered. Follow the route you remembered.',
    )
  }
  if (data.mode === 'blackout' && data.departed) {
    const moving = Math.hypot(state.player.vx, state.player.vy) > 30
    state.energy = Math.max(0, state.energy - (moving ? 0.7 : 0.08) * dt)
    if (state.energy <= 0) {
      state.phase = 'failed'
      changed(
        state,
        'The generator ran dry. Retry the circuit and use the lit channels to plan a shorter voyage.',
      )
      return effects
    }
  }
  if (input.secondary || input.command === 'cycle-cargo') {
    if (data.cargo.length) {
      data.selected = (data.selected + 1) % data.cargo.length
      changed(
        state,
        `${CARGO[data.cargo[data.selected]]} is now on deck. Sail beside an island and press E to deliver.`,
      )
      effects.push(
        effect(
          state.player,
          'switch',
          CARGO[data.cargo[data.selected]],
          CARGO_COLORS[data.cargo[data.selected]],
        ),
      )
    }
  }
  if (input.command === 'recall-chart') {
    data.aidCount++
    data.chartUntil = state.elapsed + settings(state).seconds
    state.score = Math.max(0, state.score - 5)
    changed(
      state,
      `Navigator's aid: ${dispatchText(data)}. The chart closes in ${settings(state).seconds} seconds.`,
    )
    effects.push(effect(state.player, 'ping', 'Chart recalled', '#8edbff'))
  }
  if (input.command === 'replay-radio' && data.radio) {
    data.radioUntil = state.elapsed + settings(state).seconds
    changed(state, data.radio)
    effects.push(effect(state.player, 'ping', 'Radio replay', '#ffc56f'))
  }
  if (!input.interact && input.command !== 'interact') return effects
  const target = nearest(state)
  if (!target) {
    changed(
      state,
      'Sail closer to a harbor crate, island jetty, or the lighthouse before pressing E.',
    )
    return effects
  }
  if (target.id === 'harbor') {
    if (data.returning) {
      state.phase = 'won'
      state.score += 100 + state.health * 10
      target.data = { lit: true }
      changed(
        state,
        data.mode === 'cargo'
          ? 'Cargo delivered. The lighthouse shines again!'
          : data.mode === 'diary'
            ? 'The recovered records tell the whole storm story. Voyage complete!'
            : 'Every beacon answers the lighthouse. The blackout is over!',
      )
      effects.push(effect(target, 'success', 'Lighthouse restored', '#7de9b0'))
    } else {
      data.chartUntil = state.elapsed + settings(state).seconds + 2
      changed(
        state,
        `${data.mode === 'diary' ? 'Storm diary' : 'Harbor dispatch'}: ${dispatchText(data)}`,
      )
      effects.push(effect(target, 'ping', 'Read the chart', '#8edbff'))
    }
    return effects
  }
  if (target.kind === 'crate') {
    const cargo = Number(target.data?.cargo)
    data.cargo.push(cargo)
    data.selected = data.cargo.length - 1
    target.active = false
    changed(
      state,
      `${CARGO[cargo]} loaded. ${data.cargo.length} ${data.cargo.length === 1 ? 'crate' : 'crates'} aboard. Q changes the crate on deck.`,
    )
    effects.push(
      effect(target, 'collect', `+ ${CARGO[cargo]}`, CARGO_COLORS[cargo]),
    )
    return effects
  }
  if (target.kind !== 'beacon') return effects
  const station = Number(target.data?.station)
  if (data.mode === 'cargo') {
    const entry = data.manifest.find((item) => item.station === station)
    if (!entry) {
      changed(
        state,
        `${STATIONS[station].name} needs no delivery on this voyage.`,
      )
      return effects
    }
    if (entry.delivered) {
      changed(state, `${STATIONS[station].name} already has its supplies.`)
      return effects
    }
    if (!data.cargo.length) {
      changed(
        state,
        'The hold is empty. Collect the cargo crates from the harbor.',
      )
      return effects
    }
    const cargo = data.cargo[data.selected]
    if (cargo !== entry.cargo) {
      if (state.metrics) state.metrics.errors++
      voyageDamage(
        state,
        effects,
        `${STATIONS[station].name} refuses ${CARGO[cargo]}. The rough docking damaged your hull; the crate is still aboard.`,
      )
      return effects
    }
    entry.delivered = true
    data.cargo.splice(data.selected, 1)
    data.selected = Math.max(0, Math.min(data.selected, data.cargo.length - 1))
    data.step++
    target.data = { ...target.data, lit: true }
    state.score += 25
    changed(
      state,
      `${CARGO[cargo]} delivered to ${STATIONS[station].name}. Its beacon is back online.`,
    )
    effects.push(effect(target, 'collect', 'Delivery accepted', '#7de9b0'))
    if (!data.radioSent && data.manifest.length >= 3) {
      const remaining = data.manifest.filter((item) => !item.delivered)
      const [first, second] = remaining
      ;[first.cargo, second.cargo] = [second.cargo, first.cargo]
      data.radioSent = true
      data.radioUntil = state.elapsed + settings(state).seconds + 4
      data.radio = `RADIO CHANGE: ${STATIONS[first.station].name} now needs ${CARGO[first.cargo]}; ${STATIONS[second.station].name} now needs ${CARGO[second.cargo]}. Other orders stay the same.`
      changed(state, data.radio)
      effects.push(effect(state.player, 'ping', 'New dispatch!', '#ffc56f'))
    }
  } else {
    if (target.data?.lit) {
      changed(
        state,
        'You have already recovered this island. Continue to the next remembered stop.',
      )
      return effects
    }
    if (station !== data.order[data.step]) {
      if (state.metrics) state.metrics.errors++
      voyageDamage(
        state,
        effects,
        data.mode === 'diary'
          ? 'That record belongs later in the storm story. No record was lost; return to the next event you remember.'
          : 'That beacon is outside the next circuit link. The feedback damaged the hull; the lit beacons remain safe.',
      )
      return effects
    }
    target.data = { ...target.data, lit: true }
    data.step++
    state.score += 30
    state.energy = Math.min(100, state.energy + 12)
    changed(
      state,
      data.mode === 'diary'
        ? `${STATIONS[station].name} record recovered: ${EVENTS[data.step - 1]}. ${data.step} records aboard.`
        : `${STATIONS[station].name} is lit. ${data.step} circuit links restored; generator recharged.`,
    )
    effects.push(
      effect(
        target,
        'success',
        data.mode === 'diary' ? 'Record recovered' : 'Beacon linked',
        STATIONS[station].color,
      ),
    )
  }
  if (data.step === data.order.length) {
    data.returning = true
    state.objective =
      'All island objectives complete. Sail home and press E at the lighthouse to finish the voyage.'
    changed(
      state,
      'The islands are safe. Return to the harbor lighthouse and activate its lens with E.',
    )
    effects.push(
      effect({ x: 180, y: 490 }, 'ping', 'Return to lighthouse', '#8edbff'),
    )
  }
  return effects
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  ctx.fillStyle = 'rgba(10,24,36,.94)'
  ctx.strokeStyle = '#8edbff88'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 14)
  ctx.fill()
  ctx.stroke()
}

function islandsDraw(ctx: CanvasRenderingContext2D, state: GameState) {
  const data = voyageData(state)
  ctx.save()
  // These are navigation landmarks, not a clickable menu. The cargo remains on
  // the boat and the player has to sail up to each jetty to interact with it.
  for (const island of state.entities.filter(
    (entity) => entity.kind === 'beacon',
  )) {
    ctx.fillStyle = '#487c70'
    ctx.beginPath()
    ctx.ellipse(island.x, island.y + 25, 108, 69, -0.12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d8bd85'
    ctx.beginPath()
    ctx.ellipse(island.x, island.y + 13, 93, 55, -0.12, 0, Math.PI * 2)
    ctx.fill()
    if (island.data?.lit) {
      ctx.strokeStyle = `${island.color ?? '#8edbff'}88`
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.arc(
        island.x,
        island.y - 30,
        56 + Math.sin(state.elapsed * 2) * 4,
        0,
        Math.PI * 2,
      )
      ctx.stroke()
    }
  }
  const closeToHarbor = distance(state.player, { x: 180, y: 490 }) < 280
  if (closeToHarbor || state.elapsed < data.chartUntil) {
    // Keep every row on screen even when the camera reaches a world edge.
    ctx.save()
    const camera = ctx.getTransform()
    const left = -camera.e / camera.a,
      top = -camera.f / camera.d
    const width = ctx.canvas.width / camera.a,
      span = ctx.canvas.height / camera.d
    const height = 92 + data.order.length * 30
    const scale = Math.min(1, (width - 20) / 400, (span * 0.43) / height)
    const rightSide = state.player.x - left < width / 2 && width > 840
    const below = state.player.y - top < height * scale + 70 && !rightSide
    ctx.translate(
      left + (rightSide ? width - 400 * scale - 12 : 12),
      top + (below ? span - height * scale - 12 : 12),
    )
    ctx.scale(scale, scale)
    const x = 0,
      y = 0
    panel(ctx, x, y, 400, height)
    ctx.fillStyle = '#d7efff'
    ctx.font = 'bold 18px sans-serif'
    const label = (key: string) => canvasLabel(ctx, key)
    ctx.fillText(
      label(
        data.mode === 'cargo'
          ? 'HARBOR DISPATCH'
          : data.mode === 'diary'
            ? 'THE STORM DIARY'
            : 'BLACKOUT CIRCUIT',
      ),
      x + 18,
      y + 30,
    )
    ctx.font = '14px sans-serif'
    ctx.fillStyle = '#a9c9dc'
    ctx.fillText(
      label('Remember this before leaving the harbor'),
      x + 18,
      y + 54,
    )
    ctx.font = '18px sans-serif'
    data.order.forEach((station, i) => {
      ctx.fillStyle = STATIONS[station].color
      const entry = data.manifest.find((item) => item.station === station)
      const line =
        data.mode === 'cargo'
          ? `${STATIONS[station].name}  —  ${label(CARGO[entry?.cargo ?? 0])}`
          : data.mode === 'diary'
            ? `${i + 1}. ${STATIONS[station].name}: ${label(EVENTS[i])}`
            : `${i + 1}. ${STATIONS[station].name} beacon`
      ctx.fillText(line, x + 18, y + 84 + i * 30, 364)
    })
    ctx.restore()
  }
  if (data.cargo.length) {
    const cargo = data.cargo[data.selected]
    ctx.fillStyle = CARGO_COLORS[cargo]
    ctx.fillRect(state.player.x - 11, state.player.y - 61, 22, 22)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 13px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(CARGO[cargo], state.player.x, state.player.y - 68)
  }
  if (data.mode === 'diary' && data.step) {
    ctx.fillStyle = '#ffe2a9'
    ctx.font = 'bold 13px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(
      `${data.step} recovered records`,
      state.player.x,
      state.player.y - 53,
    )
  }
  if (state.elapsed < data.radioUntil && data.radio) {
    ctx.strokeStyle = '#ffc56f'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(
      state.player.x,
      state.player.y,
      43 + (state.elapsed % 1) * 25,
      0,
      Math.PI * 2,
    )
    ctx.stroke()
  }
  ctx.restore()
}

export const islandsScene: AdventureScene = {
  domain: 'memory',
  title: 'The Lighthouse Isles',
  subtitle: 'Captain a cargo boat through a sea that needs its lights back.',
  accent: '#8edbff',
  biome: 0,
  camera: 'follow',
  controls:
    'Steer with WASD / arrows or click the sea. E: load, deliver, recover or activate. Q: change the cargo on deck.',
  brief: [
    'Read the physical harbor chart before sailing. Load crates by approaching them and pressing E.',
    'Sail around reefs and moving storms. Dock close to an island and use E; Q cycles your carried cargo.',
    'Listen to revised radio orders. Later voyages recover a storm diary and restore a memorized beacon circuit. Return home to finish.',
  ],
  create: createIslands,
  update: islandsUpdate,
  stats: (state) => {
    const data = voyageData(state)
    return [
      {
        label:
          data.mode === 'cargo'
            ? 'Deliveries'
            : data.mode === 'diary'
              ? 'Records'
              : 'Circuit',
        value: `${data.step}/${data.order.length}`,
      },
      {
        label: 'On deck',
        value: data.cargo.length
          ? CARGO[data.cargo[data.selected]]
          : data.mode === 'cargo'
            ? 'Empty'
            : 'Navigator',
      },
      {
        label: 'Destination',
        value: data.returning ? 'Lighthouse' : 'Recall your chart',
      },
    ]
  },
  actions: (state) => {
    const data = voyageData(state)
    return [
      ...(data.cargo.length
        ? [{ id: 'cycle-cargo', label: 'Change cargo', key: 'Q' }]
        : []),
      { id: 'recall-chart', label: 'Recall chart · aid' },
      ...(data.radio ? [{ id: 'replay-radio', label: 'Replay radio' }] : []),
    ]
  },
  draw: islandsDraw,
}

type Glyph = 0 | 1 | 2
interface RuneData {
  glyph: Glyph
  value: number
  orientation: number
}
interface SocketData {
  index: number
  glyph: Glyph
  orientation: number
  value: number
  sourceGlyph: Glyph
  sourceOrientation: number
  turn: number
  artifactId: string | null
  locked: boolean
}
interface VaultData {
  held: string | null
  solved: number
  hurtUntil: number
  opened: boolean
  hintUntil: number
  northLess: boolean
  eastDelta: number
  westDelta: number
}
const vaultData = (state: GameState) => state.data as unknown as VaultData
const socketData = (entity: GameEntity) => entity.data as unknown as SocketData
const runeData = (entity: GameEntity) => entity.data as unknown as RuneData
const mod4 = (value: number) => ((value % 4) + 4) % 4

function createVault(
  seed: number,
  audience: Audience,
  level: number,
): GameState {
  seed >>>= 0
  const state = baseState('reasoning', level, 'explorer')
  state.health = audience === 'junior' ? 7 : 5
  state.maxHealth = state.health
  state.player.speed = 235
  const glyphs = shuffled<Glyph>([0, 1, 2], seed + level * 83)
  const targetValues = [
    [1, 2, 4, 3],
    [2, 1, 3, 4],
    [3, 4, 2, 1],
    [4, 3, 1, 2],
  ][(seed >>> 0) % 4]
  const data: VaultData = {
    held: null,
    solved: 0,
    hurtUntil: 0,
    opened: false,
    hintUntil: 0,
    northLess: targetValues[0] < targetValues[2],
    eastDelta: targetValues[1] - targetValues[0],
    westDelta: targetValues[3] - targetValues[2],
  }
  state.data = { ...data }
  const socketPositions =
    level === 2
      ? [
          { x: 800, y: 280 },
          { x: 970, y: 500 },
          { x: 800, y: 730 },
          { x: 630, y: 500 },
        ]
      : [
          { x: 380, y: 250 },
          { x: 800, y: 270 },
          { x: 930, y: 780 },
        ]
  const sockets = socketPositions.map((position, index): GameEntity => {
    const glyph = level === 2 ? 0 : glyphs[index]
    const sourceOrientation = (seed + index * 3 + 32) % 4
    const turn = 1 + ((seed + index + 12) % 3)
    const orientation =
      level === 2 ? [2, 3, 0, 1][index] : mod4(sourceOrientation + turn)
    const socket: SocketData = {
      index,
      glyph,
      orientation,
      value: targetValues[index] ?? index + 1,
      sourceGlyph: level === 1 ? (((glyph + 2) % 3) as Glyph) : glyph,
      sourceOrientation,
      turn,
      artifactId: null,
      locked: false,
    }
    return {
      id: `socket-${index}`,
      kind: 'socket',
      ...position,
      w: 64,
      h: 58,
      interactive: true,
      color: ['#8edbff', '#c5a4ff', '#ffc56f', '#7de9b0'][index],
      label:
        level === 2
          ? ['North', 'East', 'South', 'West'][index]
          : `Seal ${index + 1}`,
      data: { ...socket },
    }
  })
  const count = sockets.length
  const artifacts = shuffled(
    Array.from({ length: count }, (_, index) => index),
    seed + 28,
  ).map((targetIndex, positionIndex): GameEntity => {
    const target = socketData(sockets[targetIndex])
    const rune: RuneData = {
      glyph: target.glyph,
      value: target.value,
      orientation: mod4(target.orientation + 1 + ((seed + positionIndex) % 2)),
    }
    return {
      id: `artifact-${targetIndex}`,
      kind: 'artifact',
      x: positionIndex % 2 ? 350 : 180,
      y: 470 + Math.floor(positionIndex / 2) * 280,
      w: 50,
      h: 50,
      color: '#b8a3ff',
      label:
        level === 2
          ? `Rune ${rune.value}`
          : ['Arrow relic', 'Fork relic', 'Hook relic'][rune.glyph],
      interactive: true,
      rotation: (rune.orientation * Math.PI) / 2,
      data: { ...rune },
    }
  })
  state.entities = [
    ...sockets,
    ...artifacts,
    {
      id: 'wall-a-n',
      kind: 'rock',
      x: 550,
      y: 190,
      w: 48,
      h: 380,
      solid: true,
      color: '#44465f',
    },
    {
      id: 'wall-a-s',
      kind: 'rock',
      x: 550,
      y: 820,
      w: 48,
      h: 360,
      solid: true,
      color: '#44465f',
    },
    {
      id: 'gate-a',
      kind: 'gate',
      x: 550,
      y: 510,
      w: 48,
      h: 260,
      solid: level !== 2,
      color: '#8edbff',
      label: level === 2 ? 'Open passage' : 'First seal passage',
      data: { open: level === 2 },
    },
    {
      id: 'wall-b-n',
      kind: 'rock',
      x: 1150,
      y: 190,
      w: 48,
      h: 380,
      solid: true,
      color: '#44465f',
    },
    {
      id: 'wall-b-s',
      kind: 'rock',
      x: 1150,
      y: 820,
      w: 48,
      h: 360,
      solid: true,
      color: '#44465f',
    },
    {
      id: 'gate-b',
      kind: 'gate',
      x: 1150,
      y: 510,
      w: 48,
      h: 260,
      solid: true,
      color: '#c5a4ff',
      label: 'Vault door',
      data: { open: false },
    },
    {
      id: 'exit',
      kind: 'portal',
      x: 1450,
      y: 500,
      w: 100,
      h: 120,
      interactive: true,
      color: '#7de9b0',
      label: 'Temple heart',
    },
    {
      id: 'inscription',
      kind: 'console',
      x: level === 2 ? 815 : 190,
      y: level === 2 ? 600 : 195,
      w: 85,
      h: 50,
      interactive: true,
      color: '#ffc56f',
      label: level === 2 ? 'Test the four seals' : 'Inscription stone',
    },
  ]
  if (level > 0) {
    state.entities.push({
      id: 'sentinel',
      kind: 'light',
      x: 850,
      y: 560,
      w: 48,
      h: 48,
      color: '#ff9c99',
      data: { hazard: true },
    })
  }
  state.objective =
    level === 0
      ? 'Read each transformation stone. Carry and rotate the matching relic into its seal, open the passages, and reach the temple heart.'
      : level === 1
        ? 'Infer the missing rune in each chamber’s pattern. Carry the transformed relic to its socket and reach the heart.'
        : 'Arrange four numbered runes to satisfy the vault inscriptions. Point every arrow inward, test the seals, and enter the heart.'
  state.message =
    'Walk beside a relic and press E to carry it. Q rotates the carried relic. E places it into a nearby seal. Read the stone diagrams.'
  return state
}

function openGate(state: GameState, id: string, effects: GameEffect[]) {
  const gate = state.entities.find((entity) => entity.id === id)
  if (!gate || gate.data?.open) return
  gate.solid = false
  gate.data = { open: true }
  gate.label = 'Passage open'
  effects.push(effect(gate, 'success', 'Passage opened', '#7de9b0'))
  changed(state)
}

function vaultDamage(state: GameState, effects: GameEffect[], message: string) {
  const data = vaultData(state)
  if (state.elapsed < data.hurtUntil) {
    changed(state, message)
    return
  }
  data.hurtUntil = state.elapsed + 1.3
  state.health--
  changed(state, message)
  effects.push(effect(state.player, 'hit', 'Rune feedback', '#ff9c99'))
  if (state.health <= 0) {
    state.phase = 'failed'
    changed(
      state,
      'The temple has gone quiet. Retry this chamber with new energy; earlier chambers remain complete.',
    )
  }
}

function balanceClues(data: VaultData) {
  return [
    'Use every rune 1, 2, 3 and 4 once.',
    'North + South = 5.',
    `East = North ${data.eastDelta > 0 ? '+ 1' : '− 1'}.`,
    `West = South ${data.westDelta > 0 ? '+ 1' : '− 1'}.`,
    `North is ${data.northLess ? 'smaller' : 'greater'} than South.`,
    'Point all four arrows toward the center.',
  ]
}

function vaultUpdate(
  state: GameState,
  input: GameInput,
  dt: number,
): GameEffect[] {
  const effects: GameEffect[] = []
  if (state.phase !== 'playing') return effects
  const data = vaultData(state)
  const held = state.entities.find((entity) => entity.id === data.held)
  if (held) {
    // Root movement uses the current speed on the next step. Carrying has weight.
    state.player.speed = 195
  } else state.player.speed = 235
  const sentinel = state.entities.find((entity) => entity.id === 'sentinel')
  if (sentinel && !data.opened) {
    sentinel.x = 850 + Math.sin(state.elapsed * 0.8) * 170
    sentinel.y = 555 + Math.cos(state.elapsed * 0.52) * 25
    if (distance(state.player, sentinel) < 42) {
      vaultDamage(
        state,
        effects,
        'The sentinel crossed your path. Watch its patrol and pass behind it; your carried relic is safe.',
      )
    }
  }
  // dt is intentionally not used for a hidden timer: this is an untimed world.
  void dt
  if (state.phase !== 'playing') return effects
  if (input.secondary || input.command === 'rotate') {
    if (held) {
      const rune = runeData(held)
      rune.orientation = mod4(rune.orientation + 1)
      if (state.metrics) state.metrics.rotations++
      held.rotation = (rune.orientation * Math.PI) / 2
      changed(
        state,
        'Relic rotated one quarter turn clockwise. E places it in a nearby seal.',
      )
      effects.push(effect(state.player, 'switch', 'Quarter turn', '#c5a4ff'))
    } else changed(state, 'Pick up a relic with E before rotating it.')
  }
  if (input.command === 'read-clues') {
    data.hintUntil = state.elapsed + 14
    changed(
      state,
      state.level === 2
        ? balanceClues(data).join(' ')
        : state.level === 1
          ? 'The top row demonstrates a transformation. Apply the same shape cycle and clockwise turn to the lower-left rune. Shape cycle: Arrow → Fork → Hook → Arrow.'
          : 'Each stone shows the same clockwise turn twice. Use its top example to work out the missing lower rune; rotate the matching relic before placing it.',
    )
    effects.push(effect(state.player, 'ping', 'Read inscription', '#ffc56f'))
  }
  if (!input.interact && input.command !== 'interact') return effects
  const target = nearest(state)
  if (!target) {
    changed(
      state,
      'Walk beside a relic, seal, inscription stone, or the temple heart to interact.',
    )
    return effects
  }
  if (target.id === 'exit') {
    if (!data.opened) {
      changed(
        state,
        'The temple heart is sealed. Solve the chamber’s rune seals first.',
      )
      return effects
    }
    state.phase = 'won'
    state.score += 120 + state.health * 10
    changed(
      state,
      'The temple heart awakens. You carried its logic through every chamber!',
    )
    effects.push(effect(target, 'success', 'Temple awakened', '#7de9b0'))
    return effects
  }
  if (target.id === 'inscription') {
    if (state.level !== 2) {
      data.hintUntil = state.elapsed + 14
      changed(
        state,
        state.level === 0
          ? 'A quarter-turn changes direction. Each seal’s upper arrow pair shows its rule; apply that turn to the lower rune. Carry with E; rotate with Q.'
          : 'Shape cycle: Arrow → Fork → Hook → Arrow. Each row uses the same shape step and clockwise turn. Complete the missing lower-right rune physically.',
      )
      effects.push(effect(target, 'ping', 'Transformation rule', '#ffc56f'))
      return effects
    }
    const sockets = state.entities.filter((entity) => entity.kind === 'socket')
    if (sockets.some((socket) => !socketData(socket).artifactId)) {
      changed(
        state,
        'Four seals need four physical runes. Carry a relic to each empty socket before testing the arrangement.',
      )
      return effects
    }
    const actual = sockets.map((socket) =>
      runeData(
        state.entities.find(
          (entity) => entity.id === socketData(socket).artifactId,
        )!,
      ),
    )
    const [north, east, south, west] = actual.map((rune) => rune.value)
    let issue = ''
    if (north + south !== 5) issue = 'North + South must equal 5.'
    else if (east !== north + data.eastDelta)
      issue = `East must equal North ${data.eastDelta > 0 ? '+ 1' : '− 1'}.`
    else if (west !== south + data.westDelta)
      issue = `West must equal South ${data.westDelta > 0 ? '+ 1' : '− 1'}.`
    else if (north < south !== data.northLess)
      issue = `North must be ${data.northLess ? 'smaller' : 'greater'} than South.`
    else if (
      actual.some((rune, index) => rune.orientation !== [2, 3, 0, 1][index])
    )
      issue = 'Every arrow must point inward, toward the center stone.'
    if (issue) {
      vaultDamage(
        state,
        effects,
        `The seals reject this arrangement: ${issue} Empty-handed E retrieves a placed rune so you can rearrange it.`,
      )
      return effects
    }
    for (const socket of sockets) socketData(socket).locked = true
    data.solved = sockets.length
    data.opened = true
    openGate(state, 'gate-b', effects)
    if (sentinel) sentinel.active = false
    changed(
      state,
      'All six inscriptions agree. The vault door is open; walk through it and activate the temple heart.',
    )
    effects.push(effect(target, 'success', 'Logic verified', '#7de9b0'))
    return effects
  }
  if (target.kind === 'artifact') {
    if (held) {
      changed(
        state,
        'Your hands are full. Place the relic in a socket before collecting another.',
      )
      return effects
    }
    data.held = target.id
    target.active = false
    changed(
      state,
      `${target.label} lifted. Q rotates it clockwise; E places it in a seal.`,
    )
    effects.push(effect(target, 'collect', 'Relic carried', '#c5a4ff'))
    return effects
  }
  if (target.kind !== 'socket') return effects
  const socket = socketData(target)
  if (socket.locked) {
    changed(
      state,
      'This seal is solved and anchored. Its passage remains open.',
    )
    return effects
  }
  if (socket.artifactId) {
    if (held) {
      changed(
        state,
        'This seal already holds a relic. Return with empty hands to retrieve it.',
      )
      return effects
    }
    data.held = socket.artifactId
    socket.artifactId = null
    changed(
      state,
      'Relic retrieved. Rotate it or carry it to another socket, then test the arrangement again.',
    )
    effects.push(effect(target, 'collect', 'Relic retrieved', '#c5a4ff'))
    return effects
  }
  if (!held) {
    changed(
      state,
      'This is an empty rune seal. Find a relic and carry it here with E.',
    )
    return effects
  }
  const rune = runeData(held)
  if (
    state.level !== 2 &&
    (rune.glyph !== socket.glyph || rune.orientation !== socket.orientation)
  ) {
    vaultDamage(
      state,
      effects,
      'The pattern does not match. The relic stays in your hands. Compare both rows of the stone and rotate with Q before trying again.',
    )
    return effects
  }
  socket.artifactId = held.id
  data.held = null
  if (state.level !== 2) {
    socket.locked = true
    data.solved++
    state.score += 40
    changed(
      state,
      `Seal ${socket.index + 1} restored. Its transformation fits both rows.`,
    )
    effects.push(effect(target, 'success', 'Seal restored', '#7de9b0'))
    if (socket.index === 0) openGate(state, 'gate-a', effects)
    if (data.solved === 3) {
      data.opened = true
      openGate(state, 'gate-b', effects)
      if (sentinel) sentinel.active = false
      state.objective =
        'Both passages are open. Walk to the temple heart in the east and press E to awaken it.'
      changed(
        state,
        'Every pattern is restored. Cross the vault door and awaken the temple heart.',
      )
    }
  } else {
    changed(
      state,
      'Rune placed. You can retrieve it with empty-handed E. Test all four at the center stone when ready.',
    )
    effects.push(effect(target, 'switch', 'Rune placed', '#c5a4ff'))
  }
  return effects
}

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: number,
  orientation: number,
  x: number,
  y: number,
  size: number,
  color: string,
  value?: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((orientation * Math.PI) / 2)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(3, size * 0.15)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (glyph === 0) {
    ctx.moveTo(0, size * 0.7)
    ctx.lineTo(0, -size * 0.65)
    ctx.moveTo(-size * 0.45, -size * 0.2)
    ctx.lineTo(0, -size * 0.7)
    ctx.lineTo(size * 0.45, -size * 0.2)
    ctx.moveTo(0, size * 0.35)
    ctx.lineTo(size * 0.35, size * 0.35)
  } else if (glyph === 1) {
    ctx.moveTo(0, size * 0.7)
    ctx.lineTo(0, -size * 0.1)
    ctx.lineTo(-size * 0.5, -size * 0.65)
    ctx.moveTo(0, -size * 0.1)
    ctx.lineTo(size * 0.5, -size * 0.65)
    ctx.moveTo(size * 0.5, -size * 0.65)
    ctx.lineTo(size * 0.5, -size * 0.2)
  } else {
    ctx.moveTo(-size * 0.4, size * 0.65)
    ctx.lineTo(-size * 0.4, -size * 0.65)
    ctx.lineTo(size * 0.45, -size * 0.65)
    ctx.lineTo(size * 0.45, 0)
    ctx.lineTo(0, 0)
  }
  ctx.stroke()
  ctx.restore()
  if (value) {
    ctx.save()
    ctx.fillStyle = '#fff2c9'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(value), x, y + 35)
    ctx.restore()
  }
}

function vaultDraw(ctx: CanvasRenderingContext2D, state: GameState) {
  const data = vaultData(state)
  ctx.save()
  // Mosaic avenues make the navigable route through two physical gates visible.
  ctx.strokeStyle = '#b8a3ff22'
  ctx.lineWidth = 60
  ctx.beginPath()
  ctx.moveTo(90, 510)
  ctx.lineTo(1490, 510)
  ctx.stroke()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#b8a3ff55'
  ctx.setLineDash([10, 16])
  ctx.stroke()
  ctx.setLineDash([])
  for (const socket of state.entities.filter(
    (entity) => entity.kind === 'socket',
  )) {
    const details = socketData(socket)
    if (state.level !== 2) {
      // Keep the inscription beside the seal, in the camera's center band.
      // A panel high above the first seal would sit underneath the mobile HUD.
      const x = socket.x - 224,
        y = socket.y - 70
      panel(ctx, x, y, 224, 142)
      ctx.fillStyle = '#d7efff'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        state.level === 0
          ? `SEAL ${details.index + 1} · SAME TURN`
          : `SEAL ${details.index + 1} · SAME RULE`,
        x + 112,
        y + 21,
      )
      const sampleGlyph: Glyph =
        state.level === 0 ? 0 : (((details.sourceGlyph + 1) % 3) as Glyph)
      drawGlyph(ctx, sampleGlyph, 0, x + 47, y + 54, 16, '#8edbff')
      drawGlyph(
        ctx,
        state.level === 0 ? sampleGlyph : (sampleGlyph + 1) % 3,
        details.turn,
        x + 170,
        y + 54,
        16,
        '#8edbff',
      )
      drawGlyph(
        ctx,
        details.sourceGlyph,
        details.sourceOrientation,
        x + 47,
        y + 109,
        16,
        '#ffc56f',
      )
      ctx.fillStyle = '#a9c9dc'
      ctx.font = '22px sans-serif'
      ctx.fillText('→', x + 109, y + 62)
      ctx.fillText('→', x + 109, y + 116)
      ctx.font = 'bold 26px sans-serif'
      if (state.tier === 'guided' && state.elapsed < data.hintUntil) {
        ctx.font = 'bold 15px sans-serif'
        ctx.fillText('↻ × ' + details.turn, x + 170, y + 116)
      } else ctx.fillText('?', x + 170, y + 118)
    }
    if (details.artifactId) {
      const artifact = state.entities.find(
        (entity) => entity.id === details.artifactId,
      )
      if (artifact) {
        const rune = runeData(artifact)
        drawGlyph(
          ctx,
          rune.glyph,
          rune.orientation,
          socket.x,
          socket.y - 10,
          23,
          details.locked ? '#7de9b0' : '#ffc56f',
          state.level === 2 ? rune.value : undefined,
        )
      }
    }
  }
  for (const artifact of state.entities.filter(
    (entity) => entity.kind === 'artifact' && entity.active !== false,
  )) {
    const rune = runeData(artifact)
    drawGlyph(
      ctx,
      rune.glyph,
      rune.orientation,
      artifact.x,
      artifact.y - 100,
      22,
      '#fff2c9',
      state.level === 2 ? rune.value : undefined,
    )
  }
  const held = state.entities.find((entity) => entity.id === data.held)
  if (held) {
    const rune = runeData(held)
    ctx.fillStyle = '#241d39'
    ctx.beginPath()
    ctx.arc(state.player.x + 48, state.player.y - 32, 28, 0, Math.PI * 2)
    ctx.fill()
    drawGlyph(
      ctx,
      rune.glyph,
      rune.orientation,
      state.player.x + 48,
      state.player.y - 35,
      21,
      '#ffc56f',
      state.level === 2 ? rune.value : undefined,
    )
  }
  if (state.level === 1) {
    panel(ctx, 585, 900, 490, 64)
    ctx.fillStyle = '#cbd9ee'
    ctx.font = 'bold 14px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SHAPE CYCLE: Arrow → Fork → Hook → Arrow', 830, 924)
    ctx.font = '13px sans-serif'
    ctx.fillText(
      'The top row’s turn and shape step also apply below.',
      830,
      947,
    )
  }
  if (state.level === 2) {
    panel(ctx, 570, 350, 480, 196)
    ctx.fillStyle = '#d7efff'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('THE FOUR SEALS — ALL CLUES MUST AGREE', 588, 378)
    ctx.font = '18px sans-serif'
    balanceClues(data).forEach((clue, index) =>
      ctx.fillText(clue, 588, 404 + index * 23),
    )
    ctx.strokeStyle = '#c5a4ff55'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(800, 305)
    ctx.lineTo(800, 705)
    ctx.moveTo(650, 500)
    ctx.lineTo(945, 500)
    ctx.stroke()
  }
  ctx.restore()
}

export const vaultScene: AdventureScene = {
  domain: 'reasoning',
  title: 'The Clockwork Temple',
  subtitle:
    'Carry the missing pieces through a temple built from transformations.',
  accent: '#c5a4ff',
  biome: 4,
  camera: 'follow',
  controls:
    'Walk with WASD / arrows or click the floor. E: pick up, place or activate. Q: rotate the carried relic clockwise.',
  brief: [
    'Find physical relics on their pedestals. Carry one with E and turn it with Q; its symbol rotates above your character.',
    'Read each stone’s two-row diagram. Apply the demonstrated transformation to the lower rune, then carry the answer to its socket.',
    'Solved seals open actual passages. Later chambers combine shape rules and four simultaneous constraints; reach the temple heart to finish.',
  ],
  create: createVault,
  update: vaultUpdate,
  stats: (state) => {
    const data = vaultData(state)
    const held = state.entities.find((entity) => entity.id === data.held)
    return [
      {
        label: 'Seals',
        value:
          state.level === 2
            ? `${state.entities.filter((entity) => entity.kind === 'socket' && socketData(entity).artifactId).length}/4 placed`
            : `${data.solved}/3 restored`,
      },
      { label: 'Carrying', value: held?.label ?? 'Empty hands' },
      { label: 'Vault', value: data.opened ? 'Door open' : 'Sealed' },
    ]
  },
  actions: (state) => [
    {
      id: 'rotate',
      label: 'Rotate relic',
      key: 'Q',
      disabled: !vaultData(state).held,
    },
    { id: 'read-clues', label: 'Read inscriptions' },
  ],
  draw: vaultDraw,
}
