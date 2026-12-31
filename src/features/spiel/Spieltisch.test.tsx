import { afterEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { computerPartie } from './computerPartie'
import { PartieFehler, type Partie } from './partie'
import { felderVon, koordinate, zufallsflotte, type Schiff, type Sicht } from './regeln'
import { Spieltisch } from './Spieltisch'

afterEach(() => vi.restoreAllMocks())

const zeige = (partie: Partie) =>
  render(<Spieltisch partie={partie} titel="Test" verlasse={() => {}} />)

function legeStandAn(meine: number[] = []) {
  const computer: Schiff[] = zufallsflotte()
  const stand = { version: 1, ich: zufallsflotte(), computer, meine, seine: [], ichAmZug: true }
  localStorage.setItem('partie-computer', JSON.stringify(stand))
  return computer
}

it('stellt von Hand auf, dreht und weist unmögliche Plätze ab', async () => {
  const seite = await zeige(computerPartie())
  const feld = (name: string) => seite.getByRole('button', { name, exact: true })

  await feld('H1, frei').click()
  await expect.element(seite.getByText('Hier passt das Schiff nicht.')).toBeVisible()
  await feld('A1, frei').click()
  await expect.element(feld('E1, Schiff')).toBeVisible()

  await seite.getByRole('button', { name: 'Senkrecht drehen' }).click()
  await feld('J1, frei').click()
  await expect.element(feld('J4, Schiff')).toBeVisible()
  await expect.element(seite.getByRole('button', { name: 'Bereit' })).toBeDisabled()

  await seite.getByRole('button', { name: 'Zufällig aufstellen' }).click()
  await seite.getByRole('button', { name: 'Bereit' }).click()
  await expect.element(seite.getByText(/ist dran|bist dran/)).toBeVisible()
})

// 17 Schüsse, und jede Kugel braucht ihre Flugzeit.
it('zeigt Treffer, Versenkt und den Sieg', { timeout: 40_000 }, async () => {
  const computer = legeStandAn()
  const seite = await zeige(computerPartie())
  const felder = computer.flatMap(felderVon)
  for (const [i, feld] of felder.entries()) {
    await seite.getByRole('button', { name: `${koordinate(feld)}, frei`, exact: true }).click()
    if (i === 0) await expect.element(seite.getByText(/Treffer! Du darfst nochmals/)).toBeVisible()
    if (i === 4) await expect.element(seite.getByText(/: versenkt!/)).toBeVisible()
  }
  await expect.element(seite.getByText(/Gewonnen!$/)).toBeVisible()
})

it('lässt nach einem Fehlschuss den Computer ran', async () => {
  const belegt = legeStandAn().flatMap(felderVon)
  const leer = Array.from({ length: 100 }, (_, i) => i).find((f) => !belegt.includes(f)) as number
  const seite = await zeige(computerPartie())
  await seite.getByRole('button', { name: `${koordinate(leer)}, frei`, exact: true }).click()
  await expect.element(seite.getByText(/der Gegner ist dran/)).toBeVisible()
  await expect.element(seite.getByText(/^Der Gegner (schiesst|trifft)/)).toBeVisible()
})

it('meldet Netzfehler beim Laden und beim Schiessen', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  legeStandAn()
  const partie = computerPartie()
  const stand = vi.fn(partie.stand).mockRejectedValueOnce(new Error('Netz weg'))
  const schiessen = vi.fn().mockRejectedValue(new Error('Netz weg'))
  const seite = await zeige({ ...partie, stand, schiessen })
  await seite.getByRole('button', { name: 'Nochmals versuchen' }).click()
  await seite.getByRole('button', { name: 'A1, frei' }).click()
  await expect.element(seite.getByText(/Prüfe die Verbindung/)).toBeVisible()
})

it('erklärt, wenn es die Partie nicht mehr gibt', async () => {
  const stand = () => Promise.reject(new PartieFehler('nicht_gefunden'))
  const seite = await zeige({ ...computerPartie(), stand })
  await expect.element(seite.getByText(/gibt es nicht mehr/)).toBeVisible()
  await expect.element(seite.getByRole('button', { name: 'Neues Spiel' })).toBeVisible()
})

it('fragt nach einer Revanche und beginnt erst, wenn beide wollen', async () => {
  const computer = legeStandAn()
  localStorage.setItem(
    'partie-computer',
    JSON.stringify({
      ...(JSON.parse(localStorage.getItem('partie-computer') ?? '') as object),
      meine: computer.flatMap(felderVon),
    }),
  )
  const basis = computerPartie()
  const fertig = await basis.stand()
  let melde: (sicht: Sicht) => void = () => {}
  const seite = await zeige({
    ...basis,
    stand: () => Promise.resolve({ ...fertig, revanche: { ich: false, gegner: false } }),
    revanche: () =>
      Promise.resolve({ ...fertig, version: 2, revanche: { ich: true, gegner: false } }),
    beobachte(neu) {
      melde = neu
      return () => {}
    },
  })
  await seite.getByRole('button', { name: 'Revanche', exact: true }).click()
  await expect.element(seite.getByText(/Revanche angefragt/)).toBeVisible()
  await expect.element(seite.getByText(/Gewonnen!$/)).toBeVisible()
  melde({ ...fertig, version: 3, phase: 'aufstellen', ichBereit: false, meineSchuesse: [] })
  await expect.element(seite.getByText('Stell deine Schiffe auf')).toBeVisible()
})

it('sagt in jeder Phase, wenn der Gegner aufgehört hat', async () => {
  legeStandAn()
  const basis = computerPartie()
  const sicht = await basis.stand()
  let melde: (sicht: Sicht) => void = () => {}
  const seite = await zeige({
    ...basis,
    beobachte(neu) {
      melde = neu
      return () => {}
    },
  })
  const feld = seite.getByRole('button', { name: 'A1, frei' })
  await expect.element(feld).toBeEnabled()
  melde({ ...sicht, version: 2, gegnerWeg: true })
  await expect.element(seite.getByText(/Der Gegner hat aufgehört$/)).toBeVisible()
  await expect.element(seite.getByText(/Du bist dran/)).not.toBeInTheDocument()
  await expect.element(seite.getByRole('button', { name: 'Neues Spiel' })).toBeVisible()

  melde({ ...sicht, version: 3, gegnerWeg: true, phase: 'aufstellen', ichBereit: false })
  await expect.element(seite.getByText('Stell deine Schiffe auf')).not.toBeInTheDocument()
  await expect.element(seite.getByText(/Der Gegner hat aufgehört$/)).toBeVisible()

  const revanche = { ich: false, gegner: false }
  melde({ ...sicht, version: 4, gegnerWeg: true, phase: 'fertig', gewonnen: true, revanche })
  await expect.element(seite.getByText(/Gewonnen!$/)).toBeVisible()
  await expect.element(seite.getByText(/Der Gegner hat aufgehört$/)).toBeVisible()
  await expect.element(seite.getByRole('button', { name: 'Revanche' })).not.toBeInTheDocument()
})
