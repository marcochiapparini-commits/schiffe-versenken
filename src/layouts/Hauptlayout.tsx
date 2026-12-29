import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'
import { Einwilligung } from '@/features/einwilligung/Einwilligung'
import { sprachen, wechsleSprache, type Sprache } from '@/locales'

const ziele = [
  { pfad: '/', text: 'nav.start' },
  { pfad: '/computer', text: 'nav.computer' },
] as const

function useOnline() {
  return useSyncExternalStore(
    (melde) => {
      window.addEventListener('online', melde)
      window.addEventListener('offline', melde)
      return () => {
        window.removeEventListener('online', melde)
        window.removeEventListener('offline', melde)
      }
    },
    () => navigator.onLine,
  )
}

export function Hauptlayout() {
  const { t, i18n } = useTranslation()
  const online = useOnline()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-flaeche focus:p-3"
      >
        {t('app.zumInhalt')}
      </a>
      <header className="bg-primaer text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-x-2 px-4">
          <Link to="/" className="inline-flex min-h-11 items-center font-bold">
            {t('app.name')}
          </Link>
          <nav aria-label={t('nav.haupt')} className="flex">
            {ziele.map(({ pfad, text }) => (
              <NavLink
                key={pfad}
                to={pfad}
                end
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center px-2 text-sm ${isActive ? 'underline underline-offset-8' : ''}`
                }
              >
                {t(text)}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      {!online && (
        <p role="status" className="bg-highlight p-2 text-center text-primaer">
          {t('zustand.offline')}
        </p>
      )}
      <main id="inhalt" tabIndex={-1} className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-6 px-4 py-6 text-sm text-gedaempft">
        <Link to="/datenschutz" className="underline">
          {t('datenschutz.titel')}
        </Link>
        <label className="flex items-center gap-2">
          {t('app.sprache')}
          <select
            className="min-h-11 rounded-lg border border-rand bg-flaeche px-3 text-text"
            value={i18n.language}
            onChange={(e) => wechsleSprache(e.target.value as Sprache)}
          >
            {Object.entries(sprachen).map(([kuerzel, name]) => (
              <option key={kuerzel} value={kuerzel}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <Einwilligung />
      </footer>
    </div>
  )
}
