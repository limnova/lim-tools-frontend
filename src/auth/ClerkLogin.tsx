import { ClerkFailed, ClerkLoaded, ClerkLoading, ClerkProvider, SignIn, useAuth, useUser } from '@clerk/react'
import { zhCN } from '@clerk/localizations/zh-CN'
import { isAllowedRedirect, routes } from '../projects/routes'
import { AuthFrame, AuthLoading, AuthProblem } from './AuthFrame'
import { Workspace } from './Workspace'

function signInRedirect(pathname: string) {
  return isAllowedRedirect(pathname) ? pathname : '/'
}

function signOutRedirect(pathname: string) {
  return pathname === routes.join() ? routes.join() : '/'
}

function accountName(user: ReturnType<typeof useUser>['user'], userId: string | null | undefined) {
  return user?.fullName || user?.primaryEmailAddress?.emailAddress || user?.username || userId || ''
}

function ClerkSession() {
  const { isLoaded, isSignedIn, userId, sessionId, getToken, signOut } = useAuth()
  const { user } = useUser()
  const joining = location.pathname === routes.join()
  if (!isLoaded) return <AuthLoading />
  if (!isSignedIn) {
    const redirect = signInRedirect(location.pathname)
    return (
      <AuthFrame>
        <title>登录 · Lim Tools</title>
        {joining && <p>请先登录，再确认接受项目邀请。</p>}
        <SignIn routing="hash" withSignUp forceRedirectUrl={redirect} signUpForceRedirectUrl={redirect} />
      </AuthFrame>
    )
  }
  return (
    <Workspace
      key={sessionId}
      userId={userId}
      name={accountName(user, userId)}
      getToken={getToken}
      signOut={() => signOut({ redirectUrl: signOutRedirect(location.pathname) })}
    />
  )
}

export default function ClerkLogin() {
  const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim()
  if (!key) {
    return (
      <AuthProblem
        title="尚未配置登录"
        detail="请配置 Clerk 的 Publishable Key 并重新构建前端。"
      />
    )
  }
  return (
    <ClerkProvider publishableKey={key} localization={zhCN} afterSignOutUrl="/">
      <ClerkLoading>
        <AuthLoading />
      </ClerkLoading>
      <ClerkFailed>
        <AuthProblem title="登录服务加载失败" detail="请检查 Clerk 配置和网络后重试。" />
      </ClerkFailed>
      <ClerkLoaded>
        <ClerkSession />
      </ClerkLoaded>
    </ClerkProvider>
  )
}
