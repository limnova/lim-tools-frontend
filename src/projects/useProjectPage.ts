import { useEffect, useEffectEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { ApiError, validId, type Api, type ProjectPage } from './api'
import type { Library } from './library'
import { queryKeys } from './queryKeys'
import type { Collection } from './routes'

const DEFAULT_PAGE_LIMIT = 10
const ALLOWED_LIMITS = [10, 20, 50] as const

// Local collections store IDs only. Fetch one visible page and drop confirmed deletions.
async function loadSavedProjects(api: Api, ids: number[], signal: AbortSignal) {
  const items = await Promise.all(
    ids.map(async id => {
      try {
        return await api.getProject(id, signal)
      } catch (error) {
        if (error instanceof ApiError && error.missing) return null
        throw error
      }
    }),
  )
  return {
    items: items.filter(item => item !== null),
    missing: ids.filter((_, index) => items[index] === null),
  }
}

function parseLimit(raw: string | null): number {
  const value = Number(raw)
  return (ALLOWED_LIMITS as readonly number[]).includes(value) ? value : DEFAULT_PAGE_LIMIT
}

function parseCursor(raw: string | null): number {
  const value = Number(raw)
  return validId(value) ? value : 0
}

function parsePageNumber(raw: string | null, totalItems: number, pageSize: number): number {
  const maxPage = Math.ceil(totalItems / pageSize) || 1
  const requested = Math.floor(Number(raw)) || 1
  return Math.min(Math.max(1, requested), maxPage)
}

export function useProjectPage(collection: Collection, library: Library) {
  const { api, owner } = useSession()
  const [params] = useSearchParams()
  const { state, search } = useLocation()
  const navigate = useNavigate()

  const isCursorCollection = collection === 'projects'
  const limit = isCursorCollection ? parseLimit(params.get('limit')) : DEFAULT_PAGE_LIMIT
  const after = isCursorCollection ? parseCursor(params.get('after')) : 0
  // The API returns the next cursor only. Keep the way back with this history entry.
  const cursors: number[] = state?.cursors ?? []

  const savedIds = isCursorCollection ? [] : library[collection]
  const pageNumber = parsePageNumber(params.get('page'), savedIds.length, limit)
  const visibleIds = savedIds.slice((pageNumber - 1) * limit, pageNumber * limit)

  const query = useQuery<ProjectPage & { missing?: number[] }>({
    queryKey: isCursorCollection
      ? queryKeys.projectList(limit, after)
      : queryKeys.savedList(collection, visibleIds),
    queryFn: ({ signal }) =>
      isCursorCollection
        ? api.listProjects(after, limit, signal)
        : loadSavedProjects(api, visibleIds, signal),
    gcTime: owner ? undefined : 0,
  })

  function navigateCursor(cursor: number, trail: number[], size = limit, replace = false) {
    const nextParams = new URLSearchParams()
    if (size !== DEFAULT_PAGE_LIMIT) nextParams.set('limit', String(size))
    if (cursor) nextParams.set('after', String(cursor))
    navigate({ search: nextParams.toString() }, { state: { cursors: trail }, replace })
  }

  function previous(replace = false) {
    if (isCursorCollection) {
      navigateCursor(cursors.at(-1) ?? 0, cursors.slice(0, -1), limit, replace)
      return
    }
    navigate({ search: pageNumber > 2 ? '?page=' + (pageNumber - 1) : '' })
  }

  function next() {
    if (!isCursorCollection) {
      navigate({ search: '?page=' + (pageNumber + 1) })
      return
    }
    if (query.data?.nextAfter) {
      navigateCursor(query.data.nextAfter, [...cursors, after])
    }
  }

  const reconcile = useEffectEvent(() => {
    if (query.data?.missing?.length) library.forget(query.data.missing)
    if (after && query.data?.items.length === 0) previous(true)
  })

  useEffect(() => {
    if (!query.isFetching && !query.error) reconcile()
  }, [query.data, query.isFetching, query.error, after])

  return {
    data: query.data,
    error: query.error,
    refetch: query.refetch,
    isPending: query.isPending,
    isFetching: query.isFetching,
    directCursor: after > 0 && cursors.length === 0,
    from: { collection, search, state },
    limit,
    previous,
    next,
    changeLimit: (size: number) => navigateCursor(0, [], size),
    hasPrevious: isCursorCollection ? after > 0 : pageNumber > 1,
    hasNext: isCursorCollection ? Boolean(query.data?.nextAfter) : pageNumber * limit < savedIds.length,
  }
}
