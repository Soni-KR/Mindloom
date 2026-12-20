import { expect, type Page } from '@playwright/test'

export async function freezeGameClock(page: Page) {
  const time = new Date('2026-10-22T10:00:00Z')
  await page.clock.install({ time })
  // Mount the frame loop after installing the virtual animation clock, while
  // allowing route loading and the normal application startup timers to run.
  await page.reload()
  await expect(page.locator('.cg-shell canvas')).toBeVisible()
  const now = await page.evaluate(() => Date.now())
  await page.clock.pauseAt(new Date(now + 2000))
}

export async function savedExpedition(page: Page) {
  return page.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem('mindloom.quests')!,
      )['attention-control:junior'].save,
  )
}

// Read only the positions and signs actually painted in the world: permit
// badges, quarantine stripes, arrows and tow beams. This never reads the hidden
// eligibility flag, writes a save, or injects completion.
async function visibleConvoy(page: Page) {
  return page.evaluate(() => {
    const state = JSON.parse(
      localStorage.getItem('mindloom.quests')!,
    )['attention-control:junior'].save.data
    return {
      level: state.level as number,
      x: Number(
        document
          .querySelector('canvas[data-player-x]')
          ?.getAttribute('data-player-x'),
      ),
      y: Number(
        document
          .querySelector('canvas[data-player-y]')
          ?.getAttribute('data-player-y'),
      ),
      phase: document
        .querySelector('canvas[data-phase]')
        ?.getAttribute('data-phase'),
      ships: state.entities
        .filter(
          (entity: { kind: string; active?: boolean }) =>
            entity.kind === 'ship' && entity.active !== false,
        )
        .map(
          (entity: {
            id: string
            x: number
            y: number
            data: {
              badges: string
              quarantine: boolean
              direction: 'west' | 'north' | 'east'
              towing: boolean
            }
          }) => ({
            id: entity.id,
            x: entity.x,
            y: entity.y,
            badges: entity.data.badges,
            quarantine: entity.data.quarantine,
            direction: entity.data.direction,
            towing: entity.data.towing,
          }),
        ) as {
        id: string
        x: number
        y: number
        badges: string
        quarantine: boolean
        direction: 'west' | 'north' | 'east'
        towing: boolean
      }[],
    }
  })
}

// Fly the real interceptor, attach moving craft, and physically escort them to
// their beacon. All changes go through keyboard input and the shared runtime.
export async function completeJuniorObservatory(page: Page) {
  await page.setViewportSize({ width: 1000, height: 800 })
  await freezeGameClock(page)
  const game = page.locator('[data-expedition-game="attention-control"]')
  const canvas = game.locator('canvas')
  await game.getByRole('button', { name: 'Play expedition' }).click()
  for (let sector = 0; sector < 2; sector++) {
    const held = new Set<string>()
    await page.clock.runFor(150)
    for (let tick = 0; tick < 1100; tick++) {
      const convoy = await visibleConvoy(page)
      if (convoy.phase !== 'playing') break
      const { x, y } = convoy
      const tow = convoy.ships.find((ship) => ship.towing)
      const cleared = convoy.ships.find(
        (ship) =>
          !ship.quarantine &&
          (ship.badges === 'both' ||
            ship.badges === (convoy.level === 0 ? 'circle' : 'star')),
      )
      const target = tow
        ? {
            west: { x: 66, y: 300 },
            north: { x: 480, y: 78 },
            east: { x: 894, y: 300 },
          }[tow.direction]
        : (cleared ?? { x: 480, y: 550 })
      const dx = target.x - x
      const dy = target.y - y
      const keys = [
        ...(Math.abs(dx) > 15 ? [dx > 0 ? 'ArrowRight' : 'ArrowLeft'] : []),
        ...(Math.abs(dy) > 15 ? [dy > 0 ? 'ArrowDown' : 'ArrowUp'] : []),
      ]
      for (const key of held)
        if (!keys.includes(key)) {
          await page.keyboard.up(key)
          held.delete(key)
        }
      for (const key of keys)
        if (!held.has(key)) {
          await page.keyboard.down(key)
          held.add(key)
        }
      if ((tow || cleared) && Math.hypot(dx, dy) < 68)
        await page.keyboard.press('KeyE')
      await page.clock.runFor(
        !tow && !cleared ? 1400 : Math.hypot(dx, dy) > 240 ? 600 : 200,
      )
    }
    for (const key of held) await page.keyboard.up(key)
    await expect(canvas).toHaveAttribute('data-phase', 'won')
    await expect(game.locator('.cg-world-message')).toContainText(
      'Sector secure',
    )
    if (sector === 1) {
      await game.getByRole('button', { name: 'Enter fullscreen' }).click()
      await expect
        .poll(() =>
          page.evaluate(() =>
            document.fullscreenElement?.classList.contains('cg-shell'),
          ),
        )
        .toBe(true)
    }
    await game
      .getByRole('button', {
        name: sector === 0 ? 'Enter next sector' : 'Complete expedition',
      })
      .click()
    await page.clock.runFor(150)
  }
  await expect(canvas).toHaveAttribute('data-phase', 'complete')
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true)
  await expect(game).not.toHaveClass(/cg-fullscreen/)
  await expect(
    page.locator('.finish .primary'),
  ).toBeVisible()
  await page.clock.resume()
}

