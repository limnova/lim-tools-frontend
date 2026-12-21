import type { ReactNode } from 'react'
import { Button, Card, Flex, Spin, Typography, theme } from 'antd'

const pageStyle = { minHeight: '100dvh', padding: '32px 16px', boxSizing: 'border-box' } as const
const cardStyle = { width: 'min(100%, 412px)', overflowWrap: 'anywhere' } as const

function useAuthPageStyle() {
  const { token } = theme.useToken()
  return { ...pageStyle, background: token.colorBgLayout }
}

export function AuthFrame({ children }: { children: ReactNode }) {
  const style = useAuthPageStyle()
  return (
    <Flex vertical align="center" justify="center" gap="large" style={style}>
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="34" height="34" alt="" />
        <Typography.Title level={3} style={{ margin: 0 }}>
          Lim Tools
        </Typography.Title>
      </Flex>
      {children}
    </Flex>
  )
}

export function AuthCard({
  title,
  role,
  children,
}: {
  title?: ReactNode
  role?: string
  children: ReactNode
}) {
  return (
    <Card title={title} role={role} style={cardStyle}>
      {children}
    </Card>
  )
}

export function AuthLoading() {
  const style = useAuthPageStyle()
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      role="status"
      aria-label="正在验证身份"
      style={style}
    >
      <Spin size="large" />
    </Flex>
  )
}

export function AuthProblem({
  title,
  detail,
  signOut,
}: {
  title: string
  detail: string
  signOut?: () => void
}) {
  return (
    <AuthFrame>
      <title>{title + ' · Lim Tools'}</title>
      <AuthCard role="alert">
        <Flex vertical gap="middle">
          <Typography.Title level={4} style={{ margin: 0 }}>
            {title}
          </Typography.Title>
          <Typography.Text type="secondary">{detail}</Typography.Text>
          <Button type="primary" block onClick={() => location.reload()}>
            重新加载
          </Button>
          {signOut && (
            <Button type="text" block onClick={signOut}>
              退出登录
            </Button>
          )}
        </Flex>
      </AuthCard>
    </AuthFrame>
  )
}
