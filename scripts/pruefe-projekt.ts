import { existsSync, readFileSync } from 'node:fs'
import { findeMaengel, type Projekt } from './stufen.ts'

const projekt = JSON.parse(readFileSync('projekt.json', 'utf8')) as Projekt
const maengel = findeMaengel(projekt, (datei) => {
  const pfad = `docs/${datei}`
  return existsSync(pfad) ? readFileSync(pfad, 'utf8') : null
})

if (maengel.length > 0) {
  console.error(`Projektprüfung nicht bestanden:\n${maengel.map((m) => `- ${m}`).join('\n')}`)
  process.exit(1)
}
console.log(
  projekt.stufe
    ? `Stufe ${projekt.stufe}, Phase ${projekt.phase}: Pflichtdokumente vollständig.`
    : 'Noch keine Stufe festgelegt, nichts zu prüfen.',
)
