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

export const deviceVoice = 'linguahub:device'

export function speak(text: string, options: SpeechOptions): void {
  if (!speechSupported())
    throw new Error('Speech synthesis is not supported by this browser')
  activeUtterance = null
  window.speechSynthesis.cancel()
  if (window.speechSynthesis.paused) window.speechSynthesis.resume()
  const utterance = new SpeechSynthesisUtterance(text)
  activeUtterance = utterance
  utterance.lang = options.language === 'zh' ? 'zh-CN' : 'en-US'
  if (options.rate !== undefined)
    utterance.rate = Math.min(10, Math.max(0.1, options.rate))
  const voices = availableVoices()
  const voice = options.voiceURI
    ? voices.find(
        (item) =>
          item.voiceURI === options.voiceURI &&
          item.lang.toLowerCase().split(/[-_]/)[0] === options.language,
      )
    : voices.find(
        (item) =>
          /^Google\s/i.test(item.name) &&
          item.lang.replace('_', '-').toLowerCase() ===
            utterance.lang.toLowerCase(),
      )
  if (voice) {
    utterance.voice = voice
    utterance.lang = voice.lang.replace('_', '-')
  }
  const isCurrent = () => activeUtterance === utterance
  const retry = () => {
    if (isCurrent()) speak(text, { ...options, voiceURI: deviceVoice })
  }
  const timer =
    voice && !voice.localService ? setTimeout(retry, 4000) : undefined
  utterance.onstart = () => {
    clearTimeout(timer)
    if (isCurrent()) options.onStateChange?.('playing')
  }
  utterance.onpause = () => {
    if (isCurrent()) options.onStateChange?.('paused')
  }
  utterance.onresume = () => {
    if (isCurrent()) options.onStateChange?.('playing')
  }
  utterance.onend = () => {
    clearTimeout(timer)
    if (!isCurrent()) return
    activeUtterance = null
    options.onStateChange?.('ended')
  }
  utterance.onerror = (event) => {
    if (!isCurrent()) return
    clearTimeout(timer)
    if (
      utterance.voice &&
      [
        'network',
        'synthesis-unavailable',
        'voice-unavailable',
        'synthesis-failed',
        'language-unavailable',
      ].includes(event.error)
    ) {
      retry()
      return
    }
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
