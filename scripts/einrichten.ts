import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pflichtdokumente, stufen, type Projekt, type Stufe } from './stufen.ts'

const { values } = parseArgs({ options: { name: { type: 'string' }, stufe: { type: 'string' } } })
const alt = JSON.parse(readFileSync('projekt.json', 'utf8')) as Projekt
const name = values.name?.trim() || alt.name
const stufe = values.stufe?.toUpperCase() as Stufe

if (!stufen.includes(stufe) || /["\\<>&]/.test(name)) {
  console.error('Aufruf: npm run einrichten -- --name "Meine App" --stufe S|M|L')
  process.exit(1)
}

const kurzname =
  name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'app'

function ersetze(datei: string, von: RegExp, nach: string) {
  const inhalt = readFileSync(datei, 'utf8')
  if (!von.test(inhalt)) throw new Error(`${datei}: Stelle ${von} nicht gefunden`)
  writeFileSync(
    datei,
    inhalt.replace(von, (_treffer, vor: string, nachher: string) => vor + nach + nachher),
  )
}

// Name überall setzen, wo Nutzer oder Dienste ihn sehen.
ersetze('index.html', /(<title>).*(<\/title>)/, name)
ersetze('public/manifest.webmanifest', /("name": ").*(",)/, name)
ersetze('public/manifest.webmanifest', /("short_name": ").*(",)/, name)
for (const sprache of ['de', 'en']) {
  ersetze(`src/locales/${sprache}.json`, /("app": \{\s*"name": ")[^"]*(")/, name)
}
ersetze('package.json', /("name": ").*(",)/, kurzname)
ersetze('package-lock.json', /("name": ").*(",)/, kurzname)
ersetze('supabase/config.jsonc', /("project_id": ").*(",)/, kurzname)

// Beim Hochstufen kommen nur fehlende Dokumente dazu, bestehende bleiben unverändert.
const neu = pflichtdokumente(stufe).filter(({ datei }) => !existsSync(`docs/${datei}`))
for (const { datei } of neu) copyFileSync(`docs/vorlagen/${datei}`, `docs/${datei}`)

const projekt: Projekt = { name, stufe, phase: alt.phase }
writeFileSync('projekt.json', `${JSON.stringify(projekt, null, 2)}\n`)

console.log(`«${name}» ist auf Stufe ${stufe} eingerichtet.`)
if (neu.length > 0) console.log(`Neu in docs/: ${neu.map((d) => d.datei).join(', ')}`)
