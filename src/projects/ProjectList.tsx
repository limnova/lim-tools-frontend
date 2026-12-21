import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Empty, Flex, Grid, Input, Segmented, Tooltip, Typography, theme } from 'antd'
import {
  AppstoreOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { AppLink } from '../AppLink'
import { titles, type Collection, type Library } from './library'
import { ProjectDialog, type Operation } from './ProjectDialog'
import { LoadError, Loading } from './ProjectParts'
import { useProjectPage } from './useProjectPage'
import { useSession } from '../auth/session'

const ProjectResults = lazy(() => import('./ProjectResults'))

const emptyMessages = {
  projects: ['还没有项目', ''],
  starred: ['暂无星标项目', '点击项目旁的星形图标即可收藏。'],
  recent: ['暂无访问记录', '这里会显示最近打开的 10 个项目。'],
}

function EmptyList({ collection, create }: { collection: Collection; create: () => void }) {
  const { owner } = useSession()
  const all = collection === 'projects'
  const [title, hint] =
    all && !owner
      ? ['还没有共享项目', '打开所有者发给你的邀请链接，确认加入后就能在这里看到项目。']
      : emptyMessages[collection]

  return (
    <Flex align="center" justify="center" style={{ minHeight: 300, padding: '24px 0' }}>
      <Empty
        description={
          <Flex vertical align="center" gap={4}>
            <Typography.Text>{title}</Typography.Text>
            {hint && <Typography.Text type="secondary">{hint}</Typography.Text>}
          </Flex>
        }
      >
        {all && owner && (
          <Button type="primary" icon={<PlusOutlined aria-hidden="true" />} onClick={create}>
            新建项目
          </Button>
        )}
        {!all && <AppLink to="/projects">前往项目管理</AppLink>}
      </Empty>
    </Flex>
  )
}

interface Props {
  collection: Collection
  library: Library
  search: string
  setSearch: (search: string) => void
}

export function ProjectList({ collection, library, search, setSearch }: Props) {
  const { owner } = useSession()
  const { token } = theme.useToken()
  const page = useProjectPage(collection, library)
  const navigate = useNavigate()
  const [operation, setOperation] = useState<Operation>()
  const mobile = Grid.useBreakpoint().md === false
  const query = search.trim().toLowerCase()
  const all = collection === 'projects'
  const items = page.data?.items ?? []
  const results = items.filter(p => p.name.toLowerCase().includes(query) || ('#' + p.id).includes(query))

  function create() {
    setOperation({ kind: 'create' })
  }

  return (
    <>
      <Card
        role="region"
        aria-label={titles[collection]}
        styles={mobile ? { body: { padding: token.padding } } : undefined}
      >
        {page.error ? (
          <LoadError error={page.error} retry={page.refetch} />
        ) : page.isPending ? (
          <Loading />
        ) : !items.length ? (
          <EmptyList collection={collection} create={create} />
        ) : (
          <>
            <Flex wrap align="center" gap="small" style={{ marginBottom: 16 }}>
              <Input
                aria-label="搜索本页项目"
                placeholder="搜索本页"
                title="按项目名称或 ID 搜索本页"
                prefix={<SearchOutlined aria-hidden="true" />}
                allowClear
                style={{ width: 280, maxWidth: '100%' }}
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
              <Flex align="center" gap="small" style={{ marginInlineStart: 'auto' }}>
                <Tooltip title="刷新">
                  <Button
                    type="text"
                    icon={<ReloadOutlined />}
                    aria-label="刷新"
                    loading={page.isFetching}
                    onClick={() => page.refetch()}
                  />
                </Tooltip>
                <Segmented<'list' | 'grid'>
                  value={library.view}
                  onChange={library.setView}
                  options={[
                    {
                      value: 'list',
                      icon: <UnorderedListOutlined aria-label="列表视图" />,
                      tooltip: '列表视图',
                    },
                    { value: 'grid', icon: <AppstoreOutlined aria-label="网格视图" />, tooltip: '网格视图' },
                  ]}
                />
                {all && owner && (
                  <Button
                    type="primary"
                    icon={<PlusOutlined aria-hidden="true" />}
                    onClick={create}
                  >
                    新建项目
                  </Button>
                )}
              </Flex>
            </Flex>
            <Suspense fallback={<Loading />}>
              <ProjectResults
                items={results}
                library={library}
                edit={setOperation}
                page={page}
                filtering={!!query}
                clearSearch={() => setSearch('')}
              />
            </Suspense>
          </>
        )}
      </Card>
      {operation && (
        <ProjectDialog
          operation={operation}
          close={() => setOperation(undefined)}
          reload={() => {
            setOperation(undefined)
            page.refetch()
          }}
          saved={project => {
            setOperation(undefined)
            if (operation.kind === 'delete') library.forget([project.id])
            if (operation.kind === 'create')
              navigate('/projects/' + project.id, { state: { from: page.from } })
            if (operation.kind === 'rename') setSearch('')
          }}
        />
      )}
    </>
  )
}
