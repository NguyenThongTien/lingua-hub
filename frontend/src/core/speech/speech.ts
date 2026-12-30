import type { LearningLanguage } from '../database/database'

export interface SpeechOptions {
  language: LearningLanguage
  rate?: number
  voiceURI?: string | null
  onStateChange?: (state: SpeechPlaybackState) => void
  onProgress?: (characterIndex: number) => void
}

export type SpeechPlaybackState = 'playing' | 'paused' | 'ended' | 'error'

let activeUtterance: SpeechSynthesisUtterance | null = null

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
  activeUtterance = null
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  activeUtterance = utterance
  utterance.lang = options.language === 'zh' ? 'zh-CN' : 'en-US'
  if (options.rate !== undefined)
    utterance.rate = Math.min(10, Math.max(0.1, options.rate))
  const voice = availableVoices().find(
    (item) => item.voiceURI === options.voiceURI,
  )
  if (voice) utterance.voice = voice
  const isCurrent = () => activeUtterance === utterance
  utterance.onstart = () => {
    if (isCurrent()) options.onStateChange?.('playing')
  }
  utterance.onpause = () => {
    if (isCurrent()) options.onStateChange?.('paused')
  }
  utterance.onresume = () => {
    if (isCurrent()) options.onStateChange?.('playing')
  }
  utterance.onend = () => {
    if (!isCurrent()) return
    activeUtterance = null
    options.onStateChange?.('ended')
  }
  utterance.onerror = () => {
    if (!isCurrent()) return
    activeUtterance = null
    options.onStateChange?.('error')
  }
  utterance.onboundary = (event) => {
    if (isCurrent()) options.onProgress?.(event.charIndex)
  }
  window.speechSynthesis.speak(utterance)
}

export function pauseSpeech(): void {
  if (speechSupported()) window.speechSynthesis.pause()
}
export function resumeSpeech(): void {
  if (speechSupported()) window.speechSynthesis.resume()
}
export function stopSpeech(): void {
  if (speechSupported()) {
    activeUtterance = null
    window.speechSynthesis.cancel()
  }
}
