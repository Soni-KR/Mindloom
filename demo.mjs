import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
const p = await browser.newPage({ viewport: { width: 1440, height: 1120 } })
const proc = spawn(
  process.env.FFMPEG || 'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-framerate',
    '5',
    '-i',
    '-',
    '-vf',
    'fps=25,format=yuv420p',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '18',
    '-movflags',
    '+faststart',
    'Mindloom-demo.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const end = once(proc, 'exit')
try {
  p.setDefaultTimeout(4000)
  await p.goto('http://localhost:5198')
  await p.waitForSelector('.hero')
  await p.evaluate(() => document.fonts.ready)
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  async function frame(seconds, caption) {
    if (caption)
      await p.evaluate((text) => {
        let bar =
          document.querySelector('#caption') || document.createElement('div')
        bar.id = 'caption'
        bar.textContent = text
        bar.style.cssText =
          'position:fixed;bottom:0;left:0;width:100%;box-sizing:border-box;padding:26px 30px;background:#211f38;text-align:center;color:white;font:700 25px "Manrope Variable";z-index:99999;direction:ltr;pointer-events:none'
        document.body.append(bar)
      }, caption)
    await p.waitForTimeout(185)
    const pic = await p.screenshot()
    for (let i = 0; i < Math.round(seconds * 5); i++)
      if (!proc.stdin.write(pic)) await once(proc.stdin, 'drain')
  }
  await frame(
    5,
    'Mindloom  /  Short, free cognitive exercises for people who want practice at their own pace.',
  )
  await click('Skip')
  await click('Profiles')
  await p.getByLabel('Your name').fill('Sam')
  await p.getByLabel('Jersey number').selectOption('10')
  await p.getByLabel('Headwear').selectOption('2')
  await frame(
    4,
    'Each local profile has its own custom explorer, settings and practice history.',
  )
  await click('Save profile')
  await click('Settings')
  await p.locator('dialog[open] select').first().selectOption('2')
  await p.locator('dialog[open] select').nth(1).selectOption('1')
  await p.locator('dialog[open] .primary').click()
  await frame(
    5,
    'Choose Arabic, French or English. Change text size, contrast, motion and session length.',
  )
  await p.locator('.settings').click()
  await p.locator('dialog[open] select').first().selectOption('0')
  await click('Done')
  await frame(
    4,
    'Let’s try a one-minute session. No account or payment required.',
  )
  await p.locator('.queststrip').click()
  await p.waitForSelector('.world')
  await frame(
    5,
    'Six playable worlds pair real-time games with separate adaptive practice.',
  )
  await p.locator('.world').first().click()
  await p.locator('.fit summary').click()
  await frame(
    5,
    'The Brain Twin adjusts each new sector. Here, Guided gives more time to remember the chart.',
  )
  await p.locator('.fit summary').click()
  await click('Play expedition')
  await p.locator('canvas[data-phase]').focus()
  await frame(
    2,
    'Your explorer pilots the boat. Load cargo and remember each island’s delivery.',
  )
  await p.keyboard.down('ArrowDown')
  for (let i = 0; i < 16; i++) {
    if (i === 2) {
      await p.keyboard.up('ArrowDown')
      await p.keyboard.press('e')
      await p.keyboard.down('ArrowRight')
    }
    if (i === 10) {
      await p.keyboard.up('ArrowRight')
      await p.keyboard.down('ArrowDown')
    }
    await frame(0.2)
  }
  await p.keyboard.up('ArrowDown')
  await click('Pause game')
  await frame(
    4,
    'Each profile can resume its own adventures. New sectors earn XP and level up your explorer.',
  )
  await nav(0)
  await click('Start session')
  for (let i = 0; i < 3; i++) {
    const digits = (await p.locator('.prompt').innerText()).trim().split(/\s+/)
    await frame(
      i ? 1.8 : 4,
      i
        ? 'Each round brings a new sequence.'
        : 'Memorize the sequence. You decide when to hide it.',
    )
    await click('Ready')
    await frame(1.2, 'Recall the digits in order, using a keyboard or touch.')
    if (i === 1) digits.reverse()
    for (const x of digits) {
      await click(x)
      await frame(0.6)
    }
    await frame(
      2.6,
      i === 1
        ? 'A mistake updates the estimate too.'
        : 'Response time is recorded separately. Only unassisted answers update the model.',
    )
    await click(i === 2 ? 'Finish' : 'Next')
  }
  await frame(3, 'Every response stays in this browser.')
  await click('Brain Twin')
  await p.locator('.intel select').first().selectOption('0')
  await frame(
    6,
    'The Bayesian model estimates performance and uncertainty. Untested domains stay blank.',
  )
  await p.locator('.intel input[type=range]').fill('38')
  await frame(
    5,
    'Explore a longer break. The model gives older evidence less weight and shows the uncertainty.',
  )
  await p.locator('a[href="#research"]').first().click()
  await p.locator('.barrow').first().waitFor()
  await frame(
    7,
    'Across 60,000 held-out simulated answers, calibration error fell from 2.95% to 1.05%. Accuracy changed little.',
  )
  await p
    .locator('.barrow')
    .first()
    .evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await frame(
    7,
    'In our earlier simulation, 48.3% of adaptive trials hit the target challenge range, versus 31.6% with a simple rule.',
  )
  await p.locator('.lab select').last().selectOption('mae')
  await frame(
    6,
    'The simple rule still estimated skill more accurately. Testing with real volunteers comes next.',
  )
  await nav(1)
  await click('Radar')
  await p
    .locator('button')
    .filter({ hasText: 'Radar' })
    .first()
    .evaluate((e) => e.scrollIntoView({ block: 'start' }))
  await frame(
    5,
    'The dot shows your estimate. The shaded segment shows uncertainty for that skill.',
  )
  async function nav(i) {
    await p.locator('nav a').nth(i).click()
  }
  await p.locator('.checks').scrollIntoViewIfNeeded()
  await frame(
    4,
    'Fixed-level checkpoints track separate results without changing the adaptive model.',
  )
  await nav(2)
  await frame(
    5,
    'Mindloom compares 30 choices across six domains and five difficulty levels.',
  )
  await nav(3)
  await frame(
    6,
    'The coach explains the recommendation using model evidence. An optional local AI routes questions.',
  )
  await click('What should I practice?')
  await frame(
    5,
    'The plan balances expected information gain, challenge, practice needs, preference and variety.',
  )
  await nav(4)
  await frame(
    5,
    'Daily activity and milestones reward participation. XP stays separate from performance.',
  )
  await p.locator('.player').scrollIntoViewIfNeeded()
  await frame(
    5,
    'Every explorer has a player card with six skill estimates and a separate checkpoint view.',
  )
  await p.locator('.runs').scrollIntoViewIfNeeded()
  await frame(
    5,
    'Each world tracks attempts locally. Repeated failures unlock support without changing practice scores.',
  )
  await p.locator('details:not(.pilot details) summary').last().click()
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await frame(
    5,
    'Review the session, including difficulty and timing. These are practice estimates, not clinical scores.',
  )
  await nav(5)
  await p.locator('a[href="#arcade"]').click()
  await p.locator('.arc-list').waitFor()
  await frame(
    5,
    'Six quick games provide shorter challenges alongside the immersive quests.',
  )
  await nav(0)
  await frame(
    5,
    'The next session now starts in a different domain. Mindloom adapts as you practice.',
  )
} finally {
  proc.stdin.end()
  await browser.close()
  console.log('encoder', await end)
}
