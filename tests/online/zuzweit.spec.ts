import { expect, test, type Page } from '@playwright/test'
import { pruefeBarrierefreiheit } from '../e2e/barrierefreiheit'

const amZug = (page: Page) => page.getByText(/Du bist dran/)

async function stelleAuf(page: Page) {
  await page.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await page.getByRole('button', { name: 'Bereit' }).click()
}

test('Zwei Handys spielen eine ganze Partie', async ({ browser }) => {
  test.setTimeout(90_000)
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

  // Der Test liest Beats Aufstellung ab, damit die Partie kurz bleibt und Anna sicher gewinnt.
  await beat.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  const orte = async (zustand: string) => {
    const namen = await beat
      .getByRole('button', { name: new RegExp(`^[A-J][0-9]+, ${zustand}$`) })
      .evaluateAll((felder) => felder.map((feld) => feld.getAttribute('aria-label') ?? ''))
    return namen.map((name) => name.split(',')[0] as string)
  }
  const schiffe = await orte('Schiff')
  const wasser = await orte('frei')
  expect(schiffe).toHaveLength(17)
  await beat.getByRole('button', { name: 'Bereit' }).click()
  await Promise.race([amZug(anna).waitFor(), amZug(beat).waitFor()])

  // Anna schiesst zuerst einmal daneben, danach trifft sie. Beat schiesst der Reihe nach.
  const alle = Array.from(
    { length: 100 },
    (_, i) => `${String.fromCharCode(65 + (i % 10))}${Math.floor(i / 10) + 1}`,
  )
  const plan = new Map([
    [anna, [wasser[0] as string, ...schiffe]],
    [beat, alle],
  ])
  const fertig = (page: Page) => page.getByText(/(Gewonnen!|Verloren)$/)
  let neuGeladen = false
  while (!(await fertig(anna).isVisible())) {
    const page = (await amZug(anna).isVisible()) ? anna : beat
    if (!(await amZug(page).isVisible())) {
      await anna.waitForTimeout(20)
      continue
    }
    const ort = plan.get(page)?.shift() as string
    await page.getByRole('button', { name: `${ort}, frei`, exact: true }).click()
    await expect(
      page.getByRole('button', { name: new RegExp(`^${ort}, (daneben|Treffer|versenkt)$`) }),
    ).toBeVisible()
    if (page === beat && !neuGeladen) {
      neuGeladen = true
      await beat.reload()
      await expect(beat.getByRole('heading', { name: 'Gegnerisches Meer' })).toBeVisible()
    }
  }
  expect(neuGeladen).toBe(true)
  await expect(fertig(beat)).toBeVisible()
  await expect(anna.getByText('Gewonnen!')).toBeVisible()
  await expect(beat.getByText('Verloren')).toBeVisible()
  await pruefeBarrierefreiheit(anna)

  // Revanche: Erst wenn beide wollen, geht es ohne neuen Link von vorn los.
  await beat.getByRole('button', { name: 'Revanche', exact: true }).click()
  await expect(beat.getByText(/Revanche angefragt/)).toBeVisible()
  await expect(anna.getByText('Die andere Person will eine Revanche!')).toBeVisible()
  await pruefeBarrierefreiheit(anna)
  await anna.getByRole('button', { name: 'Annehmen' }).click()
  await Promise.all([stelleAuf(anna), stelleAuf(beat)])
  await Promise.race([amZug(anna).waitFor(), amZug(beat).waitFor()])
  await expect(anna.getByText(/versenkt!/)).toBeHidden()
  expect(anna.url()).toContain(code)

  // Hört Beat auf, erfährt es Anna und kann ohne Rückfrage neu beginnen.
  beat.once('dialog', (frage) => void frage.accept())
  await beat.getByRole('button', { name: 'Spiel beenden' }).click()
  await expect(beat).toHaveURL(/\/$/)
  await expect(anna.getByText('Der Gegner hat aufgehört')).toBeVisible()
  await pruefeBarrierefreiheit(anna)
  await anna.getByRole('button', { name: 'Neues Spiel', exact: true }).click()
  await expect(anna).toHaveURL(/\/$/)
})
