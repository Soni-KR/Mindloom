import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1080 } })
  p.setDefaultTimeout(4000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('http://localhost:5198')
  const click = async (name) =>
    p.getByRole('button', { name, exact: true }).click()
  await p.waitForSelector('nav')
  await p.evaluate(() => document.fonts.ready)
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'home.png', fullPage: true })
  await click('Settings')
  await p.locator('select').nth(1).selectOption('6')
  await click('Done')
  await click('Start session')
  for (let i = 0; i < 18; i++) {
    if (await p.getByRole('button', { name: 'Ready' }).count())
      await click('Ready')
    if (i === 0) await click('Hint')
    const digit = await p.locator('.digits').count()
    let count = digit
      ? (await p.locator('.prompt').innerText()).split(' ').length
      : 1
    while (count--) await p.locator('.choices button').first().press('Enter')
    await click(i === 17 ? 'Finish' : 'Next')
  }
  assert.equal(await p.locator('h1').innerText(), 'Session complete')
  await click('Brain Twin')
  await p.reload()
  await p.waitForSelector('.grid')
  assert.equal(await p.locator('.track i').count(), 6)
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem('mindloom.history')).length,
    ),
    18,
  )
  await p.locator('nav a').nth(3).click()
  await p.locator('input[type=text]').fill('Why this exercise?')
  await click('Ask')
  await p.waitForFunction(
    () => document.querySelector('form [role=status]').textContent !== '…',
    null,
    { timeout: 35000 },
  )
  assert.equal(
    await p.locator('form [role=status]').innerText(),
    'Why this exercise?',
  )
  for (const lang of [0, 1, 2]) {
    await p.locator('.settings').click()

    await p.locator('dialog select').first().selectOption(String(lang))
    await p.locator('dialog input').first().check()
    await p.locator('dialog .primary').click()
    for (const width of [375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (let i = 0; i < 5; i++) {
        await p.locator('nav a').nth(i).click()
        const extra = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        assert.ok(extra <= 1, JSON.stringify({ lang, width, i, extra }))
        if (lang === 2 && width === 375 && i === 0 && process.env.CAPTURE)
          await p.screenshot({ path: 'mobile.png', fullPage: true })
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('All six exercises and responsive pages passed')
} finally {
  await browser.close()
}
