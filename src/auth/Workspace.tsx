import { useMemo, useState } from 'react'
import { App as AntApp } from 'antd'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import App from '../App'
import { createApi } from '../projects/api'
import { queryKeys } from '../projects/queryKeys'
import { AuthLoading, AuthProblem } from './AuthFrame'
import { SessionContext } from './session'

interface Props {
  userId: string
  name: string
  getToken: () => Promise<string | null>
  signOut: () => Promise<void>
}

// Remounted by session ID. Never reuse cached pages or local state across accounts.
export function Workspace({ userId, name, getToken, signOut }: Props) {
  const { message } = AntApp.useApp()
  const [expired, setExpired] = useState(false)
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, networkMode: 'always' },
          mutations: { retry: false, networkMode: 'always', gcTime: 0 },
        },
      }),
  )
  const api = useMemo(() => createApi(getToken, () => setExpired(true)), [getToken])
  const account = useQuery(
    {
      queryKey: queryKeys.me(),
      queryFn: ({ signal }) => api.me(signal),
      enabled: !expired,
    },
    client,
  )

  function logout() {
    signOut().catch(() => message.error('退出失败，请检查网络后重试'))
  }

  if (expired || (account.data && account.data.userId !== userId)) {
    return <AuthProblem title="登录状态已失效" detail="请刷新页面，或退出后重新登录。" signOut={logout} />
  }
  if (account.error) {
    return <AuthProblem title="无法验证账号" detail={account.error.message} signOut={logout} />
  }
  if (account.isPending) return <AuthLoading />

  return (
    <QueryClientProvider client={client}>
      <SessionContext value={{ ...account.data, api, name, signOut: logout }}>
        <App />
      </SessionContext>
    </QueryClientProvider>
  )
}
