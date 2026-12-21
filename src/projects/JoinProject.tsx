import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Flex, Spin, Tag, Typography } from 'antd'
import { AuthCard, AuthFrame } from '../auth/AuthFrame'
import { clearInvitation, pendingInvitation } from '../auth/invitation'
import { useSession } from '../auth/session'
import { ApiError } from './api'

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
    queryKey: ['invitation-preview'],
    queryFn: ({ signal }) => api.preview(token, signal),
    enabled: !owner && !!token,
    gcTime: 0,
  })
  const accept = useMutation({
    mutationFn: () => api.accept(token),
    onSuccess({ projectId }) {
      client.invalidateQueries({ queryKey: ['lists'] })
      leave('/projects/' + projectId)
    },
  })

  const error = accept.error || preview.error
  const unavailable = error instanceof ApiError && [409, 410].includes(error.status)
  const canAccept = !owner && !!token && !preview.error && !!preview.data && !unavailable
  return (
    <AuthFrame>
      <title>项目邀请 · Lim Tools</title>
      <AuthCard title="项目邀请">
        <Flex vertical gap="middle">
          {!token ? (
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              缺少邀请信息，请重新打开完整的邀请链接。
            </Typography.Paragraph>
          ) : owner ? (
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              当前登录的是所有者账号。请将链接私下发给朋友，或切换到朋友的账号。
            </Typography.Paragraph>
          ) : preview.isLoading ? (
            <Spin />
          ) : (
            canAccept && (
              <>
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {preview.data?.name}
                </Typography.Title>
                <Flex align="center" gap="small" wrap>
                  <Tag color="blue">{preview.data?.role === 'editor' ? '可编辑' : '只读'}</Tag>
                  <Typography.Text>
                    {preview.data?.role === 'editor' ? '可以查看和重命名项目' : '可以查看项目'}
                  </Typography.Text>
                </Flex>
                <Typography.Paragraph style={{ marginBottom: 0 }}>
                  将以「{name}」加入。所有者会看到你的账号 ID，这条邀请只能使用一次。
                </Typography.Paragraph>
              </>
            )
          )}
          {error && <Alert type="warning" showIcon title={error.message} />}
          {preview.error && !unavailable && <Button onClick={() => preview.refetch()}>重试</Button>}
          {canAccept && (
            <Button type="primary" loading={accept.isPending} onClick={() => accept.mutate()}>
              接受邀请
            </Button>
          )}
          <Button disabled={accept.isPending} onClick={() => leave('/projects')}>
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
