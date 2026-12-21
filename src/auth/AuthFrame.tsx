import type { CSSProperties, ReactNode } from 'react'
import { Button, Card, Flex, Spin, Typography, theme } from 'antd'

const VIEWPORT_HEIGHT = '100dvh'
const AUTH_CARD_WIDTH = 'min(100%, 412px)'

function useAuthStyles() {
  const { token } = theme.useToken()
  const page: CSSProperties = {
    minHeight: VIEWPORT_HEIGHT,
    padding: `${token.paddingXL}px ${token.padding}px`,
    boxSizing: 'border-box',
    background: token.colorBgLayout,
  }
  const card: CSSProperties = {
    width: AUTH_CARD_WIDTH,
    overflowWrap: 'anywhere',
  }
  return { page, card }
}

export function AuthFrame({ children }: { children: ReactNode }) {
  const styles = useAuthStyles()
  return (
    <Flex vertical align="center" justify="center" gap="large" style={styles.page}>
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="34" height="34" alt="" />
        <Typography.Title level={3}>Lim Tools</Typography.Title>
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
  const styles = useAuthStyles()
  return (
    <Card title={title} role={role} style={styles.card}>
      {children}
    </Card>
  )
}

export function AuthLoading() {
  const styles = useAuthStyles()
  return (
    <Flex vertical align="center" justify="center" role="status" aria-label="正在验证身份" style={styles.page}>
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
          <Typography.Title level={4}>{title}</Typography.Title>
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
