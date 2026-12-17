import { test, expect } from '../fixtures'
import { PAGES, TEXT } from '../helpers/constants'

// The save of the form with the editor user lives in profile-details.spec.ts, in the serial
// group with every other test that writes e2e-editor.

test.describe('Profile edit', () => {
  test('loads profile edit form', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    await expect(page.locator('#first_name')).toBeVisible()
    await expect(page.locator('#last_name')).toBeVisible()
    await expect(page.locator('#phone')).toBeVisible()
    await expect(page.locator('#dni')).toBeVisible()
    await expect(page.locator('#postal_code')).toBeVisible()
    await expect(page.locator('#ludoya_username')).toBeVisible()
    await expect(page.locator('#bgg_username')).toBeVisible()
  })

  test('email is read-only', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    // Email is displayed as a div, not an input
    const emailInput = page.locator('input#email')
    await expect(emailInput).toHaveCount(0)
  })

  test('has cancel button linking to profile', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    const cancelLink = page.locator('a[href*="/profile"]').filter({ hasText: TEXT.profile_edit_save }).or(
      page.locator('a[href*="/profile"]').last()
    )
    await expect(cancelLink).toBeVisible()
  })

  // Rejected by the server before any write, so the shared member is safe to use.
  test('shows a translated error for an invalid postal code', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    await page.locator('#postal_code').fill('8221')
    await page.locator('button[type="submit"]').click()
    await expect(page.getByText('Codi postal no vàlid. Ha de tenir 5 xifres.')).toBeVisible()
    await expect(page).toHaveURL(/\/profile\/edit/)
  })

  test('shows section headers', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    await expect(page.getByText(TEXT.profile_section_personal)).toBeVisible()
    await expect(page.getByText(TEXT.profile_section_gaming)).toBeVisible()
    await expect(page.getByText(TEXT.profile_section_membership)).toBeVisible()
  })

  test('newsletter checkbox is visible', async ({ memberPage: page }) => {
    await page.goto(PAGES.profileEdit)
    await expect(page.locator('input[name="newsletter"]')).toBeVisible()
  })
})
