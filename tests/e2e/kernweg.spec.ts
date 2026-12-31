import { expect, test } from '@playwright/test'
import { pruefeBarrierefreiheit } from './barrierefreiheit'

test.use({ locale: 'de-CH' })

test('Kernnutzen: gegen den Computer spielen, neu laden, beenden', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Spiel starten' }).click()
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await pruefeBarrierefreiheit(page)
  await page.getByRole('button', { name: 'Bereit' }).click()

  // Wer beginnt, ist Zufall. Der Computer schiesst, bis er danebentrifft.
  await expect(page.getByText(/Du bist dran/)).toBeVisible({ timeout: 25_000 })
  await page.getByRole('button', { name: 'A1, frei', exact: true }).click()
  const beschossen = page.getByRole('button', { name: /^A1, (daneben|Treffer)$/ })
  await expect(beschossen).toBeVisible()
  await pruefeBarrierefreiheit(page)

  await page.reload()
  await expect(beschossen).toBeVisible()

  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Spiel beenden' }).click()
  await expect(page.getByRole('heading', { name: 'Stell deine Schiffe auf' })).toBeVisible()
})

test('Spielfeld lässt sich mit den Pfeiltasten bedienen', async ({ page }) => {
  await page.goto('/computer')
  await page.getByRole('button', { name: 'A1, frei', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'B2, Schiff', exact: true })).toBeFocused()
})

test('Ton und Sprache bleiben nach dem Neuladen erhalten', async ({ page }) => {
  await page.goto('/computer')
  await page.getByRole('button', { name: /Ton an/ }).click()
  await page.getByLabel('Sprache').selectOption('en')
  await page.reload()
  await expect(page.getByRole('button', { name: /Sound off/ })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

for (const schema of ['light', 'dark'] as const) {
  test(`alle Seiten sind barrierefrei (${schema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: schema })
    for (const pfad of ['/', '/computer', '/spiel/ABC234', '/datenschutz', '/gibt-es-nicht']) {
      await page.goto(pfad)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await pruefeBarrierefreiheit(page)
    }
  })
}

test('Gefecht passt ohne Scrollen auf ein kleines Handy, und der Ton spielt', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 620 })
  await page.addInitScript(() => {
    const original = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...angaben) {
      document.documentElement.dataset.ton = this.context.state
      return original.apply(this, angaben)
    }
  })
  await page.goto('/computer')
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await page.getByRole('button', { name: 'Bereit' }).click()
  await expect(page.getByText(/Du bist dran/)).toBeVisible({ timeout: 25_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  for (const teil of [
    page.getByText(/Du bist dran/),
    page.getByRole('group', { name: 'Gegnerisches Meer' }),
    page.getByRole('img', { name: /^Dein Meer/ }),
    page.getByRole('button', { name: 'Spiel beenden' }),
  ]) {
    // Safari rundet den sichtbaren Anteil gekippter Flächen, darum zählen die Kanten selbst.
    await expect(teil).toBeInViewport({ ratio: 0.99 })
    const { x, y, width, height } = (await teil.boundingBox()) ?? {
      x: -1,
      y: 0,
      width: 0,
      height: 0,
    }
    expect(x).toBeGreaterThanOrEqual(0)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(x + width).toBeLessThanOrEqual(375)
    expect(y + height).toBeLessThanOrEqual(620)
  }
  // Die Zeilennummern enden dort, wo das Meer endet.
  const kleines = page.getByRole('img', { name: /^Dein Meer/ })
  const unten = (box: { y: number; height: number } | null) => (box ? box.y + box.height : 0)
  const nummern = await kleines.locator('xpath=preceding-sibling::div[1]').boundingBox()
  expect(Math.abs(unten(nummern) - unten(await kleines.boundingBox()))).toBeLessThan(1)
  await page.getByRole('button', { name: 'A1, frei', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-ton', 'running')
})

test('Die Kugel fliegt zum gewählten Feld, erst danach steht der Ausgang fest', async ({
  page,
}) => {
  await page.goto('/computer')
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await page.getByRole('button', { name: 'Bereit' }).click()
  await expect(page.getByText(/Du bist dran/)).toBeVisible({ timeout: 25_000 })
  // Im Browser messen: Zwischen zwei Playwright-Befehlen wäre die Kugel schon gelandet.
  const { abstand, vorher } = await page.evaluate(async () => {
    const feld = document.querySelector('button[aria-label^="G4,"]') as HTMLElement
    const mitte = (e: Element) => {
      const { x, y, width, height } = e.getBoundingClientRect()
      return { x: x + width / 2, y: y + height / 2 }
    }
    feld.click()
    const suche = () => document.querySelector('.animate-bogen > *')
    while (!suche()) await new Promise(requestAnimationFrame)
    const kugel = suche() as Element
    let ort = mitte(kugel)
    const vorher = feld.getAttribute('aria-label')
    while (kugel.isConnected) {
      ort = mitte(kugel)
      await new Promise(requestAnimationFrame)
    }
    const ziel = mitte(feld)
    return { vorher, abstand: Math.hypot(ort.x - ziel.x, ort.y - ziel.y) / feld.offsetWidth }
  })
  expect(vorher).toBe('G4, frei')
  expect(abstand).toBeLessThan(1)
  await expect(page.getByRole('button', { name: /^G4, (daneben|Treffer)$/ })).toBeVisible()
})

test('Ohne Bewegung kommt der Ausgang sofort', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/computer')
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await page.getByRole('button', { name: 'Bereit' }).click()
  await expect(page.getByText(/Du bist dran/)).toBeVisible({ timeout: 25_000 })
  await page.getByRole('button', { name: 'G4, frei', exact: true }).click()
  await expect(page.getByRole('button', { name: /^G4, (daneben|Treffer)$/ })).toBeVisible({
    timeout: 400,
  })
})
