import type { Audience } from '../audience-policy'
import { seededOrder } from './types'

export type DispatchPhase =
  | 'briefing'
  | 'ready'
  | 'running'
  | 'feedback'
  | 'paused'
  | 'wave-result'
  | 'practice-result'
  | 'complete'

export interface DispatchState {
  complete: boolean
  phase: DispatchPhase
  wave: number
  index: number
  correct: number
  errors: number
  falseAlarms: number
  retries: number
  comfortable: boolean
  practice: boolean
  feedback: string
}

export const initialDispatchState = (): DispatchState => ({
  complete: false,
  phase: 'briefing',
  wave: 0,
  index: 0,
  correct: 0,
  errors: 0,
  falseAlarms: 0,
  retries: 0,
  comfortable: false,
  practice: false,
  feedback: '',
})

// A saved in-flight window is never resolved by time spent away from the page.
// Accepted responses remain saved; the next window starts only after Resume.
export function restoreDispatchState(data: DispatchState): DispatchState {
  return data.phase === 'running' || data.phase === 'feedback'
    ? {
        ...data,
        phase: 'paused',
        feedback: 'Your dispatch is saved. Resume when ready.',
      }
    : data
}

export type DispatchKind = 'attention' | 'speed'
export function dispatchWaveCount(audience: Audience) {
  return audience === 'junior' ? 2 : 3
}
export function dispatchLength(
  kind: DispatchKind,
  audience: Audience,
  wave: number,
  practice = false,
) {
  return practice
    ? 3
    : kind === 'attention'
      ? (audience === 'junior' ? 8 : 12) + wave * 2
      : (audience === 'junior' ? 10 : 16) + wave * 4
}
export function dispatchDuration(
  kind: DispatchKind,
  audience: Audience,
  state: DispatchState,
) {
  if (state.practice || state.comfortable)
    return kind === 'attention' ? 5000 : 7000
  return kind === 'attention'
    ? (audience === 'junior' ? 3800 : 3000) - state.wave * 250
    : (audience === 'junior' ? 5200 : 4200) - state.wave * 450
}
export function wavePassed(
  state: DispatchState,
  kind: DispatchKind,
  audience: Audience,
) {
  const total = dispatchLength(kind, audience, state.wave)
  return (
    state.index >= total &&
    state.correct / total >= 0.8 &&
    (kind === 'attention' ? state.falseAlarms <= 2 : state.errors < 4)
  )
}

export function startDispatch(
  state: DispatchState,
  practice = false,
): DispatchState {
  return {
    ...state,
    phase: 'running',
    practice,
    index: 0,
    correct: 0,
    errors: 0,
    falseAlarms: 0,
    feedback: '',
  }
}
export function resumeDispatch(state: DispatchState): DispatchState {
  return state.phase === 'paused' || state.phase === 'ready'
    ? { ...state, phase: 'running', feedback: '' }
    : state
}
export function advanceDispatch(
  state: DispatchState,
  kind: DispatchKind,
  audience: Audience,
): DispatchState {
  if (state.phase !== 'wave-result') return state
  if (!wavePassed(state, kind, audience))
    return {
      ...startDispatch(state),
      phase: 'ready',
      retries: state.retries + 1,
    }
  if (state.wave + 1 === dispatchWaveCount(audience))
    return { ...state, phase: 'complete', complete: true }
  return { ...startDispatch(state), phase: 'ready', wave: state.wave + 1 }
}

export function resolveDispatch(
  state: DispatchState,
  kind: DispatchKind,
  audience: Audience,
  correct: boolean,
  feedback: string,
  falseAlarm = false,
): DispatchState {
  if (state.phase !== 'running') return state
  const next = {
    ...state,
    index: state.index + 1,
    correct: state.correct + Number(correct),
    errors: state.errors + Number(!correct),
    falseAlarms: state.falseAlarms + Number(falseAlarm),
    feedback,
  }
  const finished =
    next.index >= dispatchLength(kind, audience, state.wave, state.practice)
  const overloaded = kind === 'speed' && !state.practice && next.errors >= 4
  return {
    ...next,
    phase:
      finished || overloaded
        ? state.practice
          ? 'practice-result'
          : 'wave-result'
        : 'feedback',
  }
}

export type Beacon = 'west' | 'north' | 'east'
export const BEACONS: readonly Beacon[] = ['west', 'north', 'east']
export const BEACON_ARROWS: Record<Beacon, string> = {
  west: '←',
  north: '↑',
  east: '→',
}
export interface ObservatorySignal {
  direction: Beacon
  badges: 'circle' | 'star' | 'both'
  quarantine: boolean
  flankers: Beacon[]
  canDock: boolean
}
export function observatorySignal(
  seed: number,
  wave: number,
  index: number,
  practice = false,
): ObservatorySignal {
  const value =
    (Math.imul(seed ^ (wave + 1), 1664525) + index * 1013904223) >>> 0
  const badges = (['circle', 'star', 'both'] as const)[value % 3]
  const quarantine = wave > 0 && (value >>> 5) % 5 === 0
  const permit =
    wave === 0
      ? badges !== 'star'
      : wave === 1
        ? badges !== 'circle'
        : badges === 'both'
  const direction = BEACONS[(value >>> 3) % 3]
  if (practice)
    return {
      direction: index === 2 ? 'east' : 'west',
      badges: index === 1 ? 'star' : 'circle',
      quarantine: false,
      flankers: ['east', 'east', 'west', 'east'],
      canDock: index !== 1,
    }
  return {
    direction,
    badges,
    quarantine,
    canDock: permit && !quarantine,
    flankers: seededOrder<Beacon>(
      ['west', 'east', 'north', BEACONS[(value >>> 7) % 3]],
      value,
    ),
  }
}
export const OBSERVATORY_RULES = [
  'Dock ships with a circle permit (●). A double permit also qualifies. Hold for star-only ships.',
  'Dock ships with a star permit (★). A double permit qualifies. Hold every quarantined ship.',
  'Dock only ships carrying BOTH permits (● + ★). Hold every quarantined ship.',
] as const

export const CITY_SYMBOLS = ['◆', '●', '▲', '✚', '■', '✦'] as const
export const CITY_SYMBOL_NAMES = [
  'diamond',
  'circle',
  'triangle',
  'cross',
  'square',
  'star',
] as const
export interface CityPacket {
  left: number[]
  right: number[]
  same: boolean
}
export function cityPacket(
  seed: number,
  wave: number,
  index: number,
  practice = false,
): CityPacket {
  let value =
    (Math.imul(seed ^ 0x9e3779b9, 1664525) +
      wave * 4099 +
      index * 1013904223) >>>
    0
  const length = practice ? 2 : 3 + wave
  const left: number[] = []
  for (let slot = 0; slot < length; slot++) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    left.push((value >>> 8) % CITY_SYMBOLS.length)
  }
  const same = practice ? index !== 1 : (value >>> 4) % 2 === 0
  const right = [...left]
  if (!same) {
    const changed = (value >>> 6) % length
    right[changed] =
      (right[changed] + 1 + ((value >>> 9) % 5)) % CITY_SYMBOLS.length
  }
  return { left, right, same }
}
