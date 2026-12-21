import { test as base } from '@playwright/test'

// Existing project-management tests use a signed owner session in both clients.
export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.addInitScript(() => sessionStorage.setItem('lim-tools.demo-user', 'owner'))
    await runTest(page)
  },
  request: async ({ request, playwright, baseURL }, runTest) => {
    const sessions = await (await request.get('/api/demo')).json()
    const owner = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: 'Bearer ' + sessions.owner.token },
    })
    await runTest(owner)
    await owner.dispose()
  },
})
