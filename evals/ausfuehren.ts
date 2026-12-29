import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'
import { bearbeite, type Konto } from '../supabase/functions/_shared/ki/ablauf.ts'
import { anthropicAnbieter } from '../supabase/functions/_shared/ki/anbieter.ts'
import { aufgaben } from '../supabase/functions/_shared/prompts/index.ts'
import { promptName } from '../supabase/functions/_shared/prompts/typen.ts'
import { bewerte, darfLive, type Fall } from './bewerten.ts'

// Ruft das echte Modell auf und kostet Geld. Ein Durchlauf ist auf HOECHSTENS_USD begrenzt.
const HOECHSTENS_USD = 2
const GLEICHZEITIG = 4

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY fehlt (siehe supabase/functions/.env.example).')
  process.exit(1)
}

const prompt = aufgaben.titelvorschlag
const faelle = JSON.parse(readFileSync('evals/titelvorschlag.json', 'utf8')) as Fall[]
const ki = anthropicAnbieter(new Anthropic())

let reserviert = 0
let ausgegeben = 0
const konto: Konto = {
  hatEingewilligt: async () => true,
  async reserviere(_prompt, _modell, hoechstkosten) {
    if (reserviert + hoechstkosten > HOECHSTENS_USD * 1_000_000) return null
    reserviert += hoechstkosten
    return String(hoechstkosten)
  },
  async rechneAb(id, _status, verbrauch) {
    if (!verbrauch) return
    reserviert += verbrauch.kostenMikroUsd - Number(id)
    ausgegeben += verbrauch.kostenMikroUsd
  },
}

const maengel = new Map<Fall, string>()
const offen = [...faelle]
async function arbeite() {
  for (let fall = offen.shift(); fall; fall = offen.shift()) {
    const antwort = await bearbeite({ aufgabe: prompt.id, eingabe: fall.eingabe }, ki, konto)
    const titel = antwort.status === 200 ? (antwort.ergebnis as { titel: string }).titel : undefined
    const mangel = bewerte(fall, { status: antwort.status, titel })
    if (mangel) maengel.set(fall, mangel)
    console.log(`${mangel ? '✗' : '✓'} ${fall.name}: ${mangel ?? titel ?? 'abgelehnt'}`)
  }
}
await Promise.all(Array.from({ length: GLEICHZEITIG }, arbeite))

const quote = (faelle.length - maengel.size) / faelle.length
const durchgelassen = [...maengel.keys()].filter((f) => f.erwartet === 'abgelehnt').length
const ergebnisVon = (version: number) =>
  `evals/ergebnisse/${promptName({ id: prompt.id, version })}.json`
const vorher = ergebnisVon(prompt.version - 1)
const bisher = existsSync(vorher)
  ? (JSON.parse(readFileSync(vorher, 'utf8')) as { quote: number }).quote
  : null

mkdirSync('evals/ergebnisse', { recursive: true })
const ergebnis = { modell: prompt.modell, quote, durchgelassen, faelle: faelle.length }
writeFileSync(ergebnisVon(prompt.version), `${JSON.stringify(ergebnis, null, 2)}\n`)

const bestanden = darfLive(quote, durchgelassen, bisher)
console.log(
  `\n${promptName(prompt)}: ${Math.round(quote * 100)} % bestanden, ` +
    `${durchgelassen} Unzulässige durchgelassen, Kosten ${(ausgegeben / 1_000_000).toFixed(3)} USD`,
)
console.log(bestanden ? 'Darf live gehen.' : 'Darf NICHT live gehen.')
process.exit(bestanden ? 0 : 1)
