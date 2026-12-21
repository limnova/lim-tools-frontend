import { useEffect, useState } from 'react'
import { Button, Card, Flex, Tag, Typography } from 'antd'
import { useNavigate } from 'react-router'
import { ExperimentOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons'
import { AuthFrame, AuthLoading, AuthProblem } from '../src/auth/AuthFrame'
import { Workspace } from '../src/auth/Workspace'

const labels = { owner: '演示所有者', friend: '演示朋友' }
type Alias = keyof typeof labels
type Sessions = Record<Alias, { userId: string; token: string }>
const key = 'lim-tools.demo-user'

function previousLogin() {
  try {
    const alias = sessionStorage.getItem(key)
    if (alias === 'owner' || alias === 'friend') return alias
  } catch {
    // Sign in again after a reload if browser storage is disabled.
  }
}

export default function DemoLogin() {
  const navigate = useNavigate()
  const [alias, setAlias] = useState<Alias | undefined>(previousLogin)
  const [sessions, setSessions] = useState<Sessions>()
  const [failed, setFailed] = useState(false)
  const joining = location.pathname === '/join'

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/demo', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.json())
      .then(data => {
        if (!data?.owner?.token || !data?.friend?.token) throw new Error('Invalid demo sessions')
        setSessions(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  function select(user?: Alias) {
    setAlias(user)
    try {
      if (user) sessionStorage.setItem(key, user)
      else sessionStorage.removeItem(key)
    } catch {
      // The selected session is still in memory.
    }
  }

  if (failed) return <AuthProblem title="演示环境不可用" detail="请使用 npm run demo 启动本地环境。" />
  if (!sessions) return <AuthLoading />
  if (!alias) {
    return (
      <AuthFrame>
        <title>本地演示 · Lim Tools</title>
        <Card className="auth-card">
          <Flex vertical gap="middle">
            <Flex align="center" justify="space-between" wrap gap="small">
              <Typography.Title level={4} style={{ margin: 0 }}>
                {joining ? '你收到了一份项目邀请' : '进入个人工作区'}
              </Typography.Title>
              <Tag icon={<ExperimentOutlined aria-hidden="true" />} color="blue">
                本地演示
              </Tag>
            </Flex>
            <Typography.Text type="secondary">
              {joining
                ? '请使用朋友账号登录，确认后加入项目。'
                : '所有者可以管理和分享项目。朋友只能访问邀请中指定的项目。'}
            </Typography.Text>
            <Button
              block
              size="large"
              type={joining ? 'default' : 'primary'}
              icon={<SafetyCertificateOutlined aria-hidden="true" />}
              onClick={() => select('owner')}
            >
              以所有者身份登录
            </Button>
            <Button
              block
              size="large"
              type={joining ? 'primary' : 'default'}
              icon={<UserOutlined aria-hidden="true" />}
              onClick={() => select('friend')}
            >
              以朋友身份登录
            </Button>
            <Typography.Text type="secondary">
              <small>本次演示的数据会在服务停止时清除。</small>
            </Typography.Text>
          </Flex>
        </Card>
      </AuthFrame>
    )
  }
  return (
    <Workspace
      key={alias}
      userId={sessions[alias].userId}
      name={labels[alias]}
      getToken={async () => sessions[alias].token}
      signOut={async () => {
        if (location.pathname !== '/join') navigate('/', { replace: true })
        select()
      }}
    />
  )
}
