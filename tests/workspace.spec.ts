import { expect } from '@playwright/test'
import { test } from './fixtures.ts'

test('标签切换保留分页和返回路径，关闭标签时保留项目管理', async ({ page, request }) => {
  const url = '/api/v1/projects'
  const anchor = await (await request.post(url, { data: { name: '标签页起点' } })).json()
  const { id, name } = await (await request.post(url, { data: { name: '标签页测试' } })).json()
  const list = '/projects?after=' + anchor.id
  const home = page.getByRole('tab', { name: '项目管理' })
  const detail = page.getByRole('tab', { name: '项目 #' + id })
  const starred = page.getByRole('tab', { name: '星标项目' })
  const workspace = page.getByRole('menuitem', { name: '工作空间' })
  const starLink = page.getByRole('link', { name: '星标项目' })
  const search = page.getByRole('textbox', { name: '搜索本页项目' })

  await page.goto(list)
  await expect(workspace).toHaveAttribute('aria-expanded', 'true')
  await workspace.click()
  await expect(starLink).toBeHidden()
  await workspace.press('Enter')
  await expect(starLink).toBeVisible()
  await search.fill(name)
  await page.getByRole('link', { name, exact: true }).click()
  await expect(detail).toHaveAttribute('aria-selected', 'true')
  await expect(
    page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '项目管理' }),
  ).toHaveAttribute('aria-current', 'page')
  await page.getByRole('menuitem', { name: '星标项目' }).press('Enter')
  await expect(page).toHaveURL('/starred')
  await expect(starred).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab')).toHaveCount(3)

  await starred.focus()
  await page.keyboard.press('Delete')
  await expect(page.getByRole('tab')).toHaveCount(2)
  await expect(detail).toHaveAttribute('aria-selected', 'true')
  await home.click()
  await expect(page).toHaveURL(list)
  await expect(search).toHaveValue(name)
  await page.getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await expect(page.getByRole('tab')).toHaveCount(2)
  await page.getByRole('link', { name: '返回项目管理' }).click()
  await expect(page).toHaveURL(list)
  await detail.click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('tablist').getByRole('button', { name: 'remove' }).click()
  await expect(page).toHaveURL(list)
  await expect(page.getByRole('tab')).toHaveCount(1)
  await expect(home).toHaveAttribute('aria-selected', 'true')
  await expect(search).toHaveValue(name)
})

test('滚动长列表保留导航，侧栏收起和展开不丢失页面状态', async ({ page }) => {
  const items = Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    name: '布局测试 ' + (i + 1),
    access: 'owner',
    version: 1,
    createdAt: '2026-10-20T10:20:00Z',
    updatedAt: '2026-10-20T10:20:00Z',
  }))
  await page.route('**/api/v1/projects?*', route => route.fulfill({ json: { items } }))
  await page.setViewportSize({ width: 768, height: 640 })
  await page.goto('/projects?limit=50')
  await page.getByRole('link', { name: '布局测试 50' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('banner')).toBeInViewport()
  await expect(page.getByRole('tablist')).toBeInViewport()
  const search = page.getByRole('textbox', { name: '搜索本页项目' })
  await search.fill('布局测试 50')
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await expect(page.getByRole('link', { name: '最近访问' })).toBeHidden()
  await expect(page.getByText('本页匹配 1 项')).toBeVisible()
  await page.getByRole('button', { name: '展开侧栏' }).click()
  await expect(page.getByRole('link', { name: '最近访问' })).toBeVisible()
  await expect(search).toHaveValue('布局测试 50')
  await expect(page).toHaveURL('/projects?limit=50')
})

test('窄屏抽屉提供二级菜单，可在更多标签页中切回项目管理', async ({ page, request }) => {
  const response = await request.post('/api/v1/projects', { data: { name: '窄屏标签测试' } })
  expect(response.status()).toBe(201)
  const { id } = await response.json()

  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/projects/' + id)
  await expect(page.getByRole('heading', { name: '窄屏标签测试' })).toBeVisible()
  for (const name of ['最近访问', '星标项目']) {
    await page.getByRole('button', { name: '打开导航' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('menuitem', { name: '工作空间' })).toHaveAttribute('aria-expanded', 'true')
    await drawer.getByRole('link', { name }).click()
    await expect(drawer).toBeHidden()
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true')
  }

  const bar = page.getByRole('tablist')
  await expect(bar.getByRole('button', { name: 'remove' }).last()).toBeInViewport({ ratio: 1 })
  await bar.getByRole('button', { name: '更多标签页' }).click()
  await page.getByRole('option', { name: '项目管理' }).click()
  await expect(page).toHaveURL('/projects')
  await expect(bar.getByRole('tab', { name: '项目管理' })).toBeInViewport({ ratio: 1 })
})
