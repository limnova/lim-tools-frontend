import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Result } from 'antd'
import { AppLink } from './AppLink'
import { useSession } from './auth/session'
import { WorkspaceLayout } from './layout/WorkspaceLayout'
import { JoinProject } from './projects/JoinProject'
import { ProjectDetail } from './projects/ProjectDetail'
import { ProjectList } from './projects/ProjectList'
import { useLibrary } from './projects/library'
import { COLLECTIONS, describePage, routes } from './projects/routes'

function WorkspaceRoutes({ path }: { path: string }) {
  const { userId } = useSession()
  const library = useLibrary(userId)
  const { collection, title } = describePage(path)

  return (
    <WorkspaceLayout title={title} collection={collection}>
      <Routes>
        <Route path="/" element={<Navigate to={routes.projects()} replace />} />
        {COLLECTIONS.map(key => (
          <Route
            key={key}
            path={routes.collection(key)}
            element={<ProjectList collection={key} library={library} />}
          />
        ))}
        <Route path="/projects/:id" element={<ProjectDetail library={library} />} />
        <Route
          path="*"
          element={
            <Result
              status="404"
              title="页面不存在"
              extra={<AppLink to={routes.projects()}>返回项目管理</AppLink>}
            />
          }
        />
      </Routes>
    </WorkspaceLayout>
  )
}

export default function App() {
  const location = useLocation()
  const path = location.pathname.replace(/\/$/, '') || routes.projects()
  if (path === routes.join()) return <JoinProject />
  return <WorkspaceRoutes path={path} />
}
