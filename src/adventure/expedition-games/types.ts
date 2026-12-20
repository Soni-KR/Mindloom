import type { Audience } from '../audience-policy'
import type { CognitiveDomain } from '../audience-policy'

// Adventure saves contain game progress only; no cognitive observations or XP.
export interface ExpeditionSave {
  version: 1 | 2
  gameId: CognitiveDomain
  complete: boolean
  data: Record<string, unknown>
}

export interface ExpeditionGameProps {
  audience: Audience
  seed: number
  saved?: ExpeditionSave
  onSave: (save: ExpeditionSave) => void
}

export function expeditionSeed(id: string) {
  let seed = 2166136261
  for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  return seed >>> 0
}

export function seededOrder<T>(items: readonly T[], seed: number): T[] {
  const result = [...items]
  let value = seed >>> 0
  for (let index = result.length - 1; index > 0; index--) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    const other = value % (index + 1)
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

