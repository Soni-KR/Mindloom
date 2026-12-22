import type { Audience } from '../audience-policy'
import type {
  AdventureScene,
  GameEntity,
  GameInput,
  GameState,
  Vec2,
} from './types'
import { changed } from './types'
import { validTier, settings, type Tier } from './challenge'

export const EMPTY_INPUT: GameInput = {
  x: 0,
  y: 0,
  interact: false,
  secondary: false,
}
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value))
const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value))

export function overlapsCircle(
  entity: GameEntity,
  point: Vec2,
  radius: number,
) {
  const x = clamp(point.x, entity.x - entity.w / 2, entity.x + entity.w / 2)
  const y = clamp(point.y, entity.y - entity.h / 2, entity.y + entity.h / 2)
  return Math.hypot(x - point.x, y - point.y) < radius
}

export function movePlayer(
  state: GameState,
  input: Pick<GameInput, 'x' | 'y'>,
  dt: number,
) {
  const player = state.player
  const axis = state.autoMove ?? input
  const length = Math.hypot(axis.x, axis.y)
  const scale = length > 1 ? 1 / length : 1
  const targetX = axis.x * scale * player.speed
  const targetY = axis.y * scale * player.speed
  const acceleration = 1 - Math.exp(-16 * dt)
  player.vx += (targetX - player.vx) * acceleration
  player.vy += (targetY - player.vy) * acceleration
  if (Math.hypot(player.vx, player.vy) > 12)
    player.facing = Math.atan2(player.vy, player.vx)
  const solids = state.entities.filter(
    (entity) => entity.solid && entity.active !== false,
  )
  const dx = player.vx * dt,
    dy = player.vy * dt
  // Small substeps prevent even a boost from tunnelling through a thin gate.
  const steps = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (player.radius * 0.5)),
  )
  for (let index = 0; index < steps; index++) {
    const x = clamp(
      player.x + dx / steps,
      player.radius,
      state.width - player.radius,
    )
    if (
      !solids.some((entity) =>
        overlapsCircle(entity, { x, y: player.y }, player.radius),
      )
    )
      player.x = x
    else player.vx = 0
    const y = clamp(
      player.y + dy / steps,
      player.radius,
      state.height - player.radius,
    )
    if (
      !solids.some((entity) =>
        overlapsCircle(entity, { x: player.x, y }, player.radius),
      )
    )
      player.y = y
    else player.vy = 0
  }
}

export function stepGame(
  scene: AdventureScene,
  state: GameState,
  input: GameInput,
  dt: number,
  audience: Audience,
  seed: number,
) {
  if (state.phase !== 'playing') return []
  const frame = clamp(Number.isFinite(dt) ? dt : 0, 0, 1 / 20)
  const { x, y } = state.player
  const metrics: NonNullable<GameState['metrics']> = (state.metrics ??= {
    distance: 0,
    errors: 0,
    rotations: 0,
    actions: 0,
  })
  if (input.interact || input.secondary || input.command) metrics.actions++
  movePlayer(state, input, frame)
  metrics.distance += Math.hypot(x - state.player.x, y - state.player.y)
  state.elapsed += frame
  const effects = scene.update(state, input, frame, audience, seed)
  if (state.data.comfortable) metrics.cruise = true
  if (state.health <= 0 && state.phase === 'playing') {
    state.phase = 'failed'
    changed(
      state,
      'Your craft needs repairs. Retry this sector; earlier sectors remain saved.',
    )
  }
  return effects
}

export function enterSector(
  scene: AdventureScene,
  seed: number,
  audience: Audience,
  level: number,
  carriedScore = 0,
  tier?: Tier,
): GameState {
  const state = scene.create(seed, audience, level)
  state.score = finite(carriedScore) ? Math.max(0, carriedScore) : 0
  state.sectorEntryScore = state.score
  if (tier) {
    state.tier = tier
    if (state.domain === 'reasoning') {
      state.health += settings(state).hearts
      state.maxHealth = state.health
    }
  }
  return state
}

export function restartSector(
  scene: AdventureScene,
  state: GameState,
  audience: Audience,
  seed: number,
): GameState {
  // Replaying a sector discards that sector's earned points. Scores carried
  // from completed sectors survive; older saves without a checkpoint use zero.
  return enterSector(
    scene,
    seed,
    audience,
    state.level,
    state.sectorEntryScore,
    state.tier,
  )
}

function compatible(template: unknown, value: unknown, depth = 0): boolean {
  if (depth > 12) return false
  if (template === null)
    return (
      value === null ||
      finite(value) ||
      record(value) ||
      typeof value === 'string'
    )
  if (Array.isArray(template))
    return (
      Array.isArray(value) &&
      value.length < 1500 &&
      (template.length === 0 ||
        value.every((item) =>
          template.some((sample) => compatible(sample, item, depth + 1)),
        ))
    )
  if (record(template))
    return (
      record(value) &&
      Object.entries(template).every(
        ([key, item]) =>
          key in value && compatible(item, value[key], depth + 1),
      )
    )
  if (typeof template === 'number') return finite(value)
  return typeof template === typeof value
}

// Saves are local JSON, but a damaged nested array must not reach a scene's
// numeric simulation or make JSON.stringify throw on a cycle during restore.
function validJson(
  value: unknown,
  depth = 0,
  seen = new Set<object>(),
): boolean {
  if (depth > 14) return false
  if (value === null || typeof value === 'boolean') return true
  if (typeof value === 'number') return finite(value)
  if (typeof value === 'string') return value.length < 20000
  if (typeof value !== 'object' || seen.has(value)) return false
  seen.add(value)
  const entries = Array.isArray(value) ? value : Object.values(value)
  const valid =
    entries.length < 1500 &&
    entries.every((item) => validJson(item, depth + 1, seen))
  seen.delete(value)
  return valid
}

const spriteKinds = new Set([
  'explorer',
  'boat',
  'rover',
  'hovercraft',
  'ship',
  'tree',
  'rock',
  'gate',
  'rune',
  'beacon',
  'base',
  'crew',
  'crate',
  'socket',
  'console',
  'portal',
  'reef',
  'storm',
  'relay',
  'artifact',
  'packet',
  'light',
])
function validEntity(value: unknown): value is GameEntity {
  if (
    !record(value) ||
    typeof value.id !== 'string' ||
    !spriteKinds.has(value.kind as string)
  )
    return false
  if (
    !finite(value.x) ||
    !finite(value.y) ||
    Math.abs(value.x) > 12000 ||
    Math.abs(value.y) > 12000 ||
    !finite(value.w) ||
    !finite(value.h) ||
    value.w <= 0 ||
    value.h <= 0 ||
    value.w > 6000 ||
    value.h > 6000
  )
    return false
  return (
    ['solid', 'active', 'interactive'].every(
      (key) => value[key] === undefined || typeof value[key] === 'boolean',
    ) &&
    ['color', 'label', 'detail'].every(
      (key) => value[key] === undefined || typeof value[key] === 'string',
    ) &&
    (value.rotation === undefined || finite(value.rotation)) &&
    (value.data === undefined || record(value.data))
  )
}

export function restoreGame(
  scene: AdventureScene,
  raw: unknown,
  audience: Audience,
  seed: number,
): GameState | null {
  if (
    !record(raw) ||
    !validJson(raw) ||
    raw.runtime !== 'canvas-v1' ||
    raw.domain !== scene.domain ||
    (raw.tier !== undefined && !validTier(raw.tier)) ||
    !Number.isInteger(raw.level) ||
    (raw.level as number) < 0 ||
    (raw.level as number) >= (audience === 'junior' ? 2 : 3)
  )
    return null
  const template = scene.create(seed, audience, raw.level as number)
  if (
    !compatible(template, raw) ||
    !finite(raw.width) ||
    !finite(raw.height) ||
    raw.width < 100 ||
    raw.height < 100 ||
    raw.width > 6000 ||
    raw.height > 6000
  )
    return null
  if (
    !record(raw.player) ||
    !finite(raw.player.x) ||
    !finite(raw.player.y) ||
    !finite(raw.player.radius) ||
    !finite(raw.player.speed) ||
    raw.player.radius < 5 ||
    raw.player.radius > 80 ||
    raw.player.speed <= 0 ||
    raw.player.speed > 1400 ||
    raw.player.x < raw.player.radius ||
    raw.player.y < raw.player.radius ||
    raw.player.x > raw.width - raw.player.radius ||
    raw.player.y > raw.height - raw.player.radius ||
    !['explorer', 'boat', 'rover', 'hovercraft', 'ship'].includes(
      raw.player.kind as string,
    )
  )
    return null
  if (
    !Array.isArray(raw.entities) ||
    raw.entities.length > 600 ||
    !raw.entities.every(validEntity) ||
    new Set(raw.entities.map((entity) => entity.id)).size !==
      raw.entities.length
  )
    return null
  if (
    !finite(raw.maxHealth) ||
    raw.maxHealth <= 0 ||
    raw.maxHealth > 100 ||
    !finite(raw.health) ||
    raw.health > raw.maxHealth ||
    !finite(raw.elapsed) ||
    raw.elapsed < 0 ||
    !Number.isInteger(raw.revision) ||
    (raw.revision as number) < 0
  )
    return null
  if (
    raw.sectorEntryScore !== undefined &&
    (!finite(raw.sectorEntryScore) || raw.sectorEntryScore < 0)
  )
    return null
  if (
    raw.autoMove !== undefined &&
    raw.autoMove !== null &&
    (!record(raw.autoMove) ||
      !finite(raw.autoMove.x) ||
      !finite(raw.autoMove.y))
  )
    return null
  if (
    !['playing', 'paused', 'won', 'failed', 'complete'].includes(
      raw.phase as string,
    ) ||
    typeof raw.complete !== 'boolean' ||
    raw.complete !== (raw.phase === 'complete')
  )
    return null
  const metrics = raw.metrics
  if (
    metrics !== undefined &&
    (!record(metrics) ||
      ['distance', 'errors', 'rotations', 'actions'].some(
        (k) => !finite(metrics[k]) || metrics[k] < 0,
      ))
  )
    return null
  const restored = JSON.parse(JSON.stringify(raw)) as GameState
  if (restored.phase === 'playing') restored.phase = 'paused'
  restored.player.vx = 0
  restored.player.vy = 0
  restored.autoMove = null
  return restored
}

export function gameSnapshot(state: GameState): GameState {
  const saved = JSON.parse(JSON.stringify(state)) as GameState
  if (saved.phase === 'playing') saved.phase = 'paused'
  saved.player.vx = 0
  saved.player.vy = 0
  saved.autoMove = null
  return saved
}

export function finishSector(state: GameState, levels: number) {
  if (state.phase !== 'won') return false
  if (state.level + 1 < levels) return false
  state.phase = 'complete'
  state.complete = true
  changed(state)
  return true
}
