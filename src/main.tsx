import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App as AntApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import 'antd/dist/reset.css'
import AuthGate from './auth/AuthGate'
import { captureInvitation } from './auth/invitation'

captureInvitation()
window.addEventListener('hashchange', () => {
  // A second invitation can replace the fragment without navigating to a new document.
  if (location.pathname === '/join' && location.hash.startsWith('#invite=')) location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider locale={zhCN} button={{ autoInsertSpace: false }}>
      <AntApp>
        <BrowserRouter>
          <AuthGate />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
)
