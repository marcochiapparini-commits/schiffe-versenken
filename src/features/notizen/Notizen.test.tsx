import { afterEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { KiFehler, schlageTitelVor } from '@/services/ki'
import { Notizen } from './Notizen'
import { lokalerSpeicher } from './speicher'

vi.mock(import('@/services/ki'), { spy: true })
afterEach(() => vi.restoreAllMocks())

it('speichert eine Notiz und löscht sie erst nach Bestätigung', async () => {
  const bestaetigen = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const seite = await render(<Notizen speicher={lokalerSpeicher} />)

  await seite.getByLabelText('Titel').fill('Einkaufen')
  await seite.getByRole('button', { name: 'Speichern' }).click()
  await expect.element(seite.getByRole('heading', { name: 'Einkaufen' })).toBeVisible()
  expect(await lokalerSpeicher.liste()).toHaveLength(1)

  const loeschen = seite.getByRole('button', { name: '«Einkaufen» löschen' })
  await loeschen.click()
  expect(bestaetigen).toHaveBeenCalledOnce()
  expect(await lokalerSpeicher.liste()).toHaveLength(1)

  bestaetigen.mockReturnValue(true)
  await loeschen.click()
  await expect.element(seite.getByText(/Noch keine Notizen/)).toBeVisible()
  expect(await lokalerSpeicher.liste()).toHaveLength(0)
})

it('zeigt einen Ladefehler und lädt auf Wunsch nochmals', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const liste = vi.fn().mockRejectedValueOnce(new Error('Netz weg')).mockResolvedValue([])
  const seite = await render(<Notizen speicher={{ ...lokalerSpeicher, liste }} />)

  await seite.getByRole('button', { name: 'Nochmals versuchen' }).click()
  await expect.element(seite.getByText(/Noch keine Notizen/)).toBeVisible()
})

it('behält die Eingabe, wenn das KI-Kontingent aufgebraucht ist', async () => {
  vi.mocked(schlageTitelVor).mockRejectedValue(new KiFehler('limit'))
  const seite = await render(<Notizen speicher={lokalerSpeicher} kiVorschlag />)

  await seite.getByLabelText('Text').fill('Milch und Brot')
  await seite.getByRole('button', { name: /Titel vorschlagen/ }).click()
  await expect.element(seite.getByRole('alert').getByText(/Kontingent/)).toBeVisible()
  await expect.element(seite.getByLabelText('Text')).toHaveValue('Milch und Brot')
})
