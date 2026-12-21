import type { Project, ShareRole } from './api'

interface RoleCopy {
  label: string
  shareDescription: string
  joinDescription: string
}

export const ROLE_COPY: Record<ShareRole, RoleCopy> = {
  viewer: {
    label: '只读',
    shareDescription: '朋友可以查看这个项目。',
    joinDescription: '可以查看项目',
  },
  editor: {
    label: '可编辑',
    shareDescription: '朋友可以查看和重命名这个项目。',
    joinDescription: '可以查看和重命名项目',
  },
}

export const ROLE_OPTIONS = (Object.keys(ROLE_COPY) as ShareRole[]).map(value => ({
  value,
  label: ROLE_COPY[value].label,
}))

export function accessLabel(access: Project['access']) {
  if (access === 'owner') return '所有者'
  return ROLE_COPY[access].label
}
