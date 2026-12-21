import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App,
  Button,
  Divider,
  Drawer,
  Empty,
  Flex,
  Form,
  Input,
  List,
  Modal,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import { CopyOutlined, LinkOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSession } from '../auth/session'
import type { Invitation, Project, Share, ShareRole } from './api'
import { formItemFeedback } from './formFeedback'
import { ProjectTime } from './ProjectParts'
import { ROLE_COPY, ROLE_OPTIONS } from './roles'

type ShareState = 'joined' | 'expired' | 'pending'

interface RemovalCopy {
  title: string
  confirmText: string
  successMessage: string
  actionLabel: string
  description: (label: string) => string
}

const REMOVAL_COPY: Record<'joined' | 'pending', RemovalCopy> = {
  joined: {
    title: '移除访问权限',
    confirmText: '确认移除',
    successMessage: '已移除访问权限',
    actionLabel: '移除',
    description: label => `「${label}」将无法继续访问这个项目。`,
  },
  pending: {
    title: '撤销邀请',
    confirmText: '确认撤销',
    successMessage: '邀请已撤销',
    actionLabel: '撤销',
    description: label => `「${label}」的邀请链接会立即失效。如果已经领取，访问权限也会一并移除。`,
  },
}

function removalCopy(share: Share) {
  if (share.userId) return REMOVAL_COPY.joined
  return REMOVAL_COPY.pending
}

function shareState(share: Share, expired: boolean): ShareState {
  if (share.userId) return 'joined'
  if (expired) return 'expired'
  return 'pending'
}

function pendingInvitation(
  latest: Invitation | undefined,
  active: Share | undefined,
  expired: (share: Share) => boolean,
) {
  if (!latest || !active) return null
  if (active.userId || expired(active)) return null
  return { token: latest.token, share: active }
}

function InviteLink({ token, share }: { token: string; share: Share }) {
  const { message } = App.useApp()
  const link = window.location.origin + '/join#invite=' + encodeURIComponent(token)
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      message.success('邀请链接已复制')
    } catch {
      message.warning('请选中下方链接手动复制')
    }
  }
  return (
    <Alert
      type="info"
      title={
        <>
          「{share.label}」的{ROLE_COPY[share.role].label}邀请
        </>
      }
      description={
        <Flex vertical gap="small">
          <Space.Compact block>
            <Input
              aria-label="邀请链接"
              readOnly
              value={link}
              onFocus={event => event.target.select()}
            />
            <Button icon={<CopyOutlined aria-hidden="true" />} onClick={copy}>
              复制邀请链接
            </Button>
          </Space.Compact>
          <Typography.Text type="secondary">
            关闭面板或生成新邀请后无法再次查看这条链接。请私下发送。
          </Typography.Text>
        </Flex>
      }
    />
  )
}

function ShareDescription({ item, state }: { item: Share; state: ShareState }) {
  if (state === 'expired') return <Tag>已过期</Tag>
  return <ShareStatus item={item} />
}

function ShareStatus({ item }: { item: Share }) {
  if (item.userId) {
    return (
      <Space size="small" wrap>
        <Tag color="green">已加入</Tag>
        <Typography.Text type="secondary">{item.userId}</Typography.Text>
      </Space>
    )
  }
  return (
    <Space size="small" wrap>
      <Tag color="blue">待领取</Tag>
      <Typography.Text type="secondary">
        <ProjectTime value={item.expiresAt} /> 到期
      </Typography.Text>
    </Space>
  )
}

interface ShareListProps {
  items: Share[]
  loading: boolean
  error: Error | null
  busy: boolean
  expired: (item: Share) => boolean
  onEdit: (item: Share, role: ShareRole) => void
  onRevoke: (item: Share) => void
}

function ShareList({ items, loading, error, busy, expired, onEdit, onRevoke }: ShareListProps) {
  if (error) return <Alert type="error" title={error.message} showIcon />
  if (loading) return <Spin />
  if (!items.length) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚未邀请朋友" />
  }
  return (
    <List
      size="small"
      dataSource={items}
      rowKey="id"
      renderItem={item => {
        const state = shareState(item, expired(item))
        const removal = removalCopy(item)
        return (
          <List.Item
            actions={[
              <Select<ShareRole>
                key="role"
                size="small"
                aria-label={'修改权限：' + item.label}
                value={item.role}
                options={ROLE_OPTIONS}
                onChange={role => onEdit(item, role)}
                disabled={busy || state === 'expired'}
              />,
              <Button
                key="revoke"
                size="small"
                type="text"
                danger
                disabled={busy}
                onClick={() => onRevoke(item)}
              >
                {removal.actionLabel}
              </Button>,
            ]}
          >
            <List.Item.Meta
              title={<Typography.Text strong>{item.label}</Typography.Text>}
              description={<ShareDescription item={item} state={state} />}
            />
          </List.Item>
        )
      }}
    />
  )
}

export function SharePanel({ project, close }: { project: Project; close: () => void }) {
  const { api } = useSession()
  const { message } = App.useApp()
  const client = useQueryClient()
  const [label, setLabel] = useState('')
  const [role, setRole] = useState<ShareRole>('viewer')
  const [removing, setRemoving] = useState<Share>()
  const [validation, setValidation] = useState('')
  const queryKey = ['shares', project.id]
  const list = useQuery({
    queryKey,
    queryFn: ({ signal }) => api.listShares(project.id, signal),
    gcTime: 0,
  })
  function refresh() {
    return client.invalidateQueries({ queryKey })
  }
  const invite = useMutation({
    mutationFn: () => api.invite(project.id, label.trim(), role),
    onSuccess({ share }) {
      setLabel('')
      setRole('viewer')
      // Keep the one-time link available if the next list request fails.
      client.setQueryData<{ items: Share[] }>(queryKey, data => ({
        items: [share, ...(data?.items.filter(item => item.id !== share.id) ?? [])],
      }))
      refresh()
    },
  })
  const edit = useMutation({
    mutationFn: ({ item, role }: { item: Share; role: ShareRole }) => api.changeRole(item, role),
    onSuccess: () => {
      message.success('权限已更新')
    },
    onError: error => {
      message.error(error.message)
    },
    onSettled: refresh,
  })
  const revoke = useMutation({
    mutationFn: api.revoke,
    onSuccess(_, item) {
      if (invite.data?.share.id === item.id) invite.reset()
      message.success(removalCopy(item).successMessage)
      setRemoving(undefined)
    },
    onSettled: refresh,
  })
  const busy = invite.isPending || edit.isPending || revoke.isPending
  const latest = invite.data
  const active = list.data?.items.find(item => item.id === latest?.share.id)
  const expired = (item: Share) => !item.userId && Date.parse(item.expiresAt) <= list.dataUpdatedAt

  function createInvite() {
    if (busy) return
    if (!label.trim() || Array.from(label.trim()).length > 40 || label.includes('\0')) {
      return setValidation('请填写 1 到 40 个字符的备注')
    }
    invite.mutate()
  }

  const pending = pendingInvitation(latest, active, expired)
  let removal = null
  if (removing) removal = { share: removing, copy: removalCopy(removing) }

  return (
    <Drawer
      open
      title="分享项目"
      onClose={close}
      size={488}
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: !busy }}
    >
      <Flex vertical gap="middle">
        <Flex vertical gap="small">
          <Typography.Title level={4}>{project.name}</Typography.Title>
          <Typography.Text type="secondary">
            每条邀请有效期为 7 天，首位登录并接受邀请的朋友会获得权限，直到你主动移除。
          </Typography.Text>
        </Flex>
        <Form layout="vertical" colon={false} onFinish={createInvite}>
          <Form.Item label="朋友备注" htmlFor="share-label" {...formItemFeedback(validation)}>
            <Space.Compact block>
              <Input
                id="share-label"
                placeholder="昵称，仅自己可见"
                value={label}
                disabled={busy}
                onChange={event => {
                  setLabel(event.target.value)
                  setValidation('')
                  if (invite.error) invite.reset()
                }}
                onPressEnter={event => {
                  if (!event.nativeEvent.isComposing) {
                    event.preventDefault()
                    createInvite()
                  }
                }}
              />
              <Select<ShareRole>
                aria-label="邀请权限"
                options={ROLE_OPTIONS}
                value={role}
                onChange={setRole}
                disabled={busy}
              />
            </Space.Compact>
          </Form.Item>
          <Flex vertical gap="small">
            <Typography.Text type="secondary">{ROLE_COPY[role].shareDescription}</Typography.Text>
            <Button
              icon={<LinkOutlined aria-hidden="true" />}
              block
              type="primary"
              htmlType="submit"
              loading={invite.isPending}
              disabled={edit.isPending || revoke.isPending}
            >
              生成邀请链接
            </Button>
          </Flex>
        </Form>
        {invite.error && <Alert type="error" title={invite.error.message} showIcon />}
        {pending && <InviteLink token={pending.token} share={pending.share} />}

        <Divider />
        <Flex align="center" justify="space-between">
          <Typography.Title level={5}>朋友与邀请</Typography.Title>
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={() => list.refetch()}
            loading={list.isFetching}
            aria-label="刷新共享列表"
          />
        </Flex>
        <ShareList
          items={list.data?.items ?? []}
          loading={list.isPending}
          error={list.error}
          busy={busy}
          expired={expired}
          onEdit={(item, nextRole) => edit.mutate({ item, role: nextRole })}
          onRevoke={item => {
            revoke.reset()
            setRemoving(item)
          }}
        />
      </Flex>
      {removal && (
        <Modal
          open
          centered
          title={removal.copy.title}
          okText={removal.copy.confirmText}
          cancelText="取消"
          confirmLoading={revoke.isPending}
          okButtonProps={{ danger: true }}
          cancelButtonProps={{ disabled: revoke.isPending }}
          onOk={() => revoke.mutate(removal.share)}
          onCancel={() => {
            if (!revoke.isPending) setRemoving(undefined)
          }}
        >
          <Flex vertical gap="small">
            <Typography.Paragraph>{removal.copy.description(removal.share.label)}</Typography.Paragraph>
            {revoke.error && <Alert type="error" title={revoke.error.message} showIcon />}
          </Flex>
        </Modal>
      )}
    </Drawer>
  )
}
