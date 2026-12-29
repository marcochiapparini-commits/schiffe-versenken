import fregatte from './medien/fregatte.webp'
import patrouille from './medien/patrouille.webp'
import schlacht from './medien/schlacht.webp'
import traeger from './medien/traeger.webp'
import uboot from './medien/uboot.webp'
import { FLOTTE, type SchiffArt, type SchiffNr } from './regeln'

const bilder: Record<SchiffArt, string> = { traeger, schlacht, fregatte, uboot, patrouille }

/** Schmückendes Bild von oben, Bug nach rechts. Der Name steht immer daneben als Text. */
export function Schiffsbild({ nr, className }: { nr: SchiffNr; className?: string }) {
  return <img src={bilder[FLOTTE[nr].art]} alt="" draggable={false} className={className} />
}
