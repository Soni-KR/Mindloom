import { chromium, expect } from '@playwright/test'
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
try {
  const p = await browser.newPage({ viewport: { width: 1250, height: 920 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  await p.goto('http://localhost:5198/#twin')
  await p.waitForSelector('.intel')
  await p.evaluate(() =>
    localStorage.setItem(
      'mindloom.history',
      JSON.stringify(
        Array.from({ length: 12 }, (_, i) => ({
          id: 1000 + i,
          d: 0,
          l: 2,
          ok: i % 4 !== 0,
          time: Date.now() - 86400000 * (12 - i),
          hints: 0,
          ms: 2300,
        })),
      ),
    ),
  )
  await p.reload()
  await p.locator('.intel select').first().selectOption('0')
  await p.locator('input[type=range]').first().fill('42')
  await expect(p.locator('.range')).toBeVisible()
  await expect(p.locator('.schedule button')).toHaveCount(7)
  await p.locator('[href="#research"]').first().click()
  await expect(p.locator('.barrow')).toHaveCount(7)
  await p.evaluate(() => document.fonts.ready)
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'evaluation.png', fullPage: true })
  await p.locator('.lab select').first().selectOption('Returning')
  await p.locator('.lab select').last().selectOption('brier')
  await p.locator('.barrow').first().click()
  await expect(p.locator('.lab .split h2').first()).toContainText('Fixed')
  const result = p.waitForEvent('download')
  await p.locator('.lab > .line button.link').click()
  expect((await result).suggestedFilename()).toBe('mindloom-evaluation.json')
  await p.goto('http://localhost:5198/#quests')
  await p.getByRole('button', { name: 'World map', exact: true }).click()
  await expect(p.locator('.world-atlas button')).toHaveCount(6)
  if (process.env.CAPTURE)
    await p.locator('.world-atlas').screenshot({ path: 'map.png' })
  await p.locator('.world-atlas button').first().click()
  await expect(p.locator('canvas[data-phase]')).toBeVisible()
  await p.goto('http://localhost:5198/#arcade')
  await expect(p.locator('.arc-list button')).toHaveCount(6)
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'arcade.png', fullPage: true })
  for (let i = 0; i < 6; i++) {
    await p.locator('.arc-list button').nth(i).click()
    await p.locator('.arc .primary').click()
    await expect(p.locator('.matrix')).toBeVisible()
    if (i === 1) {
      for (let j = 0; j < 5; j++)
        await p.getByRole('button', { name: '⊙', exact: true }).click()
      await expect(p.locator('.arc')).toContainText('Challenge cleared')
    }
    await p.locator('.arc section button.link').click()
  }
  await p.goto('http://localhost:5198/#progress')
  await expect(p.locator('.dayline')).toContainText('Shadow Watch')
  await p.locator('.pilot summary').last().click()
  for (const input of await p.locator('.pilot select').all())
    await input.selectOption('4')
  const fb = p.waitForEvent('download')
  await p.locator('.pilot .primary').click()
  expect((await fb).suggestedFilename()).toBe('mindloom-feedback.json')
  const before = await p.evaluate(() => JSON.stringify(localStorage))
  await p.goto('http://localhost:5198/?demo=1#twin')
  await expect(p.locator('main')).toContainText('Synthetic demo')
  await expect(p.locator('.range')).toBeVisible()
  if (process.env.CAPTURE) await p.screenshot({ path: 'forecast.png' })
  await p.locator('.face').click()
  await p.getByLabel('Scarf').selectOption('2')
  await p.getByRole('button', { name: 'Save profile' }).click()
  await expect(p.locator('.face svg [fill="#54e3d3"]')).toHaveCount(1)
  await p.goto('http://localhost:5198/?demo=1#progress')
  await p.locator('.pilot').waitFor()
  expect(await p.evaluate(() => JSON.stringify(localStorage))).toEqual(before)
  await p.goto('http://localhost:5198/#twin')
  for (const lang of [0, 1, 2]) {
    await p.locator('.settings').click()
    await p.locator('dialog[open] select').first().selectOption(String(lang))
    await p.locator('dialog[open] .primary').click()
    for (const width of [320, 390, 900, 1320]) {
      await p.setViewportSize({ width, height: 900 })
      for (const route of ['research', 'progress', 'twin', 'arcade']) {
        await p.goto('http://localhost:5198/#' + route)
        await p.waitForSelector(
          {
            arcade: '.arc-list',
            research: '.lab',
            progress: '.runs,.logbook',
            twin: '.schedule',
          }[route],
        )
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        expect(overflow, route + ' ' + lang + ' ' + width).toBeLessThan(2)
      }
    }
  }
  expect(errors).toEqual([])
  console.log(
    'Forecast, curriculum, evaluation, downloads and localized responsive layouts passed',
  )
} finally {
  await browser.close()
}
