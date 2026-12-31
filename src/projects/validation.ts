export const MAX_PROJECT_NAME_LENGTH = 100
export const MAX_SHARE_LABEL_LENGTH = 40

export function runeLength(text: string): number {
  return Array.from(text).length
}

export function validateProjectName(raw: string, previousName?: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return '请输入项目名称'
  if (runeLength(trimmed) > MAX_PROJECT_NAME_LENGTH) {
    return `项目名称最多 ${MAX_PROJECT_NAME_LENGTH} 个字符`
  }
  if (raw.includes('\0')) return '名称中不能包含空字符'
  if (previousName !== undefined && trimmed === previousName) return '请输入不同的项目名称'
  return ''
}

export function validateShareLabel(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed || runeLength(trimmed) > MAX_SHARE_LABEL_LENGTH || raw.includes('\0')) {
    return `请填写 1 到 ${MAX_SHARE_LABEL_LENGTH} 个字符的备注`
  }
  return ''
}
