import { lazy, Suspense } from 'react'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { AuthLoading, AuthProblem } from './AuthFrame'

const Login = lazy(() => import('./ClerkLogin'))

export default function AuthGate() {
  return (
    <ErrorBoundary
      fallback={() => <AuthProblem title="页面加载失败" detail="请检查网络和登录配置后重试。" />}
    >
      <Suspense fallback={<AuthLoading />}>
        <Login />
      </Suspense>
    </ErrorBoundary>
  )
}
