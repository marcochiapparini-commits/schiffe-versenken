import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.use({ locale: 'de-CH' })

async function pruefeBarrierefreiheit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations).toEqual([])
}

test('Kernnutzen: Notiz anlegen, neu laden, löschen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Beispiel ansehen' }).click()
  await page.getByLabel('Titel').fill('Erste Notiz')
  await page.getByLabel('Text').fill('Bleibt nach dem Neuladen da')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Erste Notiz' })).toBeVisible()
  await pruefeBarrierefreiheit(page)

  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: '«Erste Notiz» löschen' }).click()
  await expect(page.getByText('Noch keine Notizen')).toBeVisible()
})

test('Sprachwechsel bleibt erhalten', async ({ page }) => {
  await page.goto('/konto')
  await page.getByLabel('Sprache').selectOption('en')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

for (const schema of ['light', 'dark'] as const) {
  test(`alle Seiten sind barrierefrei (${schema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: schema })
    for (const pfad of ['/', '/notizen', '/konto', '/datenschutz', '/gibt-es-nicht']) {
      await page.goto(pfad)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await pruefeBarrierefreiheit(page)
    }
  })
}
