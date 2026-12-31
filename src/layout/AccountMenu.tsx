import type { CSSProperties } from 'react'
import { Avatar, Button, Dropdown, Flex, Typography, theme } from 'antd'
import { DownOutlined, LogoutOutlined } from '@ant-design/icons'
import { useSession } from '../auth/session'

const INHERIT_COLOR: CSSProperties = { color: 'inherit' }

export function AccountMenu({ compact }: { compact: boolean }) {
  const { token } = theme.useToken()
  const { name, owner, signOut, userId } = useSession()

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: 'role',
            type: 'group',
            label: owner ? '工作区所有者' : '受邀用户',
            children: [
              {
                key: 'id',
                label: <Typography.Text type="secondary">{userId}</Typography.Text>,
                disabled: true,
              },
            ],
          },
          { type: 'divider' },
          {
            key: 'logout',
            icon: <LogoutOutlined aria-hidden="true" />,
            label: '退出登录',
            onClick: signOut,
          },
        ],
      }}
    >
      <Button
        type="text"
        style={{ color: token.colorTextLightSolid }}
        aria-label="账号菜单"
        title={name}
      >
        <Flex component="span" align="center" gap={4}>
          <Avatar>{Array.from(name)[0]?.toUpperCase()}</Avatar>
          {!compact && (
            <>
              <Typography.Text style={INHERIT_COLOR}>{name}</Typography.Text>
              <DownOutlined aria-hidden="true" />
            </>
          )}
        </Flex>
      </Button>
    </Dropdown>
  )
}
