import type { Role } from './catalog.ts'

export function lineIsHidden(
  lineRole: Role,
  selectedRole: Role | '',
  index: number,
  revealed: readonly number[],
): boolean {
  return selectedRole === lineRole && !revealed.includes(index)
}
