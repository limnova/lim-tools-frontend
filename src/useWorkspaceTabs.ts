import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { validId } from './projects/api'
import { titles, type Collection } from './projects/library'

interface Page {
  path: string
  search: string
  state: unknown
  filter?: string
}

const home: Page = { path: '/projects', search: '', state: null }

export function describePage(path: string) {
  const collection = (Object.keys(titles) as Collection[]).find(key => path === '/' + key)
  if (collection) return { title: titles[collection], collection }
  const detail = path.match(/^\/projects\/([1-9]\d*)$/)
  if (detail && validId(Number(detail[1])))
    return { title: '项目详情', id: detail[1], collection: 'projects' as const }
  return { title: '页面不存在' }
}

export function useWorkspaceTabs() {
  const location = useLocation()
  const navigate = useNavigate()
  const path = location.pathname.replace(/\/$/, '') || home.path
  const [visited, setVisited] = useState([home])
  const [lastEntry, setLastEntry] = useState<string>()

  // Each route gets one tab. Keep its last cursor and back stack in this session only.
  if (lastEntry !== location.key && describePage(path).collection && location.pathname !== '/') {
    setLastEntry(location.key)
    const page = { path, search: location.search, state: location.state }
    setVisited(pages =>
      pages.some(item => item.path === path)
        ? pages.map(item => (item.path === path ? { ...item, ...page } : item))
        : [...pages, page],
    )
  }

  function open(page: Page, replace = false) {
    navigate(page.path + page.search, { state: page.state, replace })
  }

  function close(key: string) {
    const index = visited.findIndex(item => item.path === key)
    if (index === -1 && path === key) open(visited[0], true)
    if (index <= 0) return
    if (path === key) open(visited[index - 1], true)
    setVisited(pages => pages.filter(item => item.path !== key))
  }

  function forgetProjects(ids: number[]) {
    const removed = new Set(ids.map(id => '/projects/' + id))
    setVisited(pages => pages.filter(item => !removed.has(item.path)))
  }

  const paths = visited.map(item => item.path)
  // An unavailable project stays visible until the user leaves its error page.
  if (!paths.includes(path)) paths.push(path)

  return {
    path,
    paths,
    select(key: string) {
      const page = visited.find(item => item.path === key)
      if (page) open(page)
    },
    close,
    forgetProjects,
    filter: visited.find(item => item.path === path)?.filter ?? '',
    setFilter(filter: string) {
      setVisited(pages => pages.map(item => (item.path === path ? { ...item, filter } : item)))
    },
  }
}
