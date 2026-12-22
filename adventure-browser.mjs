import { chromium, expect } from '@playwright/test'
import { completeJuniorObservatory } from './expedition-play.ts'
import { quests } from './src/journey.js'
import assert from 'node:assert/strict'
const b = await chromium.launch(process.env.EDGE ? { channel: 'msedge' } : {})
const url = 'http://localhost:5198/'
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1320, height: 930 } })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.setDefaultTimeout(4800)
  const click = (name, root = p) =>
    root.getByRole('button', { name, exact: true }).click()
  const shot = async (name) => {
    if (process.env.CAPTURE) {
      await p.waitForTimeout(220)
      await p.screenshot({ path: name + '.png', fullPage: true })
    }
  }
  await p.goto(url)
  await click('Get started')
  await p.locator('.tour input').first().fill('Sam')
  await p.locator('.tour').getByLabel('Headwear').selectOption('4')
  await click('Next')
  await click('Arcade', p.locator('.tour'))
  await click('Done')
  await click('Rest')
  await expect(p.locator('.friend [role=status]')).toContainText('rest')
  await click('Customize')
  await p.getByLabel('Jersey number').selectOption('12')
  await click('Save profile')
  await p.reload()
  await expect(p.locator('.host svg text')).toHaveText('12')
  await expect(p.locator('#root>div')).toHaveAttribute('data-theme', '1')
  await p.locator('.queststrip').click()
  await p.waitForSelector('.world')
  await shot('quests')
  for (const q of quests) {
    await p.locator('.world').nth(q.d).click()
    await expect(p.locator('.medal-board span')).toHaveCount(3)
    await click('Play expedition')
    const canvas = p.locator('canvas[data-phase]')
    await expect(canvas).toHaveAttribute('data-phase', 'playing')
    await expect(canvas).toHaveAttribute('data-tier', 'guided')
    await expect(p.locator('.cg-topbar svg text')).toHaveText('12')
    await canvas.focus()
    const y = Number(await canvas.getAttribute('data-player-y'))
    await p.keyboard.down('ArrowDown')
    await p.waitForTimeout(480)
    await p.keyboard.up('ArrowDown')
    if (q.d === 0) {
      assert.notEqual(Number(await canvas.getAttribute('data-player-y')), y)
      await shot('isles')
    }
    if (q.d === 2) await shot('canopy')
    await click('Settings')
    await expect(canvas).toHaveAttribute('data-phase', 'paused')
    await click('Done')
    await p.reload()
    await click('Resume game')
    await click('Pause game')
    if (q.d === 2) {
      const pixels = () => canvas.evaluate((c) => c.toDataURL())
      await p.waitForTimeout(350)
      const before = await pixels()
      await click('Profiles')
      await p.getByLabel('Headwear').selectOption('2')
      await p.getByLabel('Jersey 3', { exact: true }).click()
      await click('Save profile')
      await p.waitForTimeout(350)
      assert.notEqual(before, await pixels())
      await expect(canvas).toHaveAttribute('data-phase', 'paused')
    }
    for (const width of [320, 390, 1320]) {
      await p.setViewportSize({ width, height: 930 })
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )
      assert.ok(overflow < 2, q.name + ' overflow ' + width + ': ' + overflow)
    }
    await p.locator('.questgame a').first().click()
    await p.waitForSelector('.world')
    console.log('Played and resumed', q.name)
  }
  await click('Standard · 3')
  await p.locator('.world').first().click()
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'title',
  )
  await p.locator('.questgame a').first().click()
  await click('Junior · 2')
  await p.locator('.world').first().click()
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'paused',
  )
  await click('Profiles')
  await click('New profile')
  await p.locator('.profiles input').first().fill('Kim')
  await click('Save profile')
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'title',
  )
  await click('Profiles')
  await click('Sam')
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'paused',
  )
  await p.locator('a[href="#twin"]').click()
  await click('Start checkpoint')
  for (let i = 0; i < 18; i++) {
    if (await p.getByRole('button', { name: 'Ready' }).count())
      await click('Ready')
    assert.equal(await p.getByRole('button', { name: 'Hint' }).count(), 0)
    const n = (await p.locator('.digits').count()) ? 4 : 1
    for (let j = 0; j < n; j++)
      await p.locator('.choices button').first().click()
    await click(i === 17 ? 'Finish' : 'Next')
  }
  await click('Brain Twin')
  await expect(p.locator('.checks details')).toHaveCount(1)
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem('mindloom.history')).length,
    ),
    0,
  )
  await p.locator('.player select').selectOption('1')
  await expect(p.locator('.player .scores')).toContainText('%')
  await p.locator('a[href="#progress"]').click()
  await expect(p.locator('.dayline')).toContainText('Checkpoints 1')
  await expect(p.locator('.dayline')).toContainText('Quests 6')
  await p.locator('.logbook a[href="#quests/memory"]').click()
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'paused',
  )
  await p.locator('.questgame > button.link').click()
  for (let i = 0; i < 3; i++) {
    const digits = (await p.locator('.prompt').innerText()).trim().split(/\s+/)
    await click('Ready')
    for (const digit of digits) await click(digit, p.locator('.digits'))
    await click(i === 2 ? 'Finish' : 'Next')
  }
  await click('Back to quest')
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-tier',
    'guided',
  )
  await p.locator('.fit summary').click()
  await expect(p.locator('.fit')).toContainText('New sectors · Steady')
  console.log('Separate profiles, journal, checkpoint and adaptation passed')
  await click('Resume game')
  await click('Profiles')
  await expect(p.locator('canvas[data-phase]')).toHaveAttribute(
    'data-phase',
    'paused',
  )
  await p.keyboard.press('Escape')
  for (const [lang, resume, pause] of [
    ['1', 'Reprendre', 'Mettre en pause'],
    ['2', 'استئناف اللعب', 'إيقاف مؤقت'],
  ]) {
    await p.locator('.settings').click()
    await p.locator('dialog[open] select').first().selectOption(lang)
    await p.locator('dialog[open] .primary').click()
    await click(resume)
    await click(pause)
    await expect(p.locator('.cg-primary')).toContainText(resume)
  }
  console.log('Profile pause and French and Arabic controls passed')
  const end = await b.newPage()
  await end.goto(url + '#quests/attention-control')
  await completeJuniorObservatory(end)
  const medals = await end.evaluate(
    () =>
      JSON.parse(localStorage.getItem('mindloom.quests'))[
        'attention-control:junior'
      ].medals,
  )
  assert.equal(Object.keys(medals).length, 2)
  assert.ok(Object.values(medals).every((x) => x >= 1 && x <= 3))
  await end.locator('.finish .primary').click()
  await expect(end.locator('.game h1')).toHaveText('Target search')
  await end.getByRole('button', { name: 'Exit' }).click()
  await end.locator('a[href="#home"]').click()
  await expect(end.locator('.journey')).toContainText('110 XP')
  console.log('Two sectors to practice and unique XP passed')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
