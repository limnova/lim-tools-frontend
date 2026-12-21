import { test as base } from '@playwright/test'
import { loadSessions, mockClerk } from './clerk-mock.ts'

// Existing project-management tests run as a signed owner session through the real API.
export const test = base.extend({
  request: async ({ request, playwright, baseURL }, runTest) => {
    const sessions = await loadSessions(request)
    const owner = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: 'Bearer ' + sessions.owner.token },
    })
    await runTest(owner)
    await owner.dispose()
  },
  page: async ({ page, baseURL }, runTest) => {
    const request = await page.request.get(baseURL + '/api/test-sessions')
    const sessions = await request.json()
    await mockClerk(page, sessions, 'owner')
    await runTest(page)
  },
})
