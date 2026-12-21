import type { ReactNode } from 'react'
import { Button, Card, Flex, Layout, Spin, Typography } from 'antd'
import './auth.css'

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <Layout className="auth-page">
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="34" height="34" alt="" />
        <Typography.Title level={3} style={{ margin: 0 }}>
          Lim Tools
        </Typography.Title>
      </Flex>
      {children}
    </Layout>
  )
}

export function AuthLoading() {
  return (
    <Layout className="auth-page" role="status" aria-label="正在验证身份">
      <Spin size="large" />
    </Layout>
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
      <Card className="auth-card" role="alert">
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
      </Card>
    </AuthFrame>
  )
}
