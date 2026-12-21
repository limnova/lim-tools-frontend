import { Component, lazy, Suspense, type ReactNode } from 'react'
import { AuthLoading, AuthProblem } from './AuthFrame'

const Login =
  import.meta.env.MODE === 'demo'
    ? lazy(() => import('../../tests/DemoLogin'))
    : lazy(() => import('./ClerkLogin'))

export default class AuthGate extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render(): ReactNode {
    if (this.state.failed) {
      return <AuthProblem title="页面加载失败" detail="请检查网络和登录配置后重试。" />
    }
    return (
      <Suspense fallback={<AuthLoading />}>
        <Login />
      </Suspense>
    )
  }
}
