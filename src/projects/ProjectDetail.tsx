import { useEffect, useEffectEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { App, Button, Card, Descriptions, Divider, Flex, Grid, Tag, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  CopyOutlined,
  EditOutlined,
  DeleteOutlined,
  ShareAltOutlined,
} from '@ant-design/icons'
import { ApiError, validId } from './api'
import { useSession } from '../auth/session'
import { SharePanel } from './SharePanel'
import { titles, type Collection, type Library } from './library'
import { LoadError, Loading, ProjectTime, StarButton } from './ProjectParts'
import { ProjectDialog, type Operation } from './ProjectDialog'

export function ProjectDetail({ library }: { library: Library }) {
  const { api, owner } = useSession()
  const param = useParams().id ?? ''
  const id = /^[1-9]\d*$/.test(param) ? Number(param) : 0
  const { state } = useLocation()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const mobile = Grid.useBreakpoint().sm === false
  const [operation, setOperation] = useState<Operation>()
  const [sharing, setSharing] = useState(false)
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['project', id],
    queryFn: ({ signal }) => api.getProject(id, signal),
    gcTime: owner ? undefined : 0,
    enabled: validId(id),
  })

  const recordVisit = useEffectEvent(() => {
    if (error instanceof ApiError && error.missing) library.forget([id])
    else if (data && !error) library.visit(id)
  })
  useEffect(() => {
    recordVisit()
  }, [id, data, error])

  if (!validId(id)) return <Navigate replace to="/projects" />
  const from = state?.from
  const origin: Collection =
    from?.collection === 'recent' || from?.collection === 'starred' ? from.collection : 'projects'
  const back = '/' + origin + (from?.search ?? '')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/projects/' + id)
      message.success('项目链接已复制')
    } catch {
      message.warning('复制失败，请从地址栏复制项目链接')
    }
  }

  return (
    <>
      <Link className="back-link" to={back} state={from?.state} replace>
        <ArrowLeftOutlined aria-hidden="true" />
        返回{titles[origin]}
      </Link>
      <Card>
        {error ? (
          <LoadError error={error} retry={refetch} />
        ) : isPending ? (
          <Loading />
        ) : (
          <>
            <div className="detail-heading">
              <Flex align="center" gap="small" className="project-title">
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {data.name}
                </Typography.Title>
                {!owner && <Tag color="blue">{data.access === 'editor' ? '可编辑' : '只读'}</Tag>}
                <StarButton id={id} library={library} />
              </Flex>
              <div className="detail-actions">
                <Button
                  aria-label="复制链接"
                  title="复制项目链接，仅已获授权的账号可打开"
                  icon={<CopyOutlined aria-hidden="true" />}
                  onClick={copyLink}
                >
                  复制链接
                </Button>
                {data.access !== 'viewer' && (
                  <Button
                    icon={<EditOutlined aria-hidden="true" />}
                    onClick={() => setOperation({ kind: 'rename', project: data })}
                  >
                    重命名
                  </Button>
                )}
                {owner && (
                  <>
                    <Button
                      danger
                      icon={<DeleteOutlined aria-hidden="true" />}
                      onClick={() => setOperation({ kind: 'delete', project: data })}
                    >
                      删除
                    </Button>
                    <Button
                      type="primary"
                      icon={<ShareAltOutlined aria-hidden="true" />}
                      onClick={() => setSharing(true)}
                    >
                      分享项目
                    </Button>
                  </>
                )}
              </div>
            </div>
            <Divider />
            <Descriptions
              layout={mobile ? 'horizontal' : 'vertical'}
              colon={false}
              size="small"
              column={{ xs: 1, sm: 2, md: 2, lg: 4 }}
              items={[
                { key: 'id', label: '项目 ID', children: '#' + id },
                { key: 'version', label: '当前版本', children: 'v' + data.version },
                { key: 'created', label: '创建时间', children: <ProjectTime value={data.createdAt} /> },
                { key: 'updated', label: '更新时间', children: <ProjectTime value={data.updatedAt} /> },
              ]}
            />
          </>
        )}
      </Card>
      {owner && sharing && data && !error && <SharePanel project={data} close={() => setSharing(false)} />}
      {operation && (
        <ProjectDialog
          operation={operation}
          close={() => setOperation(undefined)}
          reload={() => {
            setOperation(undefined)
            refetch()
          }}
          saved={() => {
            setOperation(undefined)
            if (operation.kind === 'delete') {
              library.forget([id])
              navigate(back, { state: from?.state, replace: true })
            }
          }}
        />
      )}
    </>
  )
}
