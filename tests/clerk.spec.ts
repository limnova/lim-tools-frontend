import { expect, test, type Page } from '@playwright/test'
import { join } from 'node:path'
import { build } from 'vite'

async function serveBuild(page: Page, baseURL: string | undefined, dir: string, key: string) {
  await build({
    envDir: false,
    logLevel: 'error',
    define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(key) },
    build: { outDir: dir },
  })
  const unexpected: string[] = []
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url())
    if (origin !== baseURL || pathname === '/api/demo' || (!key && pathname.startsWith('/api/'))) {
      unexpected.push(origin + pathname)
      return route.abort()
    }
    if (pathname.startsWith('/api/v1/')) return route.continue()
    const asset = /^\/(assets\/[\w.-]+|favicon\.svg|empty-projects\.svg)$/.test(pathname)
    return route.fulfill({ path: join(dir, asset ? pathname : 'index.html') })
  })
  return unexpected
}

test('未配置 Clerk 时拒绝访问，不加载项目或使用演示账号', async ({ page, baseURL }, info) => {
  const unexpected = await serveBuild(page, baseURL, info.outputPath('unconfigured'), '')
  await page.goto('/projects')
  await expect(page.getByRole('heading', { name: '尚未配置登录' })).toBeVisible()
  await expect(page.getByRole('button', { name: '以所有者身份登录' })).toHaveCount(0)
  expect(unexpected).toEqual([])
})

// Exercise the ordinary build and @clerk/react. Only the network-loaded ClerkJS
// client is simulated. API requests still reach the real signature verifier.
test('正式登录入口保留邀请、按会话加载账号，并且不提供演示入口', async ({ page, request, baseURL }, info) => {
  const key = 'pk_test_' + Buffer.from('clerk.demo.invalid$').toString('base64url')
  const unexpected = await serveBuild(page, baseURL, info.outputPath('clerk-build'), key)
  const sessions = await (await request.get('/api/demo')).json()
  await page.addInitScript(data => {
    const alias = sessionStorage.getItem('test-account')
    const account = alias ? data[alias] : null
    const user = account ? { id: account.userId, fullName: '本地验证账号' } : null
    const session = user
      ? {
          id: 'sess_' + alias,
          status: 'active',
          user,
          lastActiveToken: { jwt: { claims: { sub: user.id, sid: 'sess_' + alias } } },
          factorVerificationAge: [0, -1],
          getToken: async () => account.token,
        }
      : null
    const resources = { user, session, client: {}, organization: null }
    Object.assign(window, {
      Clerk: {
        ...resources,
        loaded: true,
        status: 'ready',
        __internal_lastEmittedResources: resources,
        on(event: string, notify: (value: string) => void) {
          if (event === 'status') queueMicrotask(() => notify('ready'))
        },
        off() {},
        __internal_updateProps() {},
        addListener(listener: (value: typeof resources) => void, options?: { skipInitialEmit: boolean }) {
          if (!options?.skipInitialEmit) listener(resources)
          return () => {}
        },
        mountSignIn(node: HTMLElement, props: { forceRedirectUrl: string; signUpForceRedirectUrl: string }) {
          node.textContent = '登录 ' + props.forceRedirectUrl + ' 注册 ' + props.signUpForceRedirectUrl
        },
        unmountSignIn() {},
      },
    })
  }, sessions)

  await page.goto('/join#invite=local-test')
  await expect(page.getByText('登录 /join 注册 /join')).toBeVisible()
  await expect(page).toHaveURL('/join')
  expect(await page.evaluate(() => sessionStorage.getItem('lim-tools.pending-invitation'))).toBe('local-test')
  for (const alias of ['owner', 'friend']) {
    await page.evaluate(value => sessionStorage.setItem('test-account', value), alias)
    await page.goto('/projects')
    await expect(page.getByText('本地验证账号', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '新建项目' })).toHaveCount(alias === 'owner' ? 1 : 0)
  }
  expect(unexpected).toEqual([])
})
