import { chromium, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { validateStudy } from './src/protocol.js'
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
try {
  const p = await browser.newPage({ viewport: { width: 1180, height: 940 } })
  const errors = []
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.method() !== 'GET' || r.url().includes('/api/')) errors.push(r.url())
  })
  const base = process.env.PACKAGED
    ? 'http://127.0.0.1:5217/'
    : 'http://localhost:5198/'
  const url = base + '?study=1'
  await p.goto(url)
  await p.waitForSelector('.study')
  const form = p.locator('.study form')
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'pilot.png', fullPage: true })
  await form.locator('button').click()
  await expect(p.locator('.study .game')).toHaveCount(0)
  await p.evaluate(() =>
    localStorage.setItem('mindloom.history', 'profile sentinel'),
  )
  for (const lang of ['2', '1', '0']) {
    await p.locator('.bar select').selectOption(lang)
    for (const width of [320, 1180]) {
      await p.setViewportSize({ width, height: 940 })
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThan(2)
    }
  }
  await form.locator('input').check()
  await form.locator('button').click()
  p.once('dialog', (d) => d.accept())
  await p.locator('.study .bar button').click()
  await expect(p.locator('main')).toContainText('Visit ended')
  await p.reload()
  await form.locator('input').check()
  await form.locator('button').click()
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  for (let i = 0; i < 36; i++) {
    await p.waitForSelector('.game')

    if (await p.getByRole('button', { name: 'Ready' }).count())
      await click('Ready')
    if (!i) await click('Hint')
    const length = (await p.locator('.digits').count())
      ? (await p.locator('.prompt').innerText()).trim().split(/\s+/).length
      : 1
    for (let j = 0; j < length; j++)
      await p.locator('.choices button').first().press('Enter')
    await click(i === 35 ? 'Finish' : 'Next')
    if (i === 17) await click('Continue')
  }
  await p.locator('input[type=range]').fill('35')
  await click('Continue')
  await click('Play expedition')
  await p.waitForTimeout(1500)
  await click('Continue')
  await form.locator('select').first().selectOption('4')
  await form.locator('button').click()
  const pending = p.waitForEvent('download')
  await click('Download my record')
  const file = await pending
  const text = readFileSync(await file.path(), 'utf8')
  const sample = JSON.parse(text)
  expect(validateStudy(sample)).toBeTruthy()
  expect(sample.ratings.ease).toBe(4)
  expect(sample.quest.seconds).toBeGreaterThan(0)
  expect(sample.forecastUsed).toBeTruthy()
  expect(sample.rows[0].hints).toBe(1)
  await click('Finish and clear')
  await expect(p.locator('main')).not.toContainText(sample.code)
  await p.goto(base + '?review=1')
  const upload = p.locator('input[type=file]')
  const payload = {
    name: 'sample.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  }
  await upload.setInputFiles([payload, { ...payload, name: 'copy.json' }])
  await expect(p.locator('[role=status]')).toContainText('Duplicate')
  await upload.setInputFiles(payload)
  await expect(p.locator('main')).toContainText('35 unassisted')
  await expect(p.locator('main')).not.toContainText(sample.code)
  await p.locator('select[aria-label=Block]').selectOption('repeat')
  await expect(p.locator('main')).toContainText('18 unassisted')
  await p.setViewportSize({ width: 320, height: 900 })
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThan(2)
  expect(await p.evaluate(() => JSON.stringify(localStorage))).toBe(
    '{"mindloom.history":"profile sentinel"}',
  )
  expect(errors).toEqual([])
  console.log(
    'Pilot consent, withdrawal, 36 responses, quest, private export, replay, duplicate handling, aggregate dashboard and profile isolation passed',
  )
} finally {
  await browser.close()
}
