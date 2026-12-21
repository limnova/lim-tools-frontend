import { useEffect, useEffectEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { ApiError, validId, type Api, type ProjectPage } from './api'
import { type Collection, type Library } from './library'

// Local collections store IDs only. Fetch one visible page and drop confirmed deletions.
async function loadSaved(api: Api, ids: number[], signal: AbortSignal) {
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

export function useProjectPage(collection: Collection, library: Library) {
  const { api, owner } = useSession()
  const [params] = useSearchParams()
  const { state, search } = useLocation()
  const navigate = useNavigate()
  const all = collection === 'projects'
  const limitParam = Number(params.get('limit'))
  const limit = all && [20, 50].includes(limitParam) ? limitParam : 10
  const afterParam = Number(params.get('after'))
  const after = all && validId(afterParam) ? afterParam : 0
  // The API returns the next cursor only. Keep the way back with this history entry.
  const cursors: number[] = state?.cursors ?? []
  const ids = all ? [] : library[collection]
  const page = Math.min(
    Math.max(1, Math.floor(Number(params.get('page'))) || 1),
    Math.ceil(ids.length / limit) || 1,
  )
  const visible = ids.slice((page - 1) * limit, page * limit)

  const query = useQuery<ProjectPage & { missing?: number[] }>({
    queryKey: all ? ['lists', collection, limit, after] : ['lists', collection, visible],
    queryFn: ({ signal }) => (all ? api.listProjects(after, limit, signal) : loadSaved(api, visible, signal)),
    gcTime: owner ? undefined : 0,
  })

  function go(cursor: number, trail: number[], size = limit, replace = false) {
    const next = new URLSearchParams()
    if (size !== 10) next.set('limit', String(size))
    if (cursor) next.set('after', String(cursor))
    navigate({ search: next.toString() }, { state: { cursors: trail }, replace })
  }

  function previous(replace = false) {
    if (all) go(cursors.at(-1) ?? 0, cursors.slice(0, -1), limit, replace)
    else navigate({ search: page > 2 ? '?page=' + (page - 1) : '' })
  }

  function next() {
    if (!all) navigate({ search: '?page=' + (page + 1) })
    else if (query.data?.nextAfter) go(query.data.nextAfter, [...cursors, after])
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
    changeLimit: (size: number) => go(0, [], size),
    hasPrevious: all ? after > 0 : page > 1,
    hasNext: all ? !!query.data?.nextAfter : page * limit < ids.length,
  }
}
