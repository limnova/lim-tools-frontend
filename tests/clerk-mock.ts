import type { APIRequestContext, Page } from '@playwright/test'

export type Alias = 'owner' | 'friend'

export interface TestSession {
  userId: string
  token: string
}

export type Sessions = Record<Alias, TestSession>

export async function loadSessions(request: APIRequestContext): Promise<Sessions> {
  const response = await request.get('/api/test-sessions')
  if (!response.ok()) throw new Error('Cannot load test sessions: ' + response.status())
  const sessions = await response.json()
  if (!sessions?.owner?.token || !sessions?.friend?.token) throw new Error('Invalid test sessions')
  return sessions
}

export async function mockClerk(page: Page, sessions: Sessions, alias?: Alias) {
  await page.addInitScript(
    ({ sessions, alias }) => {
      type Account = { userId: string; token: string }
      const account: Account | null = alias ? sessions[alias] : null
      const user = account ? { id: account.userId, fullName: '本地验证账号' } : null
      const session = account
        ? {
            id: 'sess_test_' + alias,
            status: 'active',
            user,
            lastActiveToken: { jwt: { claims: { sub: user?.id, sid: 'sess_test_' + alias } } },
            factorVerificationAge: [0, -1],
            getToken: async () => account.token,
          }
        : null
      type Resources = {
        user: typeof user
        session: typeof session
        client: object
        organization: null
      }
      let resources: Resources = { user, session, client: {}, organization: null }
      const listeners = new Set<() => void>()
      const clerk = {
        ...resources,
        loaded: true,
        status: 'ready',
        get __internal_lastEmittedResources() {
          return resources
        },
        set __internal_lastEmittedResources(value: Resources) {
          resources = value
        },
        on(event: string, notify: (value: string) => void) {
          if (event === 'status') queueMicrotask(() => notify('ready'))
        },
        off() {},
        __internal_updateProps() {},
        addListener(listener: () => void, options?: { skipInitialEmit?: boolean }) {
          listeners.add(listener)
          if (!options?.skipInitialEmit) listener()
          return () => listeners.delete(listener)
        },
        mountSignIn(node: HTMLElement, props: { forceRedirectUrl: string; signUpForceRedirectUrl: string }) {
          node.textContent =
            '登录 ' + props.forceRedirectUrl + ' 注册 ' + props.signUpForceRedirectUrl
        },
        unmountSignIn() {},
        async signOut() {
          resources = { user: null, session: null, client: {}, organization: null }
          Object.assign(clerk, resources)
          listeners.forEach(listener => listener())
        },
      }
      Object.assign(window, { Clerk: clerk })
    },
    { sessions, alias },
  )
}
