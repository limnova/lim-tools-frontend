import { Alert, Button, Empty, List, Select, Space, Spin, Tag, Typography } from 'antd'
import type { Share, ShareRole } from './api'
import { ProjectTime } from './ProjectParts'
import { ROLE_OPTIONS } from './roles'
import { removalCopy } from './useProjectShares'

function ShareStatusBadge({ item }: { item: Share }) {
  if (item.userId) {
    return (
      <Space size="small" wrap>
        <Tag color="green">已加入</Tag>
        <Typography.Text type="secondary">{item.userId}</Typography.Text>
      </Space>
    )
  }
  if (item.expired) {
    return <Tag>已过期</Tag>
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
  onEditRole: (item: Share, role: ShareRole) => void
  onRevoke: (item: Share) => void
}

export function ShareList({ items, loading, error, busy, onEditRole, onRevoke }: ShareListProps) {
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
                onChange={role => onEditRole(item, role)}
                disabled={busy || item.expired}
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
              description={<ShareStatusBadge item={item} />}
            />
          </List.Item>
        )
      }}
    />
  )
}
