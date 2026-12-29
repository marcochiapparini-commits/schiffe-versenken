import { BrowserRouter, Route, Routes } from 'react-router'
import { DatenschutzSeite } from '@/features/rechtliches/DatenschutzSeite'
import { ComputerSeite } from '@/features/spiel/ComputerSeite'
import { OnlineSeite } from '@/features/spiel/OnlineSeite'
import { Hauptlayout } from '@/layouts/Hauptlayout'
import { Fehlergrenze } from './Fehlergrenze'
import { NichtGefunden } from './NichtGefunden'
import { StartSeite } from './StartSeite'

export function App() {
  return (
    <Fehlergrenze>
      <BrowserRouter>
        <Routes>
          <Route element={<Hauptlayout />}>
            <Route index element={<StartSeite />} />
            <Route path="computer" element={<ComputerSeite />} />
            <Route path="spiel/:code" element={<OnlineSeite />} />
            <Route path="datenschutz" element={<DatenschutzSeite />} />
            <Route path="*" element={<NichtGefunden />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Fehlergrenze>
  )
}
