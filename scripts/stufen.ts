export const stufen = ['S', 'M', 'L'] as const
export type Stufe = (typeof stufen)[number]

export interface Projekt {
  name: string
  /** null = noch nicht eingestuft (Vorlage oder Phase 0 läuft). */
  stufe: Stufe | null
  phase: number
}

export const phasenVon: Record<Stufe, number[]> = {
  S: [0, 4, 8],
  M: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  L: [0, 1, 2, 3, 4, 5, 6, 7, 8],
}

interface Dokument {
  datei: string
  stufen: Stufe[]
  /** In dieser Phase entsteht das Dokument. Danach darf nichts mehr offen sein. */
  phase: number
}

/** Pflichtdokumente nach Kapitel 15 des Masterkonzepts: S 2, M 8, L 16. */
export const dokumente: Dokument[] = [
  { datei: 'kurzkonzept.md', stufen: ['S'], phase: 0 },
  { datei: 'changelog.md', stufen: ['S', 'M', 'L'], phase: 0 },
  { datei: 'product-vision.md', stufen: ['M', 'L'], phase: 1 },
  { datei: 'feature-masterplan.md', stufen: ['M', 'L'], phase: 1 },
  { datei: 'technical-architecture.md', stufen: ['M', 'L'], phase: 3 },
  { datei: 'security-privacy.md', stufen: ['M', 'L'], phase: 3 },
  { datei: 'architecture-decisions.md', stufen: ['M', 'L'], phase: 3 },
  { datei: 'test-plan.md', stufen: ['M', 'L'], phase: 4 },
  { datei: 'navigation-ux.md', stufen: ['M', 'L'], phase: 5 },
  { datei: 'database-design.md', stufen: ['L'], phase: 3 },
  { datei: 'development-rules.md', stufen: ['L'], phase: 3 },
  { datei: 'roadmap.md', stufen: ['L'], phase: 3 },
  { datei: 'deployment-plan.md', stufen: ['L'], phase: 3 },
  { datei: 'cost-model.md', stufen: ['L'], phase: 3 },
  { datei: 'design-system.md', stufen: ['L'], phase: 5 },
  { datei: 'media-bible.md', stufen: ['L'], phase: 5 },
  { datei: 'integration-plan.md', stufen: ['L'], phase: 5 },
]

export const pflichtdokumente = (stufe: Stufe) =>
  dokumente.filter((dokument) => dokument.stufen.includes(stufe))

const OFFEN = '[AUSFÜLLEN'

/** `lies` liefert den Inhalt einer Datei aus docs/ oder null, wenn sie fehlt. */
export function findeMaengel(projekt: Projekt, lies: (datei: string) => string | null): string[] {
  const { stufe, phase } = projekt
  if (stufe === null) return phase === 0 ? [] : ['Vor Phase 1 muss eine Stufe festgelegt sein.']
  if (!stufen.includes(stufe)) return [`Unbekannte Stufe «${String(stufe)}».`]

  const maengel: string[] = []
  if (!phasenVon[stufe].includes(phase)) {
    maengel.push(
      `Phase ${phase} gibt es auf Stufe ${stufe} nicht (${phasenVon[stufe].join(', ')}).`,
    )
  }
  for (const { datei, phase: faellig } of pflichtdokumente(stufe)) {
    const inhalt = lies(datei)
    if (inhalt === null) maengel.push(`docs/${datei} fehlt (Pflicht auf Stufe ${stufe}).`)
    else if (phase > faellig && inhalt.includes(OFFEN)) {
      maengel.push(`docs/${datei} enthält noch offene Stellen («${OFFEN}…]»).`)
    }
  }
  return maengel
}
