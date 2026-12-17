import { test, expect } from '../fixtures'
import { PAGES } from '../helpers/constants'

test.describe('Home page, signed-in member', () => {
  test('the hero button sends a member to the events', async ({ memberPage: page }) => {
    await page.goto(PAGES.home)
    const cta = page.locator('#hero').getByRole('link', { name: /Mira què juguem aquesta setmana/ })
    await expect(cta).toBeVisible({ timeout: 10_000 })
    await expect(cta).toHaveAttribute('href', '/events')
  })

  test('the "join us" button sends a member to their area', async ({ memberPage: page }) => {
    await page.goto(PAGES.home)
    const cta = page.locator('#join-us').getByRole('link', { name: /Ves a la meva zona/ })
    await expect(cta).toHaveAttribute('href', '/profile', { timeout: 10_000 })
    await expect(page.locator('#join-us').getByRole('link', { name: /Registra't/ })).toHaveCount(0)
  })

  test('the /about buttons send a member to their area', async ({ memberPage: page }) => {
    await page.goto(PAGES.about)
    const links = page.locator('main').getByRole('link', { name: /Ves a la meva zona/ })
    await expect(links).toHaveCount(2, { timeout: 10_000 })
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', '/profile')
  })
})
