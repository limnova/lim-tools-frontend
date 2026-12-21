import { useEffect, useState } from 'react'
import { validId } from './api'

export type Collection = 'projects' | 'starred' | 'recent'

export const titles = {
  projects: '项目管理',
  starred: '星标项目',
  recent: '最近访问',
}

function readIds(key: string): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(ids)) return [...new Set(ids.filter(validId))]
  } catch {
    // Storage may be unavailable or contain data from another version.
  }
  return []
}

function useIds(key: string) {
  const [ids, setIds] = useState(() => readIds(key))

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) setIds(readIds(key))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  function save(next: number[]) {
    setIds(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Keep navigation usable for this tab even with browser storage disabled.
    }
  }
  return [ids, save] as const
}

export function useLibrary(userId: string, forgetProjects: (ids: number[]) => void) {
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [starred, saveStars] = useIds('lim-tools.' + userId + '.starred')
  const [recent, saveRecent] = useIds('lim-tools.' + userId + '.recent')

  function toggleStar(id: number) {
    saveStars(starred.includes(id) ? starred.filter(item => item !== id) : [id, ...starred])
  }

  function visit(id: number) {
    if (recent[0] !== id) saveRecent([id, ...recent.filter(item => item !== id)].slice(0, 10))
  }

  function forget(ids: number[]) {
    forgetProjects(ids)
    if (starred.some(id => ids.includes(id))) saveStars(starred.filter(id => !ids.includes(id)))
    if (recent.some(id => ids.includes(id))) saveRecent(recent.filter(id => !ids.includes(id)))
  }

  return { view, setView, starred, recent, toggleStar, visit, forget }
}

export type Library = ReturnType<typeof useLibrary>
