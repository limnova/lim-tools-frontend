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
import type { Project, Share, ShareRole } from './api'
import { ProjectTime } from './ProjectParts'

const roles = [
  { value: 'viewer', label: '只读' },
  { value: 'editor', label: '可编辑' },
]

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
          「{share.label}」的{share.role === 'editor' ? '可编辑' : '只读'}邀请
        </>
      }
      description={
        <Flex vertical gap="small">
          <Space.Compact block>
            <Input
              aria-label="邀请链接"
              readOnly
              value={link}
              style={{ minWidth: 0 }}
              onFocus={event => event.target.select()}
            />
            <Button icon={<CopyOutlined aria-hidden="true" />} onClick={copy} style={{ flexShrink: 0 }}>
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

function ShareStatus({ item, expired }: { item: Share; expired: boolean }) {
  if (item.userId)
    return (
      <Space size="small" wrap>
        <Tag color="green">已加入</Tag>
        <Typography.Text type="secondary">{item.userId}</Typography.Text>
      </Space>
    )
  if (expired) return <Tag>已过期</Tag>
  return (
    <Space size="small" wrap>
      <Tag color="blue">待领取</Tag>
      <Typography.Text type="secondary">
        <ProjectTime value={item.expiresAt} /> 到期
      </Typography.Text>
    </Space>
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
      message.success(item.userId ? '已移除访问权限' : '邀请已撤销')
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
      <Flex vertical gap="middle" style={{ overflowWrap: 'anywhere' }}>
        <Flex vertical gap="small">
          <Typography.Title level={4} style={{ margin: 0 }}>
            {project.name}
          </Typography.Title>
          <Typography.Text type="secondary">
            每条邀请有效期为 7 天，首位登录并接受邀请的朋友会获得权限，直到你主动移除。
          </Typography.Text>
        </Flex>
        <Form layout="vertical" colon={false} onFinish={createInvite}>
          <Form.Item
            label="朋友备注"
            htmlFor="share-label"
            validateStatus={validation ? 'error' : undefined}
            help={validation ? <span role="alert">{validation}</span> : undefined}
            style={{ marginBottom: 8 }}
          >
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
                options={roles}
                value={role}
                onChange={setRole}
                disabled={busy}
                style={{ width: 108 }}
              />
            </Space.Compact>
          </Form.Item>
          <Flex vertical gap="small">
            <Typography.Text type="secondary">
              {role === 'viewer' ? '朋友可以查看这个项目。' : '朋友可以查看和重命名这个项目。'}
            </Typography.Text>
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
        {latest && active && !active.userId && !expired(active) && (
          <InviteLink token={latest.token} share={active} />
        )}

        <Divider style={{ margin: 0 }} />
        <Flex align="center" justify="space-between">
          <Typography.Title level={5} style={{ margin: 0 }}>
            朋友与邀请
          </Typography.Title>
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={() => list.refetch()}
            loading={list.isFetching}
            aria-label="刷新共享列表"
          />
        </Flex>
        {list.error ? (
          <Alert type="error" title={list.error.message} showIcon />
        ) : list.isPending ? (
          <Spin />
        ) : !list.data.items.length ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚未邀请朋友" />
        ) : (
          <List
            size="small"
            dataSource={list.data.items}
            rowKey="id"
            renderItem={item => (
              <List.Item
                actions={[
                  <Select<ShareRole>
                    key="role"
                    size="small"
                    style={{ width: 88 }}
                    aria-label={'修改权限：' + item.label}
                    value={item.role}
                    options={roles}
                    onChange={role => edit.mutate({ item, role })}
                    disabled={busy || expired(item)}
                  />,
                  <Button
                    key="revoke"
                    size="small"
                    type="text"
                    danger
                    disabled={busy}
                    onClick={() => {
                      revoke.reset()
                      setRemoving(item)
                    }}
                  >
                    {item.userId ? '移除' : '撤销'}
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={<Typography.Text strong>{item.label}</Typography.Text>}
                  description={<ShareStatus item={item} expired={expired(item)} />}
                />
              </List.Item>
            )}
          />
        )}
      </Flex>
      {removing && (
        <Modal
          open
          centered
          title={removing.userId ? '移除访问权限' : '撤销邀请'}
          okText={removing.userId ? '确认移除' : '确认撤销'}
          cancelText="取消"
          confirmLoading={revoke.isPending}
          okButtonProps={{ danger: true }}
          cancelButtonProps={{ disabled: revoke.isPending }}
          onOk={() => revoke.mutate(removing)}
          onCancel={() => {
            if (!revoke.isPending) setRemoving(undefined)
          }}
        >
          <Flex vertical gap="small">
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              {removing.userId
                ? '「' + removing.label + '」将无法继续访问这个项目。'
                : '「' + removing.label + '」的邀请链接会立即失效。如果已经领取，访问权限也会一并移除。'}
            </Typography.Paragraph>
            {revoke.error && <Alert type="error" title={revoke.error.message} showIcon />}
          </Flex>
        </Modal>
      )}
    </Drawer>
  )
}
