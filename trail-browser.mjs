import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import {
  generate,
  initial,
  step,
  solve,
  keys,
  count,
  skyXP,
} from './src/sky.js'
import { decode, starter, swap } from './src/islandCodes.js'
import { dateKey } from './src/season.js'
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1220, height: 910 },
  })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const saved = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('mindloom.sky')))
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const moves = (n) =>
    p
      .locator('.sky-status')
      .getByText(n + ' moves', { exact: true })
      .waitFor()
  await p.goto('http://localhost:5198/#quests')
  await p.locator('.sky-promo').click()
  await p.locator('.skyboard').waitFor()
  assert.equal(await p.locator('.sky-path button:disabled').count(), 8)
  await click('Hint')
  await p.locator('.sky-tile.clue .tiletop').click()
  await moves(1)
  await p.reload()
  await moves(1)
  await click('Undo')
  await moves(0)
  await click('Reset')
  const play = async (stage, daily = false, custom) => {
    const id = daily ? dateKey(Date.now()) : String(stage)
    const b = custom || generate(stage, daily ? id : 'campaign')
    let s = initial(b),
      i = 0
    const route = solve(b, s, true)
    for (const to of route) {
      const key = to === s.at ? 'w' : keys[b.cells[s.at].links.indexOf(to)]
      await p.keyboard.press(key)
      await moves(++i)
      s = step(b, s, to)
    }
    await click('Show shortest route')
    if (custom) return
    const data = await saved()
    assert.equal(data.records[id].stars, 3)
    assert.equal(data.records[id].moves, b.par)
    console.log(id, b.par, skyXP(data))
  }
  await play(0)
  await click('Reset')
  await play(0)
  assert.equal(skyXP(await saved()), 30)
  for (let i = 1; i < count; i++) {
    await click('Next island')
    await play(i)
  }
  await p.setViewportSize({ width: 320, height: 720 })
  await click('Daily puzzle')
  await moves(0)
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  await p.locator('.sky-inputs button:enabled').first().tap()
  await moves(1)
  await click('Undo')
  await play(5, true)
  assert.equal(skyXP(await saved()), 300)
  await p.goto('http://localhost:5198/#progress')
  await p.locator('.intel .runs').first().waitFor()
  assert.equal(await p.locator('.intel .runs article').count(), 11)
  await p.goto('http://localhost:5198/#research')
  await p.locator('.board-audit').waitFor()
  assert.equal(await p.locator('.board-audit .factor').count(), 9)
  await p.goto('http://localhost:5198/#workshop')
  const code = p.locator('#board-code')
  const input = p.locator('#import-code')
  assert.equal(await code.inputValue(), starter(0))
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  await input.fill('L1-0-2F783C')
  await click('Load')
  await p.getByText(/Check the code/).waitFor()
  assert.equal(await code.inputValue(), starter(0))
  await p.locator('[data-tile="2"] .tiletop').tap()
  await p.locator('[data-tile="5"] .tiletop').tap()
  const edited = swap(decode(starter(0)), 2, 5)
  assert.equal(await code.inputValue(), edited)
  await click('Undo')
  assert.equal(await code.inputValue(), starter(0))
  await click('Portals')
  assert.equal(await code.inputValue(), starter(6))
  await input.fill(edited)
  await click('Load')
  await p.reload()
  assert.equal(await code.inputValue(), edited)
  const before = await saved()
  await click('Test island')
  await play(0, false, decode(edited))
  await p.getByRole('button', { name: 'Back to editor' }).first().click()
  assert.equal(await code.inputValue(), edited)
  assert.deepEqual(await saved(), before)
  for (const lang of [1, 2]) {
    await p.evaluate(
      (lang) =>
        localStorage.setItem(
          'mindloom.settings',
          JSON.stringify({
            ...JSON.parse(localStorage.getItem('mindloom.settings')),
            lang,
          }),
        ),
      lang,
    )
    for (const view of ['workshop', 'trail', 'research']) {
      await p.goto('http://localhost:5198/#' + view)
      await p.reload()
      await p.waitForSelector(
        view === 'research' ? '.board-audit' : '.skyboard',
      )
      await p.evaluate(() => document.fonts.ready)
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        view + ' overflow, language ' + lang,
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log('Trail browser checks passed')
} finally {
  await browser.close()
}
