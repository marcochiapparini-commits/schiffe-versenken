import { moderationV1 } from './moderation.v1.ts'
import { titelvorschlagV1 } from './titelvorschlag.v1.ts'

/** Die aktuell verwendete Version je Aufgabe. */
export const moderation = moderationV1
export const aufgaben = { titelvorschlag: titelvorschlagV1 } as const
export type Aufgabe = keyof typeof aufgaben
