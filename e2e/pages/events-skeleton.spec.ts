import { test, expect } from '../fixtures'
import { devices, type Browser, type Page } from '@playwright/test'
import { PAGES } from '../helpers/constants'
import { expectHydrated } from '../helpers/hydration'

// The /events skeletons (EventsSkeletons.tsx) must take the place of what
// replaces them, so Ludoya's answer only fills them in. With JavaScript off the
// streamed content never swaps in, so the page stays on its skeletons; with it
// on, the same page shows the real calendar and timeline. Every box is measured
// from the top of the beige content area (the banners above it are not
// skeletons on purpose). Ludoya fixtures: see events.spec.ts.

type Box = { x: number; y: number; width: number; height: number }

const TOLERANCE = 2

async function boxOf(page: Page, selector: string): Promise<Box> {
  return page.evaluate((sel) => {
    const content = document.querySelector('#main-content > div.bg-brand-beige')!.getBoundingClientRect()
    const el = document.querySelector(sel)
    if (!el) throw new Error(`missing ${sel}`)
    const r = el.getBoundingClientRect()
    return { x: r.x, y: r.y - content.y, width: r.width, height: r.height }
  }, selector)
}

async function open(browser: Browser, use: Parameters<Browser['newContext']>[0], javaScriptEnabled: boolean) {
  const context = await browser.newContext({ ...use, javaScriptEnabled, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto(PAGES.events)
  // Hydrated: the strip's position dots appear only after its first measure.
  if (javaScriptEnabled) await expectHydrated(page.locator('article button[aria-controls$="-panel"]').first())
  else await expect(page.locator('[data-events-skeleton="timeline"]')).toBeVisible()
  return { page, close: () => context.close() }
}

function expectClose(actual: Box, expected: Box, keys: (keyof Box)[], what: string) {
  for (const key of keys) {
    expect(Math.abs(actual[key] - expected[key]), `${what} ${key}: skeleton ${actual[key]} vs loaded ${expected[key]}`).toBeLessThanOrEqual(TOLERANCE)
  }
}

const SELECTORS = {
  weekHeading: { skeleton: '[data-skeleton-week] h2', loaded: 'section[aria-label] h2' },
  card: { skeleton: '[data-skeleton-card]', loaded: 'article' },
  cardHead: { skeleton: '[data-skeleton-card] > div:first-child', loaded: 'article > div:first-child' },
}

test.describe('events skeletons', () => {
  test('desktop: calendar and timeline keep the loaded layout', async ({ browser }) => {
    const use = { viewport: { width: 1440, height: 1000 } }
    const skeleton = await open(browser, use, false)
    const loaded = await open(browser, use, true)
    try {
      // The calendar is the real month grid: same box, only the event days change.
      expectClose(
        await boxOf(skeleton.page, '[data-events-skeleton="calendar"] section'),
        await boxOf(loaded.page, 'aside section[aria-labelledby]'),
        ['x', 'y', 'width', 'height'],
        'calendar'
      )
      expectClose(await boxOf(skeleton.page, SELECTORS.weekHeading.skeleton), await boxOf(loaded.page, SELECTORS.weekHeading.loaded), ['x', 'y', 'height'], 'week heading')
      // The date tile column and the line beside the cards.
      expectClose(await boxOf(skeleton.page, '[data-skeleton-tile]'), await boxOf(loaded.page, '[data-timeline-tile]'), ['x', 'y', 'width', 'height'], 'date tile')
      expectClose(await boxOf(skeleton.page, '[data-events-skeleton="timeline"] [data-timeline-rail]'), await boxOf(loaded.page, 'section[aria-label] [data-timeline-rail]'), ['x', 'width'], 'rail')
      expectClose(await boxOf(skeleton.page, SELECTORS.card.skeleton), await boxOf(loaded.page, SELECTORS.card.loaded), ['x', 'y', 'width'], 'first card')
      expectClose(await boxOf(skeleton.page, SELECTORS.cardHead.skeleton), await boxOf(loaded.page, SELECTORS.cardHead.loaded), ['height'], 'first card header')
      // Program covers: same grid, so the same card width.
      expectClose(await boxOf(skeleton.page, '[data-skeleton-card] li'), await boxOf(loaded.page, 'article [data-item-cover]'), ['x', 'width'], 'program cover')
    } finally {
      await skeleton.close()
      await loaded.close()
    }
  })

  test('mobile: day strip and timeline keep the loaded layout', async ({ browser }) => {
    const use = { ...devices['Pixel 5'] }
    const skeleton = await open(browser, use, false)
    const loaded = await open(browser, use, true)
    try {
      const strip = '[data-events-skeleton="timeline"] [data-skeleton-strip]'
      expectClose(await boxOf(skeleton.page, `${strip} h2`), await boxOf(loaded.page, '[data-day-strip] h2'), ['x', 'y', 'height'], 'strip title')
      expectClose(await boxOf(skeleton.page, `${strip} [data-skeleton-day]`), await boxOf(loaded.page, '[data-day-strip] ol a'), ['x', 'y', 'width', 'height'], 'strip day')
      expectClose(await boxOf(skeleton.page, SELECTORS.weekHeading.skeleton), await boxOf(loaded.page, SELECTORS.weekHeading.loaded), ['x', 'y', 'height'], 'week heading')
      expectClose(await boxOf(skeleton.page, SELECTORS.card.skeleton), await boxOf(loaded.page, SELECTORS.card.loaded), ['x', 'y', 'width'], 'first card')
      expectClose(await boxOf(skeleton.page, SELECTORS.cardHead.skeleton), await boxOf(loaded.page, SELECTORS.cardHead.loaded), ['height'], 'first card header')
      // Phones carry the date tile inside the card, beside the title.
      expectClose(await boxOf(skeleton.page, '[data-skeleton-card] [data-skeleton-card-tile]'), await boxOf(loaded.page, 'article [data-card-tile]'), ['x', 'y', 'width', 'height'], 'card tile')
      expectClose(await boxOf(skeleton.page, '[data-skeleton-card] li'), await boxOf(loaded.page, 'article [data-item-cover]'), ['x', 'width'], 'program cover')
    } finally {
      await skeleton.close()
      await loaded.close()
    }
  })
})
