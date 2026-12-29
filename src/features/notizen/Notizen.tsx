import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/Button'
import { Feld } from '@/components/Feld'
import { Karte } from '@/components/Karte'
import { Fehler, Laden, Leer } from '@/components/Zustaende'
import { KiFehler, schlageTitelVor, type KiFehlerArt } from '@/services/ki'
import { meldeFehler } from '@/services/ueberwachung'
import { MAX_TEXT, MAX_TITEL, type Notiz, type NotizSpeicher } from './speicher'

interface Props {
  speicher: NotizSpeicher
  kiVorschlag?: boolean
}

export function Notizen({ speicher, kiVorschlag = false }: Props) {
  const { t, i18n } = useTranslation()
  const [notizen, setNotizen] = useState<Notiz[] | null>(null)
  const [ladefehler, setLadefehler] = useState(false)
  const [aktionsfehler, setAktionsfehler] = useState(false)
  const [kiFehler, setKiFehler] = useState<KiFehlerArt | null>(null)
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const [titel, setTitel] = useState('')
  const [text, setText] = useState('')

  const lade = useCallback(() => {
    speicher.liste().then(
      (liste) => {
        setNotizen(liste)
        setLadefehler(false)
      },
      (fehler: unknown) => {
        meldeFehler(fehler)
        setLadefehler(true)
      },
    )
  }, [speicher])

  useEffect(lade, [lade])

  async function fuehreAus(aktion: () => Promise<void>) {
    setBeschaeftigt(true)
    setAktionsfehler(false)
    setKiFehler(null)
    try {
      await aktion()
    } catch (fehler) {
      if (fehler instanceof KiFehler) setKiFehler(fehler.art)
      else {
        meldeFehler(fehler)
        setAktionsfehler(true)
      }
    } finally {
      setBeschaeftigt(false)
    }
  }

  function speichere(ereignis: FormEvent) {
    ereignis.preventDefault()
    if (!titel.trim()) return
    void fuehreAus(async () => {
      const neue = await speicher.neu({ titel: titel.trim(), text: text.trim() })
      setNotizen((alte) => [neue, ...(alte ?? [])])
      setTitel('')
      setText('')
    })
  }

  function loesche(notiz: Notiz) {
    if (!window.confirm(t('notizen.loeschenFrage', { titel: notiz.titel }))) return
    void fuehreAus(async () => {
      await speicher.loesche(notiz.id)
      setNotizen((alte) => alte?.filter((n) => n.id !== notiz.id) ?? null)
    })
  }

  if (ladefehler) return <Fehler nochmals={lade} />
  if (!notizen) return <Laden />

  return (
    <div className="space-y-6">
      <Karte>
        <form onSubmit={speichere} className="space-y-4" aria-label={t('notizen.neu')}>
          <Feld
            beschriftung={t('notizen.feldTitel')}
            value={titel}
            aendere={setTitel}
            maxLength={MAX_TITEL}
            required
          />
          <Feld
            beschriftung={t('notizen.feldText')}
            value={text}
            aendere={setText}
            maxLength={MAX_TEXT}
            mehrzeilig
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={beschaeftigt}>
              {t('notizen.speichern')}
            </Button>
            {kiVorschlag && (
              <Button
                art="sekundaer"
                disabled={beschaeftigt || !text.trim()}
                onClick={() =>
                  void fuehreAus(async () => setTitel(await schlageTitelVor(text, i18n.language)))
                }
              >
                {t('notizen.titelVorschlagen')}
              </Button>
            )}
          </div>
          {(aktionsfehler || kiFehler) && (
            <p role="alert" className="text-fehler">
              {kiFehler ? t(`notizen.ki.${kiFehler}`) : t('zustand.fehler')}
            </p>
          )}
        </form>
      </Karte>

      {notizen.length === 0 ? (
        <Leer>{t('notizen.leer')}</Leer>
      ) : (
        <ul className="space-y-3">
          {notizen.map((notiz) => (
            <li key={notiz.id}>
              <Karte>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold break-words">{notiz.titel}</h2>
                    <p className="break-words whitespace-pre-wrap text-gedaempft">{notiz.text}</p>
                  </div>
                  <Button
                    art="gefahr"
                    aria-label={t('notizen.loeschen', { titel: notiz.titel })}
                    disabled={beschaeftigt}
                    onClick={() => loesche(notiz)}
                  >
                    ✕
                  </Button>
                </div>
              </Karte>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
