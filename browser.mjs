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
  await p.locator('dialog[open] select').nth(1).selectOption('6')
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
  await click('Radar')
  assert.equal(await p.locator('.plot circle[r="5"]').count(), 6)
  await p.locator('.plot g[role=button]').nth(2).press('Enter')
  assert.equal(await p.locator('.detail h2').innerText(), 'Flexibility')
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'radar.png', fullPage: true })
  await p.locator('nav a').nth(4).click()
  await p.waitForSelector('.heat')
  assert.equal(await p.locator('.heat button').count(), 28)
  assert.equal(await p.locator('.matrix button').count(), 365)
  await p.locator('.matrix button').last().press('ArrowUp')
  assert.equal(
    await p.locator('.matrix button').nth(363).getAttribute('aria-pressed'),
    'true',
  )
  await p.locator('.matrix button').nth(363).press('ArrowDown')
  const downloaded = p.waitForEvent('download')
  await click('Download card')
  const card = await downloaded
  assert.match(card.suggestedFilename(), /Explorer.svg/)
  const source = await (
    await import('node:fs/promises')
  ).readFile(await card.path(), 'utf8')
  assert.equal(
    await p.evaluate(
      (x) =>
        new DOMParser().parseFromString(x, 'image/svg+xml').documentElement
          .nodeName,
      source,
    ),
    'svg',
  )
  assert.equal(await p.locator('.award.won').count(), 2)
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'progress.png', fullPage: true })
  await p.locator('.domainrow').nth(1).click()
  await p.locator('.analytics .heat button').first().click()
  await click('Profiles')
  await click('New profile')
  await p.getByLabel('Your name').fill('Sam')
  await p.getByLabel('Headwear').selectOption('2')
  await p.getByLabel('Jersey number').selectOption('23')
  await click('Save profile')
  await p.locator('nav a').first().click()
  await p.waitForSelector('.host')
  assert.match(await p.locator('h1').innerText(), /Sam/)
  assert.equal(await p.locator('.host > span:last-child').innerText(), 'Sam')
  assert.match(await p.locator('.journey').innerText(), /0 XP/)
  await p.reload()
  await p.waitForSelector('.host')
  assert.equal(await p.locator('.host svg text').textContent(), '23')
  await click('Profiles')
  await click('Explorer')
  assert.match(await p.locator('.journey').innerText(), /180 XP/)
  await p.locator('.plot g[role=button]').last().click()
  assert.equal(await p.locator('.detail h2').innerText(), 'Planning')
  await p.locator('nav a').nth(3).click()
  await p.locator('.coach input[type=text]').fill('Why this exercise?')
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

    await p.locator('dialog[open] select').first().selectOption(String(lang))
    await p.locator('dialog[open] input').first().check()
    await p.locator('dialog[open] .primary').click()
    for (const width of [375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (let i = 0; i < 5; i++) {
        await p.locator('nav a').nth(i).click()
        await p
          .locator('nav a')
          .nth(i)
          .locator('xpath=self::*[@aria-current="page"]')
          .waitFor()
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
