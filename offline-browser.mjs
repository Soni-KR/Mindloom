import { preview } from 'vite'
import { chromium, expect } from '@playwright/test'
const server = await preview({
  preview: { host: '127.0.0.1', port: 4298, strictPort: true },
})
const browser = await chromium.launch(
  process.env.EDGE ? { channel: 'msedge' } : {},
)
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(6000)
  await p.goto('http://127.0.0.1:4298/?demo=1#progress')
  await p.waitForSelector('.pilot')
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await p.context().setOffline(true)
  for (const [slug, sel] of [
    ['research', '.barrow'],
    ['arcade', '.arc-list'],
    ['trail', '.skyboard'],
    ['workshop', '.workshop .skyboard'],
    ['quests/memory', 'canvas[data-phase]'],
    ['twin', '.schedule'],
  ]) {
    await p.goto('http://127.0.0.1:4298/?demo=1#' + slug)
    await p.reload()
    await expect(p.locator(sel).first()).toBeVisible()
  }
  for (const [path, sel] of [
    ['?study=1', '.study form'],
    ['?review=1', 'input[type=file]'],
  ]) {
    await p.goto('http://127.0.0.1:4298/' + path)
    await expect(p.locator(sel)).toBeVisible()
  }
  console.log(
    'Production service worker loaded research, arcade, trail, workshop, canvas and forecasts offline',
  )
} finally {
  await browser.close()
  await server.close()
}
