import { useCallback, useEffect, useMemo, useState } from 'react'
import { validId } from './api'

export { COLLECTION_TITLES as titles, type Collection } from './routes'

const MAX_RECENT_PROJECTS = 10

function readIds(key: string): number[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(ids)) return [...new Set(ids.filter(validId))]
  } catch {
    // Storage may be unavailable or contain data from another version.
  }
  return []
}

function writeIds(key: string, ids: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // Keep navigation usable for this tab even with browser storage disabled.
  }
}

function useStoredIds(key: string) {
  const [ids, setIds] = useState(() => readIds(key))

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) setIds(readIds(key))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  const update = useCallback(
    (updater: (current: number[]) => number[]) => {
      setIds(current => {
        const next = updater(current)
        if (next === current) return current
        writeIds(key, next)
        return next
      })
    },
    [key],
  )

  return [ids, update] as const
}

export function useLibrary(userId: string) {
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [starred, updateStarred] = useStoredIds('lim-tools.' + userId + '.starred')
  const [recent, updateRecent] = useStoredIds('lim-tools.' + userId + '.recent')

  const toggleStar = useCallback(
    (id: number) => {
      updateStarred(current =>
        current.includes(id) ? current.filter(item => item !== id) : [id, ...current],
      )
    },
    [updateStarred],
  )

  const visit = useCallback(
    (id: number) => {
      updateRecent(current => {
        if (current[0] === id) return current
        return [id, ...current.filter(item => item !== id)].slice(0, MAX_RECENT_PROJECTS)
      })
    },
    [updateRecent],
  )

  const forget = useCallback(
    (ids: number[]) => {
      if (!ids.length) return
      const targets = new Set(ids)
      const prune = (current: number[]) =>
        current.some(id => targets.has(id)) ? current.filter(id => !targets.has(id)) : current
      updateStarred(prune)
      updateRecent(prune)
    },
    [updateStarred, updateRecent],
  )

  return useMemo(
    () => ({ view, setView, starred, recent, toggleStar, visit, forget }),
    [view, starred, recent, toggleStar, visit, forget],
  )
}

export type Library = ReturnType<typeof useLibrary>
