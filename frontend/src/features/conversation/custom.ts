import type { LearningLanguage } from '../../core/database/database.ts'
import type { Role } from './catalog.ts'

export interface CustomConversation {
  id: string
  language: LearningLanguage
  topicId: string
  title: string
  lines: { role: Role; text: string }[]
}

export function parseCustomLines(input: string): CustomConversation['lines'] {
  const rows = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const lines = rows.map((row) => {
    const match = /^(A|B)\s*[:：]\s*(\S.*)$/i.exec(row)
    if (!match) throw new Error('Invalid conversation line')
    return { role: match[1].toUpperCase() as Role, text: match[2].trim() }
  })
  if (
    lines.length < 2 ||
    !lines.some((line) => line.role === 'A') ||
    !lines.some((line) => line.role === 'B')
  )
    throw new Error('Both roles are required')
  return lines
}
