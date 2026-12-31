import { Button, Card, Dropdown, Empty, Flex, List, Select, Space, Table, Typography } from 'antd'
import type { MenuProps } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { AppLink } from '../AppLink'
import type { Project } from './api'
import type { Library } from './library'
import type { Operation } from './ProjectDialog'
import { ProjectTime, StarButton } from './ProjectParts'
import { routes } from './routes'
import type { useProjectPage } from './useProjectPage'

type PageController = ReturnType<typeof useProjectPage>

interface ProjectResultsProps {
  page: PageController
  filtering: boolean
  clearSearch: () => void
  items: Project[]
  library: Library
  edit: (action: Operation) => void
}

const PAGE_SIZE_OPTIONS = [10, 20, 50].map(value => ({ value, label: value + ' 条/页' }))

function projectMenuItems(project: Project): NonNullable<MenuProps['items']> {
  const items: NonNullable<MenuProps['items']> = [
    { key: 'rename', label: '重命名', icon: <EditOutlined aria-hidden="true" /> },
  ]
  if (project.access === 'owner') {
    items.push({
      key: 'delete',
      label: '删除',
      danger: true,
      icon: <DeleteOutlined aria-hidden="true" />,
    })
  }
  return items
}

function ProjectNameLink({ project, from }: { project: Project; from: PageController['from'] }) {
  return (
    <AppLink to={routes.project(project.id)} state={{ from }} title={project.name}>
      {project.name}
    </AppLink>
  )
}

function ProjectActions({
  project,
  library,
  onEdit,
}: {
  project: Project
  library: Library
  onEdit: (action: Operation) => void
}) {
  if (project.access === 'viewer') return <StarButton library={library} id={project.id} />
  return (
    <Space size={4}>
      <StarButton library={library} id={project.id} />
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        menu={{
          items: projectMenuItems(project),
          onClick: ({ key }) => {
            onEdit({ kind: key === 'rename' ? 'rename' : 'delete', project })
          },
        }}
      >
        <Button
          type="text"
          size="small"
          icon={<EllipsisOutlined />}
          aria-label={'更多操作：' + project.name}
          title="更多操作"
        />
      </Dropdown>
    </Space>
  )
}

function ProjectGrid({
  items,
  library,
  from,
  onEdit,
}: {
  items: Project[]
  library: Library
  from: PageController['from']
  onEdit: (action: Operation) => void
}) {
  return (
    <List
      grid={{ gutter: [16, 16], xs: 1, sm: 2, md: 2, lg: 3, xl: 3, xxl: 4 }}
      dataSource={items}
      rowKey="id"
      renderItem={project => (
        <List.Item>
          <Card
            size="small"
            title={<ProjectNameLink project={project} from={from} />}
            extra={<ProjectActions project={project} library={library} onEdit={onEdit} />}
          >
            <Space orientation="vertical" size={4}>
              <Typography.Text type="secondary">
                #{project.id} · v{project.version}
              </Typography.Text>
              <Typography.Text>
                更新于 <ProjectTime value={project.updatedAt} />
              </Typography.Text>
            </Space>
          </Card>
        </List.Item>
      )}
    />
  )
}

function ProjectTable({
  items,
  library,
  from,
  onEdit,
}: {
  items: Project[]
  library: Library
  from: PageController['from']
  onEdit: (action: Operation) => void
}) {
  return (
    <Table<Project>
      rowKey="id"
      tableLayout="fixed"
      dataSource={items}
      pagination={false}
      columns={[
        {
          title: '项目名称',
          key: 'name',
          ellipsis: true,
          render: (_, project) => <ProjectNameLink project={project} from={from} />,
        },
        { title: '项目 ID', dataIndex: 'id', width: 96, responsive: ['lg'], render: id => '#' + id },
        {
          title: '版本',
          dataIndex: 'version',
          width: '10%',
          responsive: ['lg'],
          render: version => 'v' + version,
        },
        {
          title: '创建时间',
          dataIndex: 'createdAt',
          width: 178,
          responsive: ['xl'],
          render: value => <ProjectTime value={value} />,
        },
        {
          title: '更新时间',
          dataIndex: 'updatedAt',
          width: 178,
          responsive: ['sm'],
          render: value => <ProjectTime value={value} />,
        },
        {
          title: '操作',
          key: 'actions',
          align: 'center',
          width: 96,
          render: (_, project) => (
            <ProjectActions project={project} library={library} onEdit={onEdit} />
          ),
        },
      ]}
    />
  )
}

function PaginationBar({
  page,
  filtering,
  count,
}: {
  page: PageController
  filtering: boolean
  count: number
}) {
  const previousLabel = page.directCursor ? '返回首页' : '上一页'
  const summary = filtering ? `本页匹配 ${count} 项` : `本页 ${count} 项`

  return (
    <Flex align="center" wrap justify="space-between" gap="small">
      <Typography.Text type="secondary" aria-live="polite">
        {summary}
      </Typography.Text>
      <Flex align="center" wrap gap="small">
        {page.from.collection === 'projects' && (
          <Select
            aria-label="每页数量"
            value={page.limit}
            onChange={page.changeLimit}
            options={PAGE_SIZE_OPTIONS}
          />
        )}
        <Button
          aria-label={previousLabel}
          icon={<LeftOutlined />}
          disabled={!page.hasPrevious}
          onClick={() => page.previous()}
        >
          {previousLabel}
        </Button>
        <Button
          aria-label="下一页"
          icon={<RightOutlined />}
          iconPlacement="end"
          disabled={!page.hasNext}
          onClick={page.next}
        >
          下一页
        </Button>
      </Flex>
    </Flex>
  )
}

export default function ProjectResults({
  items,
  library,
  page,
  edit,
  filtering,
  clearSearch,
}: ProjectResultsProps) {
  let content = (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="本页没有匹配的项目">
      <Button onClick={clearSearch}>清空搜索</Button>
    </Empty>
  )

  if (items.length) {
    content =
      library.view === 'grid' ? (
        <ProjectGrid items={items} library={library} from={page.from} onEdit={edit} />
      ) : (
        <ProjectTable items={items} library={library} from={page.from} onEdit={edit} />
      )
  }

  return (
    <Flex vertical gap="middle">
      {content}
      <PaginationBar page={page} filtering={filtering} count={items.length} />
    </Flex>
  )
}
