import { it, expect } from 'vitest'
import { ADVENTURE_SCENES } from './scenes'
import { translate } from './language'
it('translates all initial world objectives without changing simulation state', () => {
  for (const scene of Object.values(ADVENTURE_SCENES))
    for (const level of [0, 1, 2]) {
      const { objective, message } = scene.create(73, 'standard', level)
      expect(translate(0, objective)).toEqual(objective)
      for (const l of [1, 2]) {
        expect(translate(l, objective)).not.toEqual(objective)
        if (level === 0) expect(translate(l, message)).not.toEqual(message)
      }
    }
})
it('keeps task counts visible in both languages', () => {
  for (const lang of [1, 2]) {
    expect(translate(lang, 'Escort 5 cleared ships · 3/5 delivered')).toContain(
      '3/5',
    )
    expect(
      translate(
        lang,
        'Battery loaded. 2 crates aboard. Q changes the crate on deck.',
      ),
    ).toContain('2')
  }
})
