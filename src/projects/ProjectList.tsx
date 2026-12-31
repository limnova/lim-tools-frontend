import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Col, Empty, Flex, Input, Result, Row, Segmented, Tooltip, Typography } from 'antd'
import {
  AppstoreOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { AppLink } from '../AppLink'
import { useSession } from '../auth/session'
import { ErrorBoundary } from '../components/ErrorBoundary'
import type { Library } from './library'
import { ProjectDialog, type Operation } from './ProjectDialog'
import { LoadError, Loading } from './ProjectParts'
import { COLLECTION_TITLES, routes, type Collection } from './routes'
import { useProjectPage } from './useProjectPage'

const ProjectResults = lazy(() => import('./ProjectResults'))

interface EmptyCopy {
  title: string
  hint: string
}

const EMPTY_COPY: Record<Collection, EmptyCopy> = {
  projects: { title: '还没有项目', hint: '' },
  starred: { title: '暂无星标项目', hint: '点击项目旁的星形图标即可收藏。' },
  recent: { title: '暂无访问记录', hint: '这里会显示最近打开的 10 个项目。' },
}

const SHARED_PROJECTS_COPY: EmptyCopy = {
  title: '还没有共享项目',
  hint: '打开所有者发给你的邀请链接，确认加入后就能在这里看到项目。',
}

function emptyCopy(collection: Collection, owner: boolean): EmptyCopy {
  if (collection === 'projects' && !owner) return SHARED_PROJECTS_COPY
  return EMPTY_COPY[collection]
}

const VIEW_OPTIONS = [
  {
    value: 'list' as const,
    icon: <UnorderedListOutlined aria-label="列表视图" />,
    tooltip: '列表视图',
  },
  {
    value: 'grid' as const,
    icon: <AppstoreOutlined aria-label="网格视图" />,
    tooltip: '网格视图',
  },
]

function EmptyList({ collection, onCreate }: { collection: Collection; onCreate: () => void }) {
  const { owner } = useSession()
  const empty = emptyCopy(collection, owner)
  const isAllProjects = collection === 'projects'
  const canCreate = isAllProjects && owner

  return (
    <Flex align="center" justify="center">
      <Empty
        description={
          <Flex vertical align="center" gap={4}>
            <Typography.Text>{empty.title}</Typography.Text>
            {empty.hint && <Typography.Text type="secondary">{empty.hint}</Typography.Text>}
          </Flex>
        }
      >
        {canCreate && (
          <Button type="primary" icon={<PlusOutlined aria-hidden="true" />} onClick={onCreate}>
            新建项目
          </Button>
        )}
        {!isAllProjects && <AppLink to={routes.projects()}>前往项目管理</AppLink>}
      </Empty>
    </Flex>
  )
}

interface ProjectListProps {
  collection: Collection
  library: Library
}

export function ProjectList({ collection, library }: ProjectListProps) {
  const { owner } = useSession()
  const page = useProjectPage(collection, library)
  const navigate = useNavigate()
  const [operation, setOperation] = useState<Operation>()
  const [search, setSearch] = useState('')

  const query = search.trim().toLowerCase()
  const canCreate = collection === 'projects' && owner
  const items = page.data?.items ?? []
  const results = items.filter(
    project => project.name.toLowerCase().includes(query) || ('#' + project.id).includes(query),
  )

  const openCreateDialog = () => setOperation({ kind: 'create' })

  let body: ReactNode
  if (page.error) {
    body = <LoadError error={page.error} retry={page.refetch} />
  } else if (page.isPending) {
    body = <Loading />
  } else if (!items.length) {
    body = <EmptyList collection={collection} onCreate={openCreateDialog} />
  } else {
    body = (
      <Flex vertical gap="middle">
        <Row gutter={[8, 8]} align="middle">
          <Col flex="auto">
            <Input
              aria-label="搜索本页项目"
              placeholder="搜索本页"
              title="按项目名称或 ID 搜索本页"
              prefix={<SearchOutlined aria-hidden="true" />}
              allowClear
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </Col>
          <Col flex="none">
            <Flex align="center" gap="small">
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
                options={VIEW_OPTIONS}
              />
              {canCreate && (
                <Button
                  type="primary"
                  icon={<PlusOutlined aria-hidden="true" />}
                  onClick={openCreateDialog}
                >
                  新建项目
                </Button>
              )}
            </Flex>
          </Col>
        </Row>
        <ErrorBoundary
          fallback={reset => (
            <Result
              status="error"
              title="列表组件加载失败"
              subTitle="请检查网络连接后重试。"
              extra={<Button onClick={reset}>重试</Button>}
            />
          )}
        >
          <Suspense fallback={<Loading />}>
            <ProjectResults
              items={results}
              library={library}
              edit={setOperation}
              page={page}
              filtering={Boolean(query)}
              clearSearch={() => setSearch('')}
            />
          </Suspense>
        </ErrorBoundary>
      </Flex>
    )
  }

  return (
    <>
      <Card role="region" aria-label={COLLECTION_TITLES[collection]}>
        {body}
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
            if (operation.kind === 'create') {
              navigate(routes.project(project.id), { state: { from: page.from } })
            }
            if (operation.kind === 'rename') setSearch('')
          }}
        />
      )}
    </>
  )
}
