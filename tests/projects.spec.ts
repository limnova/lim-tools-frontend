import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { test } from './fixtures.ts'

const api = '/api/v1/projects'

async function create(request: APIRequestContext, name: string) {
  const response = await request.post(api, { data: { name } })
  expect(response.status()).toBe(201)
  return response.json() as Promise<{ id: number; name: string; version: number }>
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

test('新建、重命名、刷新详情和确认删除', async ({ page, request }) => {
  await page.goto('/')
  await expect(page).toHaveURL('/projects')
  await expect(page).toHaveTitle('项目管理 · Lim Tools')
  await button(page, '新建项目').click()
  const input = page.getByLabel('项目名称', { exact: true })
  await expect(input).toBeFocused()
  await input.fill('  ')
  await button(page, '创建项目').click()
  await expect(page.getByText('请输入项目名称')).toBeVisible()
  await input.fill('测'.repeat(101))
  await input.press('Enter')
  await expect(page.getByText('项目名称最多 100 个字符')).toBeVisible()
  await input.fill('  研发计划  ')
  await input.press('Enter')
  await expect(page.getByRole('heading', { name: '研发计划' })).toBeVisible()
  const id = page.url().split('/').pop()
  await page.reload()
  await expect(page).toHaveTitle('项目详情 · Lim Tools')
  await expect(page.getByText('v1', { exact: true })).toBeVisible()
  await button(page, '重命名').click()
  await input.fill('研发计划二期')
  await button(page, '保存修改').click()
  await expect(page.getByText('v2', { exact: true })).toBeVisible()
  await expect((await request.get(api + '/' + id)).json()).resolves.toMatchObject({
    name: '研发计划二期',
    version: 2,
  })

  await button(page, '删除').click()
  await button(page, '取消').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('link', { name: '返回项目管理' }).click()
  await button(page, '更多操作：研发计划二期').click()
  await page.getByRole('menuitem', { name: '删除' }).click()
  await button(page, '确认删除').click()
  await expect(page.getByRole('link', { name: '研发计划二期' })).toHaveCount(0)
  expect((await request.get(api + '/' + id)).status()).toBe(404)
  await page.getByRole('link', { name: '最近访问' }).click()
  await expect(page.getByText('暂无访问记录')).toBeVisible()
})

test('同名时保留输入，版本冲突不会覆盖或删除其他人的改动', async ({ page, request }) => {
  const { id, name } = await create(request, '协作平台')
  await page.goto('/projects')
  await button(page, '新建项目').click()
  await page.locator('#project-name').fill(name)
  await button(page, '创建项目').click()
  await expect(page.getByText('项目名称已被使用，请换一个名称')).toBeVisible()
  await expect(page.locator('#project-name')).toHaveValue(name)
  await button(page, '取消').click()

  await page.goto('/projects/' + id)
  await button(page, '重命名').click()
  await page.locator('#project-name').fill('本地编辑')
  const endpoint = api + '/' + id
  expect((await request.put(endpoint, { data: { name: '远程编辑', version: 1 } })).status()).toBe(200)
  await button(page, '保存修改').click()
  await expect(page.getByText(/项目已被修改/)).toBeVisible()
  await button(page, '重新加载').click()
  await expect(page.getByRole('heading', { name: '远程编辑' })).toBeVisible()

  await button(page, '删除').click()
  expect((await request.put(endpoint, { data: { name: '最新版本', version: 2 } })).status()).toBe(200)
  await button(page, '确认删除').click()
  await button(page, '重新加载').click()
  await expect(page.getByRole('heading', { name: '最新版本' })).toBeVisible()
  await button(page, '删除').click()
  await button(page, '确认删除').click()
  await expect(page).toHaveURL('/projects')
  await page.goto('/projects/' + id)
  await expect(page.getByText('项目不存在或已被删除')).toBeVisible()
})

test('窄屏支持网格切换、移动导航、星标和最近访问', async ({ page, request }) => {
  const name = '多语言测试'.repeat(20)
  const { id } = await create(request, name)
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/projects')
  await page.getByRole('img', { name: '网格视图' }).click()
  await expect(page.getByRole('radio', { name: '网格视图' })).toBeChecked()
  await page.getByRole('link', { name }).click()
  await button(page, '添加星标').click()
  await expect(button(page, '取消星标')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.reload()
  for (const section of ['最近访问', '星标项目']) {
    await button(page, '打开导航').click()
    await page.getByRole('dialog').getByRole('link', { name: section }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('link', { name })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
  await button(page, '取消星标').click()
  await expect(page.getByText('暂无星标项目')).toBeVisible()
  expect((await request.delete(api + '/' + id + '?version=1')).status()).toBe(204)
  await page.goto('/recent')
  await expect(page.getByText('暂无访问记录')).toBeVisible()
})

test('游标分页保留位置、筛选本页，删空最后一页后退回', async ({ page, request }) => {
  const anchor = await create(request, '分页起点')
  const firstPage = '/projects?after=' + anchor.id
  const entries = []
  for (let index = 1; index <= 21; index++) entries.push(await create(request, '分页样例-' + index))
  await page.goto(firstPage)
  await expect(page.getByText('本页 10 项')).toBeVisible()
  await page.getByRole('textbox', { name: '搜索本页项目' }).fill('分页样例-21')
  await expect(page.getByText('本页没有匹配的项目')).toBeVisible()
  await button(page, '清空搜索').click()
  await button(page, '下一页').click()
  const secondPage = '/projects?after=' + entries[9].id
  await expect(page).toHaveURL(secondPage)
  await page.getByRole('link', { name: '分页样例-11' }).click()
  await page.getByRole('link', { name: '返回项目管理' }).click()
  await expect(page).toHaveURL(secondPage)
  await button(page, '下一页').click()
  await expect(page.getByText('本页 1 项', { exact: true })).toBeVisible()
  await expect(button(page, '下一页')).toBeDisabled()
  await page.reload()
  await button(page, '更多操作：分页样例-21').click()
  await page.getByRole('menuitem', { name: '删除' }).click()
  await button(page, '确认删除').click()
  await expect(page).toHaveURL(secondPage)
  await button(page, '上一页').click()
  await expect(page).toHaveURL(firstPage)
  await page.getByRole('combobox', { name: '每页数量' }).click()
  await page.getByText('20 条/页', { exact: true }).click()
  await expect(page.getByText('本页 20 项')).toBeVisible()
  await expect(page).toHaveURL('/projects?limit=20')
  await expect(button(page, '上一页')).toBeDisabled()
})

test('后端异常展示请求 ID，恢复后可重试，菜单和导航可用', async ({ page }) => {
  await page.route('**/api/v1/projects?*', route =>
    route.fulfill({
      status: 503,
      json: { detail: '项目服务暂时不可用', requestId: 'TEST-REQUEST' },
    }),
  )
  await page.goto('/projects')
  await expect(page.getByText(/TEST-REQUEST/)).toBeVisible()
  await page.unroute('**/api/v1/projects?*')
  await button(page, '重新加载').click()
  await expect(page.getByText('无法加载项目')).toHaveCount(0)
  await button(page, '收起侧栏').click()
  await page.getByRole('menuitem', { name: '工作空间' }).hover()
  await page.getByRole('link', { name: '星标项目' }).click()
  await expect(page.getByText('暂无星标项目')).toBeVisible()
  await button(page, '展开侧栏').click()
  await button(page, '使用指南').click()
  await expect(page.getByRole('heading', { name: '管理项目' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.goto('/unknown')
  await page.getByRole('link', { name: '返回项目管理' }).click()
  await expect(page).toHaveURL('/projects')
})

test('代理返回 404 时保留星标，恢复后能加载项目和复制链接', async ({ page, request, context }) => {
  const { id, name } = await create(request, '星标记录')
  const endpoint = '/projects/' + id
  await page.goto(endpoint)
  await button(page, '添加星标').click()
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await button(page, '复制链接').click()
  await expect(page.getByText('项目链接已复制')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url())
  const proxy = '**' + api + '/' + id
  await page.route(proxy, route => route.fulfill({ status: 404, body: 'Not Found' }))
  await page.getByRole('link', { name: '星标项目' }).click()
  await expect(page.getByText('无法加载项目')).toBeVisible()
  await page.unroute(proxy)
  await button(page, '重新加载').click()
  await expect(page.getByRole('link', { name })).toBeVisible()
  await button(page, '更多操作：' + name).click()
  await page.getByRole('menuitem', { name: '重命名' }).click()
  await page.locator('#project-name').fill('更新后的星标记录')
  await button(page, '保存修改').click()
  await expect(page.getByRole('link', { name: '更新后的星标记录' })).toBeVisible()
  await page.reload()
  await expect(button(page, '取消星标')).toBeVisible()
})
