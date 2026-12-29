import type { LearningLanguage } from '../database/database'

export interface SpeechOptions {
  language: LearningLanguage
  rate?: number
  voiceURI?: string | null
}

export function speechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  )
}

export function availableVoices(): SpeechSynthesisVoice[] {
  return speechSupported() ? window.speechSynthesis.getVoices() : []
}

export function speak(text: string, options: SpeechOptions): void {
  if (!speechSupported())
    throw new Error('Speech synthesis is not supported by this browser')
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = options.language === 'zh' ? 'zh-CN' : 'en-US'
  if (options.rate !== undefined)
    utterance.rate = Math.min(10, Math.max(0.1, options.rate))
  const voice = availableVoices().find(
    (item) => item.voiceURI === options.voiceURI,
  )
  if (voice) utterance.voice = voice
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}

export function pauseSpeech(): void {
  if (speechSupported()) window.speechSynthesis.pause()
}
export function resumeSpeech(): void {
  if (speechSupported()) window.speechSynthesis.resume()
}
export function stopSpeech(): void {
  if (speechSupported()) window.speechSynthesis.cancel()
}
