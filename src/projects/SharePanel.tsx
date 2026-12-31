import { useState } from 'react'
import { Alert, Button, Divider, Drawer, Flex, Form, Input, Modal, Select, Space, Typography } from 'antd'
import { LinkOutlined, ReloadOutlined } from '@ant-design/icons'
import type { Project, Share, ShareRole } from './api'
import { formItemFeedback } from './formFeedback'
import { InviteLinkAlert } from './InviteLinkAlert'
import { ROLE_COPY, ROLE_OPTIONS } from './roles'
import { ShareList } from './ShareList'
import { removalCopy, useProjectShares } from './useProjectShares'
import { validateShareLabel } from './validation'

interface SharePanelProps {
  project: Project
  close: () => void
}

export function SharePanel({ project, close }: SharePanelProps) {
  const [label, setLabel] = useState('')
  const [role, setRole] = useState<ShareRole>('viewer')
  const [removing, setRemoving] = useState<Share>()
  const [validation, setValidation] = useState('')
  const { list, invite, editRole, revoke, busy, pendingInvite } = useProjectShares(project.id)

  function createInvite() {
    if (busy) return
    const problem = validateShareLabel(label)
    if (problem) {
      setValidation(problem)
      return
    }
    invite.mutate(
      { label: label.trim(), role },
      {
        onSuccess() {
          setLabel('')
          setRole('viewer')
        },
      },
    )
  }

  function confirmRevoke(target: Share) {
    revoke.mutate(target, {
      onSuccess() {
        setRemoving(undefined)
      },
    })
  }

  const removal = removing ? { share: removing, copy: removalCopy(removing) } : null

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
              disabled={editRole.isPending || revoke.isPending}
            >
              生成邀请链接
            </Button>
          </Flex>
        </Form>
        {invite.error && <Alert type="error" title={invite.error.message} showIcon />}
        {pendingInvite && <InviteLinkAlert token={pendingInvite.token} share={pendingInvite.share} />}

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
          onEditRole={(item, nextRole) => editRole.mutate({ item, role: nextRole })}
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
          onOk={() => confirmRevoke(removal.share)}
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
