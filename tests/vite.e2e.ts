import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { mergeConfig, type UserConfig } from 'vite'
import base from '../vite.config.ts'

const dir = process.env.LIM_E2E_DIR
if (!dir) throw new Error('Use npm run test:e2e to start the disposable test environment.')

// This middleware exists only on the loopback test server. No tokens in dist or source files.
function testSessions(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  if (
    req.method !== 'GET' ||
    req.headers.host !== '127.0.0.1:5187' ||
    (req.headers.origin && req.headers.origin !== process.env.APP_ORIGIN) ||
    (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
  ) {
    res.writeHead(403).end()
    return
  }
  res.setHeader('Content-Type', 'application/json')
  res.end(readFileSync(dir + '/sessions.json'))
}

const test = {
  envDir: false,
  build: { outDir: dir + '/dist', emptyOutDir: false },
  plugins: [
    {
      name: 'test-sessions',
      configureServer(server) {
        server.middlewares.use('/api/test-sessions', testSessions)
      },
      configurePreviewServer(server) {
        server.middlewares.use('/api/test-sessions', testSessions)
      },
    },
  ],
} satisfies UserConfig

export default mergeConfig(base, test)
