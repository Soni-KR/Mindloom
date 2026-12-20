import { describe, it, expect } from 'vitest'
import { challenge, type Tier } from './challenge'
import { ADVENTURE_SCENES as worlds } from './scenes'
import {
  enterSector,
  restoreGame,
  restartSector,
  gameSnapshot,
  stepGame,
  EMPTY_INPUT,
} from './engine'
import type { AdventureScene } from './types'
import { profile } from '../../model.js'
const tiers: Tier[] = ['guided', 'steady', 'stretch']
const create = (scene: AdventureScene, tier: Tier) =>
  enterSector(scene, 73, 'junior', 0, 0, tier)
describe('Brain Twin sector selection', () => {
  it('requires enough evidence, excludes hints and unrelated domains', () => {
    const rows = Array.from({ length: 10 }, () => ({
      d: 0,
      l: 2,
      ok: true,
      hints: 0,
    }))
    expect(challenge(profile(rows)[0])).toBe('stretch')
    expect(challenge(profile(rows)[1])).toBe('guided')
    expect(challenge(profile(rows.slice(0, 3))[0])).toBe('steady')
    expect(challenge(profile(rows.map((r) => ({ ...r, hints: 1 })))[0])).toBe(
      'guided',
    )
    expect(challenge(profile(rows.map((r) => ({ ...r, ok: false })))[0])).toBe(
      'guided',
    )
    expect(challenge({ n: 10, mean: 2, sd: 1 })).toBe('guided')
  })
  it.each(Object.values(worlds))(
    'retains rules through restart and resume for $domain',
    (scene) => {
      for (const tier of tiers) {
        const state = create(scene, tier),
          save = gameSnapshot(state)
        expect(restoreGame(scene, save, 'junior', 73)?.tier).toBe(tier)
        expect(restartSector(scene, state, 'junior', 73).tier).toBe(tier)
        expect(
          restoreGame(scene, { ...save, tier: 'broken' }, 'junior', 73),
        ).toBeNull()
        const legacy = enterSector(scene, 73, 'junior', 0)
        expect(
          restoreGame(scene, gameSnapshot(legacy), 'junior', 73)?.phase,
        ).toBe('paused')
      }
    },
  )
  it('changes how long chart recall remains open', () => {
    expect(
      tiers.map((tier) => {
        const state = create(worlds.memory, tier)
        worlds.memory.update(
          state,
          { ...EMPTY_INPUT, command: 'recall-chart' },
          1 / 60,
          'junior',
          73,
        )
        return state.data.chartUntil
      }),
    ).toEqual([16, 10, 7])
  })
  it('changes the tolerance for incorrect seals without accumulating hearts on retry', () => {
    expect(
      tiers.map(
        (t) =>
          restartSector(
            worlds.reasoning,
            create(worlds.reasoning, t),
            'junior',
            73,
          ).health,
      ),
    ).toEqual([9, 7, 6])
  })
  it.each([worlds['attention-control'], worlds['processing-speed']])(
    'scales the $domain traffic clock without affecting player movement',
    (scene) => {
      const times = tiers.map((t) => {
        const state = create(scene, t)
        for (let i = 0; i < 10; i++)
          stepGame(scene, state, EMPTY_INPUT, 1 / 60, 'junior', 73)
        return Number(state.data.nextSpawn)
      })
      expect(times[0]).toBeGreaterThan(times[1])
      expect(times[1]).toBeGreaterThan(times[2])
    },
  )
  it.each([worlds.flexibility, worlds.planning])(
    'leaves more energy for the same $domain movement in guided play',
    (scene) => {
      const costs = tiers.map((t) => {
        const state = create(scene, t)
        if (scene.domain === 'planning') state.data.launched = true
        const energy = state.energy
        for (let i = 0; i < 10; i++)
          stepGame(scene, state, { ...EMPTY_INPUT, y: 1 }, 1 / 60, 'junior', 73)
        return energy - state.energy
      })
      expect(costs[0]).toBeGreaterThan(0)
      expect(costs[0]).toBeLessThan(costs[1])
      expect(costs[1]).toBeLessThanOrEqual(costs[2])
    },
  )
})
