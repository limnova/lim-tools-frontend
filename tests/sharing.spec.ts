import { expect, test, type Page } from '@playwright/test'
import { loadSessions, mockClerk } from './clerk-mock.ts'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

test.beforeEach(async ({ page, request }) => {
  await mockClerk(page, await loadSessions(request), 'owner')
})

async function openProject(page: Page, name: string) {
  await page.goto('/')
  await button(page, '新建项目').click()
  await page.getByLabel('项目名称', { exact: true }).fill(name)
  await button(page, '创建项目').click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
}

async function invite(page: Page, label: string) {
  await button(page, '分享项目').click()
  await page.getByLabel('朋友备注').fill(label)
  await button(page, '生成邀请链接').click()
  const url = await page.getByRole('textbox', { name: '邀请链接', exact: true }).inputValue()
  expect(url).toMatch(/^http:\/\/127\.0\.0\.1:5187\/join#invite=.+$/)
  return url
}

test('只有签名会话可以调用项目接口，朋友不能给自己提权', async ({ request }) => {
  const path = '/api/v1/projects'
  expect((await request.get(path)).status()).toBe(401)
  expect((await request.get('/api/test-sessions', { headers: { Origin: 'https://example.org' } })).status()).toBe(403)
  const { friend } = await loadSessions(request)
  const headers = { Authorization: 'Bearer ' + friend.token, 'X-User-Id': 'user_test_owner', 'X-Role': 'owner' }
  const me = await request.get('/api/v1/me', { headers })
  expect(await me.json()).toEqual({ userId: 'user_test_friend', owner: false })
  expect(me.headers()['cache-control']).toContain('no-store')
  expect((await request.post(path, { headers, data: { name: '越权创建' } })).status()).toBe(403)
  headers.Authorization += 'tampered'
  expect((await request.get(path, { headers })).status()).toBe(401)
})

test('朋友先预览再加入，权限可调整和收回，已领取的链接不能重复使用', async ({ page, request, browser, context }) => {
  await openProject(page, '分享给朋友的计划')
  const detail = page.url()
  const url = await invite(page, '小林的私人备注')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await button(page, '复制邀请链接').click()
  await expect(page.getByText('邀请链接已复制')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)
  await expect(page.getByText('待领取')).toBeVisible()

  const guest = await browser.newPage({ viewport: { width: 375, height: 760 } })
  await mockClerk(guest, await loadSessions(request), 'friend')
  const requests: string[] = []
  guest.on('request', request => requests.push(request.url()))
  try {
    await guest.goto(url)
    await expect(guest.getByRole('heading', { name: '分享给朋友的计划' })).toBeVisible()
    await expect(guest.getByText('小林的私人备注')).toHaveCount(0)
    await expect(guest.getByText('只读')).toBeVisible()
    expect(new URL(guest.url()).hash).toBe('')
    expect(requests.some(value => value.includes(url.split('=')[1]))).toBeFalsy()
    await guest.reload()
    await button(guest, '接受邀请').click()
    await expect(guest).toHaveURL(detail)
    expect(await guest.evaluate(() => sessionStorage.getItem('lim-tools.pending-invitation'))).toBeNull()
    await expect(guest.getByText('只读')).toBeVisible()
    for (const action of ['重命名', '删除', '分享项目']) await expect(button(guest, action)).toHaveCount(0)
    await guest.getByRole('link', { name: '返回项目管理' }).click()
    await expect(guest.getByText('本页 1 项', { exact: true })).toBeVisible()
    await expect(button(guest, '新建项目')).toHaveCount(0)
    await expect(button(guest, '更多操作：分享给朋友的计划')).toHaveCount(0)
    await guest.getByRole('link', { name: '分享给朋友的计划' }).click()

    await button(page, '刷新共享列表').click()
    await expect(page.getByText('已加入', { exact: true })).toBeVisible()
    await expect(page.getByRole('textbox', { name: '邀请链接', exact: true })).toHaveCount(0)
    const permission = page.getByRole('combobox', { name: '修改权限：小林的私人备注' })
    await permission.click()
    await page.getByText('可编辑', { exact: true }).last().click()
    await expect(page.getByText('权限已更新')).toBeVisible()
    await guest.reload()
    await expect(guest.getByText('可编辑')).toBeVisible()
    await button(guest, '重命名').click()
    await guest.locator('#project-name').fill('朋友已更新')
    await button(guest, '保存修改').click()
    await expect(guest.getByRole('heading', { name: '朋友已更新' })).toBeVisible()
    await expect(button(guest, '删除')).toHaveCount(0)

    await button(guest, '重命名').click()
    await guest.locator('#project-name').fill('降级后不允许写入')
    await permission.click()
    const changed = page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/shares/'))
    await page.getByText('只读', { exact: true }).last().click()
    expect((await changed).status()).toBe(200)
    await button(guest, '保存修改').click()
    await expect(guest.getByText('当前账号没有此操作权限')).toBeVisible()
    await button(guest, '重新加载').click()
    await expect(guest.getByText('只读')).toBeVisible()
    await expect(button(guest, '重命名')).toHaveCount(0)

    await button(page, '移除').click()
    await button(page, '确认移除').click()
    await expect(page.getByText('尚未邀请朋友')).toBeVisible()
    await guest.reload()
    await expect(guest.getByText('项目不存在或你已没有访问权限')).toBeVisible()
    await guest.goto(url)
    await expect(guest.getByText(/邀请已失效/)).toBeVisible()
    await expect(button(guest, '接受邀请')).toHaveCount(0)
    await button(guest, '返回项目管理').click()
    await expect(guest.getByText('还没有共享项目')).toBeVisible()
  } finally {
    await guest.close()
  }
})

test('窄屏可撤销未领取邀请，不同账号的星标和最近访问隔离', async ({ page, request, browser, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await openProject(page, '本人的私有项目')
  await button(page, '添加星标').click()
  const url = await invite(page, '取消的邀请')
  await expect(page.getByText('待领取')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await button(page, '撤销').click()
  await button(page, '确认撤销').click()
  await expect(page.getByText('尚未邀请朋友')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.goto(url)
  await expect(page.getByText(/当前登录的是所有者账号/)).toBeVisible()

  const guest = await browser.newPage({ viewport: { width: 320, height: 760 } })
  await mockClerk(guest, await loadSessions(request), 'friend')
  try {
    await guest.goto(url)
    await expect(guest.getByText(/邀请已失效/)).toBeVisible()
    await button(guest, '返回项目管理').click()
    await expect(guest.getByText('还没有共享项目')).toBeVisible()
    await guest.goto(baseURL + '/starred')
    await expect(guest.getByText('暂无星标项目')).toBeVisible()
    await guest.goto(baseURL + '/recent')
    await expect(guest.getByText('暂无访问记录')).toBeVisible()
  } finally {
    await guest.close()
  }
  await page.goto('/starred')
  await expect(page.getByRole('link', { name: '本人的私有项目' })).toBeVisible()
})

test('会话被拒绝后不再显示之前加载的项目', async ({ page }) => {
  await openProject(page, '登录过期时隐藏')
  await page.route('**/api/v1/projects?*', route => route.fulfill({ status: 401 }))
  await page.getByRole('link', { name: '返回项目管理' }).click()
  await expect(page.getByText('登录状态已失效')).toBeVisible()
  await expect(page.getByText('登录过期时隐藏')).toHaveCount(0)
  await button(page, '退出登录').click()
  await expect(page.getByText('登录 /projects 注册 /projects')).toBeVisible()
})
