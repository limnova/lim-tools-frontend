import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Flex, Spin, Tag, Typography } from 'antd'
import { AuthCard, AuthFrame } from '../auth/AuthFrame'
import { clearInvitation, pendingInvitation } from '../auth/invitation'
import { useSession } from '../auth/session'
import { ApiError } from './api'
import { queryKeys } from './queryKeys'
import { ROLE_COPY } from './roles'
import { routes } from './routes'

export function JoinProject() {
  const { owner, name, api, signOut } = useSession()
  const [token] = useState(pendingInvitation)
  const client = useQueryClient()
  const navigate = useNavigate()

  function leave(path: string) {
    clearInvitation()
    navigate(path, { replace: true })
  }

  const preview = useQuery({
    queryKey: queryKeys.invitationPreview(token),
    queryFn: ({ signal }) => api.preview(token, signal),
    enabled: !owner && Boolean(token),
    gcTime: 0,
  })

  const accept = useMutation({
    mutationFn: () => api.accept(token),
    onSuccess({ projectId }) {
      client.invalidateQueries({ queryKey: queryKeys.lists() })
      leave(routes.project(projectId))
    },
  })

  const error = accept.error || preview.error
  const unavailable = error instanceof ApiError && error.invitationUnavailable
  const canAccept = !owner && Boolean(token) && !preview.error && Boolean(preview.data) && !unavailable

  let body: ReactNode = null
  if (!token) {
    body = <Typography.Paragraph>缺少邀请信息，请重新打开完整的邀请链接。</Typography.Paragraph>
  } else if (owner) {
    body = (
      <Typography.Paragraph>
        当前登录的是所有者账号。请将链接私下发给朋友，或切换到朋友的账号。
      </Typography.Paragraph>
    )
  } else if (preview.isLoading) {
    body = <Spin />
  } else if (canAccept && preview.data) {
    const role = ROLE_COPY[preview.data.role]
    body = (
      <>
        <Typography.Title level={4}>{preview.data.name}</Typography.Title>
        <Flex align="center" gap="small" wrap>
          <Tag color="blue">{role.label}</Tag>
          <Typography.Text>{role.joinDescription}</Typography.Text>
        </Flex>
        <Typography.Paragraph>
          将以「{name}」加入。所有者会看到你的账号 ID，这条邀请只能使用一次。
        </Typography.Paragraph>
      </>
    )
  }

  return (
    <AuthFrame>
      <title>项目邀请 · Lim Tools</title>
      <AuthCard title="项目邀请">
        <Flex vertical gap="middle">
          {body}
          {error && <Alert type="warning" showIcon title={error.message} />}
          {preview.error && !unavailable && <Button onClick={() => preview.refetch()}>重试</Button>}
          {canAccept && (
            <Button type="primary" loading={accept.isPending} onClick={() => accept.mutate()}>
              接受邀请
            </Button>
          )}
          <Button disabled={accept.isPending} onClick={() => leave(routes.projects())}>
            返回项目管理
          </Button>
          {token && (
            <Button type="text" disabled={accept.isPending} onClick={signOut}>
              切换账号
            </Button>
          )}
        </Flex>
      </AuthCard>
    </AuthFrame>
  )
}
