import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import {
  felderVon,
  FLOTTE,
  passt,
  schiffNummern,
  zufallsflotte,
  type Schiff,
  type SchiffNr,
} from './regeln'
import { Schiffsbild } from './Schiffsbild'
import { Spielfeld } from './Spielfeld'

interface Props {
  bereit: (schiffe: Schiff[]) => void
  beschaeftigt: boolean
}

export function Aufstellung({ bereit, beschaeftigt }: Props) {
  const { t } = useTranslation()
  const [schiffe, setSchiffe] = useState<Schiff[]>([])
  const [gewaehlt, setGewaehlt] = useState<SchiffNr | null>(0)
  const [senkrecht, setSenkrecht] = useState(false)
  const [passtNicht, setPasstNicht] = useState(false)

  const steht = (nr: SchiffNr) => schiffe.find((s) => s.nr === nr)

  function setze(schiff: Schiff) {
    const geht = passt(schiff, schiffe)
    setPasstNicht(!geht)
    if (!geht) return false
    setSchiffe([...schiffe.filter((s) => s.nr !== schiff.nr), schiff])
    return true
  }

  function waehleSchiff(nr: SchiffNr) {
    setPasstNicht(false)
    setGewaehlt(nr)
    setSenkrecht(steht(nr)?.senkrecht ?? senkrecht)
  }

  function tippe(feld: number) {
    const dort = schiffe.find((s) => felderVon(s).includes(feld))
    if (dort && dort.nr !== gewaehlt) return waehleSchiff(dort.nr)
    if (gewaehlt === null) return
    const warNeu = !steht(gewaehlt)
    if (!setze({ nr: gewaehlt, start: feld, senkrecht }) || !warNeu) return
    setGewaehlt(schiffNummern.find((nr) => nr !== gewaehlt && !steht(nr)) ?? null)
  }

  function drehe() {
    const schiff = gewaehlt === null ? undefined : steht(gewaehlt)
    if (!schiff || setze({ ...schiff, senkrecht: !senkrecht })) setSenkrecht(!senkrecht)
  }

  return (
    <section className="space-y-4" aria-labelledby="aufstellen">
      <h2 id="aufstellen" className="text-xl font-semibold">
        {t('aufstellung.titel')}
      </h2>
      <p className="text-gedaempft">{t('aufstellung.hilfe')}</p>
      <ul className="flex flex-wrap gap-2">
        {schiffNummern.map((nr) => (
          <li key={nr}>
            <button
              type="button"
              aria-pressed={gewaehlt === nr}
              onClick={() => waehleSchiff(nr)}
              className={`flex min-h-11 items-center gap-2 rounded-lg border bg-flaeche px-2 text-sm ${gewaehlt === nr ? 'border-akzent ring-1 ring-akzent' : 'border-rand'}`}
            >
              <Schiffsbild nr={nr} className="h-4 w-auto" />
              {t(`schiff.${FLOTTE[nr].art}`)} ({FLOTTE[nr].laenge})
              {steht(nr) && (
                <span className="text-erfolg">
                  <span aria-hidden>✓</span>
                  <span className="sr-only">{t('aufstellung.steht')}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Spielfeld
        beschriftung={t('spiel.eigenesFeld')}
        schiffe={schiffe}
        waehle={tippe}
        hervorgehoben={gewaehlt ?? undefined}
      />
      <p role="status" className="min-h-6 text-fehler">
        {passtNicht && t('aufstellung.passtNicht')}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button art="sekundaer" onClick={drehe}>
          {t(senkrecht ? 'aufstellung.waagrecht' : 'aufstellung.senkrecht')}
        </Button>
        <Button
          art="sekundaer"
          onClick={() => {
            setSchiffe(zufallsflotte())
            setGewaehlt(null)
            setPasstNicht(false)
          }}
        >
          {t('aufstellung.zufall')}
        </Button>
        <Button
          disabled={schiffe.length < FLOTTE.length || beschaeftigt}
          onClick={() => bereit(schiffe)}
        >
          {t('aufstellung.bereit')}
        </Button>
      </div>
    </section>
  )
}
