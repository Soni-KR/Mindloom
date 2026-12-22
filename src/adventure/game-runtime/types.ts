import type { Audience } from '../audience-policy'
import type { CognitiveDomain } from '../audience-policy'

export type Vec2 = { x: number; y: number }
export type GamePhase = 'playing' | 'paused' | 'won' | 'failed' | 'complete'
export type SpriteKind =
  | 'explorer'
  | 'boat'
  | 'rover'
  | 'hovercraft'
  | 'ship'
  | 'tree'
  | 'rock'
  | 'gate'
  | 'rune'
  | 'beacon'
  | 'base'
  | 'crew'
  | 'crate'
  | 'socket'
  | 'console'
  | 'portal'
  | 'reef'
  | 'storm'
  | 'relay'
  | 'artifact'
  | 'packet'
  | 'light'
export interface GameEntity {
  id: string
  kind: SpriteKind
  x: number
  y: number
  w: number
  h: number
  color?: string
  label?: string
  detail?: string
  solid?: boolean
  active?: boolean
  interactive?: boolean
  rotation?: number
  data?: Record<string, unknown>
}
export interface GamePlayer extends Vec2 {
  vx: number
  vy: number
  facing: number
  speed: number
  radius: number
  kind: 'explorer' | 'boat' | 'rover' | 'hovercraft' | 'ship'
}
export interface GameState {
  tier?: import('./challenge').Tier
  metrics?: {
    distance: number
    errors: number
    rotations: number
    cruise?: boolean
    actions: number
  }
  runtime: 'canvas-v1'
  complete: boolean
  domain: CognitiveDomain
  level: number
  phase: GamePhase
  width: number
  height: number
  player: GamePlayer
  entities: GameEntity[]
  health: number
  maxHealth: number
  energy: number
  score: number
  sectorEntryScore?: number
  elapsed: number
  objective: string
  message: string
  revision: number
  data: Record<string, unknown>
  autoMove?: Vec2 | null
}
export interface GameInput {
  x: number
  y: number
  interact: boolean
  secondary: boolean
  command?: string
  pointer?: Vec2 & { pressed: boolean }
}
export interface GameEffect extends Vec2 {
  type: 'collect' | 'hit' | 'success' | 'switch' | 'boost' | 'ping'
  text?: string
  color?: string
}
export interface GameAction {
  id: string
  label: string
  key?: string
  active?: boolean
  disabled?: boolean
}
export interface GameStat {
  label: string
  value: string | number
}
export interface GameReadout {
  title: string
  lines: string[]
}
export interface AdventureScene {
  domain: CognitiveDomain
  title: string
  subtitle: string
  accent: string
  biome: number
  camera?: 'fixed' | 'follow'
  controls: string
  brief: readonly string[]
  create: (seed: number, audience: Audience, level: number) => GameState
  update: (
    state: GameState,
    input: GameInput,
    dt: number,
    audience: Audience,
    seed: number,
  ) => GameEffect[]
  stats: (state: GameState) => GameStat[]
  readout?: (state: GameState) => GameReadout
  actions?: (state: GameState) => GameAction[]
  draw?: (ctx: CanvasRenderingContext2D, state: GameState, time: number) => void
}

export function baseState(
  domain: CognitiveDomain,
  level: number,
  kind: GamePlayer['kind'],
  width = 1600,
  height = 1000,
): GameState {
  return {
    runtime: 'canvas-v1',
    complete: false,
    domain,
    level,
    phase: 'playing',
    width,
    height,
    player: {
      x: 160,
      y: height / 2,
      vx: 0,
      vy: 0,
      facing: 0,
      speed: 230,
      radius: 18,
      kind,
    },
    entities: [],
    health: 5,
    maxHealth: 5,
    energy: 100,
    score: 0,
    elapsed: 0,
    objective: '',
    message: '',
    revision: 0,
    data: {},
  }
}
export function distance(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
export function nearest(
  state: GameState,
  kind?: SpriteKind,
  range = 105,
): GameEntity | undefined {
  return state.entities
    .filter(
      (e) => e.active !== false && e.interactive && (!kind || e.kind === kind),
    )
    .map((e) => ({ e, d: distance(e, state.player) }))
    .filter((x) => x.d <= range)
    .sort((a, b) => a.d - b.d)[0]?.e
}
export function changed(state: GameState, message?: string) {
  state.revision++
  if (message) state.message = message
}
export function effect(
  entity: Vec2,
  type: GameEffect['type'],
  text?: string,
  color?: string,
): GameEffect {
  return { x: entity.x, y: entity.y, type, text, color }
}
