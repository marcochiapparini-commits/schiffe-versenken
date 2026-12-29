import { afterEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { starteUeberwachung, stoppeUeberwachung } from '@/services/ueberwachung'
import { Einwilligung } from './Einwilligung'

vi.mock(import('@/services/ueberwachung'), { spy: true })
afterEach(() => vi.clearAllMocks())

it('startet die Überwachung erst nach Zustimmung und stoppt sie bei Widerruf', async () => {
  const seite = await render(<Einwilligung noetig />)
  expect(starteUeberwachung).not.toHaveBeenCalled()

  await seite.getByRole('button', { name: 'Erlauben' }).click()
  await expect.poll(() => vi.mocked(starteUeberwachung).mock.calls.length).toBe(1)

  await seite.getByRole('button', { name: 'Einwilligung ändern' }).click()
  expect(stoppeUeberwachung).toHaveBeenCalledOnce()
  await expect.element(seite.getByRole('button', { name: 'Ablehnen' })).toBeVisible()
})

it('startet nach Ablehnung nichts', async () => {
  const seite = await render(<Einwilligung noetig />)
  await seite.getByRole('button', { name: 'Ablehnen' }).click()
  await expect.element(seite.getByRole('button', { name: 'Einwilligung ändern' })).toBeVisible()
  expect(starteUeberwachung).not.toHaveBeenCalled()
})
