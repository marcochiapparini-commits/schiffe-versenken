const arten = {
  primaer: 'bg-primaer text-white hover:opacity-90 dark:bg-highlight dark:text-primaer',
  sekundaer: 'border border-rand bg-flaeche text-text hover:bg-grund',
  gefahr: 'border border-fehler text-fehler hover:bg-grund',
}
export type ButtonArt = keyof typeof arten

/** Auch für Links, die wie ein Button aussehen. Mindestens 44 px hoch für Touch. */
export const buttonKlassen = (art: ButtonArt = 'primaer') =>
  `inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60 ${arten[art]}`
