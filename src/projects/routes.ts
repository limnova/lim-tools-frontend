import { validId } from './api'

export type Collection = 'projects' | 'starred' | 'recent'

export const COLLECTION_TITLES: Record<Collection, string> = {
  projects: '项目管理',
  starred: '星标项目',
  recent: '最近访问',
}

export const COLLECTIONS = Object.keys(COLLECTION_TITLES) as Collection[]

export const routes = {
  projects: () => '/projects',
  collection: (collection: Collection) => '/' + collection,
  project: (id: number) => '/projects/' + id,
  join: () => '/join',
} as const

const PROJECT_DETAIL_PATTERN = /^\/projects\/([1-9]\d*)$/
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/

export function parseProjectId(param: string): number {
  if (!POSITIVE_INT_PATTERN.test(param)) return 0
  const id = Number(param)
  return validId(id) ? id : 0
}

export interface PageDescriptor {
  title: string
  collection?: Collection
  id?: string
}

export function describePage(pathname: string): PageDescriptor {
  const collection = COLLECTIONS.find(key => pathname === routes.collection(key))
  if (collection) return { title: COLLECTION_TITLES[collection], collection }

  const match = pathname.match(PROJECT_DETAIL_PATTERN)
  if (match && validId(Number(match[1]))) {
    return { title: '项目详情', id: match[1], collection: 'projects' }
  }

  return { title: '页面不存在' }
}

export function isAllowedRedirect(pathname: string): boolean {
  if (pathname === routes.join()) return true
  if (COLLECTIONS.some(key => pathname === routes.collection(key))) return true
  const match = pathname.match(PROJECT_DETAIL_PATTERN)
  return Boolean(match && validId(Number(match[1])))
}

export function projectAbsoluteUrl(id: number): string {
  return window.location.origin + routes.project(id)
}

export function invitationUrl(token: string): string {
  return window.location.origin + routes.join() + '#invite=' + encodeURIComponent(token)
}
