import { expect, test, type Page } from '@playwright/test'
import { pruefeBarrierefreiheit } from '../e2e/barrierefreiheit'

const amZug = (page: Page) => page.getByText('Du bist am Zug')

async function stelleAuf(page: Page) {
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await page.getByRole('button', { name: 'Bereit' }).click()
}

test('Zwei Handys spielen eine ganze Partie', async ({ browser }) => {
  test.setTimeout(120_000)
  const neuesHandy = async () => {
    const kontext = await browser.newContext({ locale: 'de-CH' })
    return kontext.newPage()
  }
  const [anna, beat, dritte] = await Promise.all([neuesHandy(), neuesHandy(), neuesHandy()])

  await anna.goto('/')
  await anna.getByRole('button', { name: 'Neues Spiel erstellen' }).click()
  await expect(anna).toHaveURL(/\/spiel\/[2-9A-Z]{6}$/)
  await pruefeBarrierefreiheit(anna)
  const code = anna.url().slice(-6)
  // Anna stellt schon auf, bevor Beat da ist.
  await stelleAuf(anna)
  await expect(anna.getByText(/bis die andere Person beitritt/)).toBeVisible()

  await beat.goto('/')
  await beat.getByLabel('Code der anderen Person').fill(code.toLowerCase())
  await beat.getByRole('button', { name: 'Mitspielen' }).click()
  await pruefeBarrierefreiheit(beat)
  await beat.getByRole('button', { name: 'Mitspielen' }).click()
  await expect(anna.getByText(/stellt noch auf/)).toBeVisible()

  await dritte.goto(`/spiel/${code}`)
  await dritte.getByRole('button', { name: 'Mitspielen' }).click()
  await expect(dritte.getByText(/schon zwei Personen/)).toBeVisible()

  await stelleAuf(beat)
  await Promise.race([amZug(anna).waitFor(), amZug(beat).waitFor()])

  // Beide schiessen der Reihe nach alle Felder ab, bis jemand gewinnt.
  const naechstes = new Map([
    [anna, 0],
    [beat, 0],
  ])
  const fertig = (page: Page) => page.getByText(/^(Gewonnen!|Verloren)$/)
  let neuGeladen = false
  while (!(await fertig(anna).isVisible())) {
    const page = (await amZug(anna).isVisible()) ? anna : beat
    if (!(await amZug(page).isVisible())) {
      await anna.waitForTimeout(20)
      continue
    }
    const nr = naechstes.get(page) as number
    naechstes.set(page, nr + 1)
    const ort = `${String.fromCharCode(65 + (nr % 10))}${Math.floor(nr / 10) + 1}`
    await page.getByRole('button', { name: `${ort}, frei`, exact: true }).click()
    await expect(
      page.getByRole('button', { name: new RegExp(`^${ort}, (daneben|Treffer|versenkt)$`) }),
    ).toBeVisible()
    if (nr === 5 && !neuGeladen) {
      neuGeladen = true
      await beat.reload()
      await expect(beat.getByRole('heading', { name: 'Gegnerisches Meer' })).toBeVisible()
    }
  }
  await expect(fertig(beat)).toBeVisible()
  const ergebnisse = [await fertig(anna).innerText(), await fertig(beat).innerText()]
  expect(ergebnisse.sort()).toEqual(['Gewonnen!', 'Verloren'])
  await pruefeBarrierefreiheit(anna)
})
