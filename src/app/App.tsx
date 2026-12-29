import { BrowserRouter, Route, Routes } from 'react-router'
import { KontoSeite } from '@/features/konto/KontoSeite'
import { NutzerProvider } from '@/features/konto/NutzerProvider'
import { NotizenSeite } from '@/features/notizen/NotizenSeite'
import { DatenschutzSeite } from '@/features/rechtliches/DatenschutzSeite'
import { Hauptlayout } from '@/layouts/Hauptlayout'
import { Fehlergrenze } from './Fehlergrenze'
import { NichtGefunden } from './NichtGefunden'
import { StartSeite } from './StartSeite'

export function App() {
  return (
    <Fehlergrenze>
      <NutzerProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Hauptlayout />}>
              <Route index element={<StartSeite />} />
              <Route path="notizen" element={<NotizenSeite />} />
              <Route path="konto" element={<KontoSeite />} />
              <Route path="datenschutz" element={<DatenschutzSeite />} />
              <Route path="*" element={<NichtGefunden />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </NutzerProvider>
    </Fehlergrenze>
  )
}
