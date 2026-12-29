import type { LearningLanguage } from '../database/database'

export type InterfaceLanguage = 'vi' | 'en' | 'zh'
export type Theme = 'light' | 'dark' | 'system'
export interface Settings {
  interfaceLanguage: InterfaceLanguage
  learningLanguage: LearningLanguage
  theme: Theme
  dailyGoalMinutes: number
  speechRate: number
  voiceURI: string | null
  englishLevel: string
  chineseLevel: string
  showTranslation: boolean
  showPhonetic: boolean
  autoPlayAudio: boolean
}

export const defaultSettings: Settings = {
  interfaceLanguage: 'vi',
  learningLanguage: 'en',
  theme: 'system',
  dailyGoalMinutes: 30,
  speechRate: 0.8,
  voiceURI: null,
  englishLevel: 'A1',
  chineseLevel: 'HSK1',
  showTranslation: true,
  showPhonetic: true,
  autoPlayAudio: false,
}

const key = 'lingua-hub.settings'

export function readSettings(storage?: Storage): Settings {
  try {
    const parsed: unknown = JSON.parse(
      (storage ?? localStorage).getItem(key) ?? '{}',
    )
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return { ...defaultSettings }
    const value = parsed as Record<string, unknown>
    return {
      interfaceLanguage:
        value.interfaceLanguage === 'en' || value.interfaceLanguage === 'zh'
          ? value.interfaceLanguage
          : 'vi',
      learningLanguage: value.learningLanguage === 'zh' ? 'zh' : 'en',
      theme:
        value.theme === 'light' || value.theme === 'dark'
          ? value.theme
          : 'system',
      dailyGoalMinutes:
        typeof value.dailyGoalMinutes === 'number' &&
        Number.isFinite(value.dailyGoalMinutes) &&
        value.dailyGoalMinutes > 0
          ? value.dailyGoalMinutes
          : defaultSettings.dailyGoalMinutes,
      speechRate:
        typeof value.speechRate === 'number' &&
        Number.isFinite(value.speechRate) &&
        value.speechRate >= 0.1 &&
        value.speechRate <= 10
          ? value.speechRate
          : defaultSettings.speechRate,
      voiceURI: typeof value.voiceURI === 'string' ? value.voiceURI : null,
      englishLevel:
        typeof value.englishLevel === 'string'
          ? value.englishLevel
          : defaultSettings.englishLevel,
      chineseLevel:
        typeof value.chineseLevel === 'string'
          ? value.chineseLevel
          : defaultSettings.chineseLevel,
      showTranslation:
        typeof value.showTranslation === 'boolean'
          ? value.showTranslation
          : defaultSettings.showTranslation,
      showPhonetic:
        typeof value.showPhonetic === 'boolean'
          ? value.showPhonetic
          : defaultSettings.showPhonetic,
      autoPlayAudio:
        typeof value.autoPlayAudio === 'boolean'
          ? value.autoPlayAudio
          : defaultSettings.autoPlayAudio,
    }
  } catch {
    return { ...defaultSettings }
  }
}

// Storage errors are propagated so callers can report a failed save.
export function writeSettings(
  settings: Settings,
  storage: Storage = localStorage,
): void {
  storage.setItem(key, JSON.stringify(settings))
}
