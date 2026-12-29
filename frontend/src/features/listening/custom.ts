import type { LearningLanguage } from '../../core/database/database.ts'
export interface CustomListening {
  id: string
  language: LearningLanguage
  topicId: string
  title: string
  transcript: string
}
export function validateCustomListening(
  title: string,
  transcript: string,
): { title: string; transcript: string } {
  const cleanTitle = title.trim()
  const cleanTranscript = transcript.trim()
  if (
    !cleanTitle ||
    cleanTitle.length > 120 ||
    !cleanTranscript ||
    cleanTranscript.length > 5000
  )
    throw new Error('Invalid listening content')
  return { title: cleanTitle, transcript: cleanTranscript }
}
export function listeningRate(rate: number): number {
  return Number.isFinite(rate) ? Math.max(0.5, Math.min(2, rate)) : 1
}
