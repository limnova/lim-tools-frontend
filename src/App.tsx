import { useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import {
  Avatar,
  Button,
  Divider,
  Drawer,
  Dropdown,
  Flex,
  Grid,
  Layout,
  Menu,
  Result,
  Tooltip,
  Typography,
  theme,
} from 'antd'
import {
  AppstoreOutlined,
  DownOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import { AppLink } from './AppLink'
import { ProjectList } from './projects/ProjectList'
import { ProjectDetail } from './projects/ProjectDetail'
import { JoinProject } from './projects/JoinProject'
import { useSession } from './auth/session'
import { validId } from './projects/api'
import { titles, useLibrary, type Collection } from './projects/library'

const collections = Object.keys(titles) as Collection[]

function describePage(path: string) {
  const collection = collections.find(key => path === '/' + key)
  if (collection) return { title: titles[collection], collection }
  const detail = path.match(/^\/projects\/([1-9]\d*)$/)
  if (detail && validId(Number(detail[1])))
    return { title: '项目详情', id: detail[1], collection: 'projects' as const }
  return { title: '页面不存在' }
}

function Navigation({ current, close }: { current?: Collection; close?: () => void }) {
  const navigate = useNavigate()
  return (
    <nav aria-label="主导航">
      <Menu
        mode="inline"
        defaultOpenKeys={['workspace']}
        selectedKeys={current ? [current] : []}
        onClick={({ key, domEvent }) => {
          // Enter on the menu item itself doesn't activate its nested link.
          if (domEvent.type === 'keydown') {
            domEvent.preventDefault()
            navigate('/' + key)
            close?.()
          }
        }}
        items={[
          {
            key: 'workspace',
            icon: <AppstoreOutlined aria-hidden="true" />,
            label: '工作空间',
            children: collections.map(key => ({
              key,
              label: (
                <NavLink to={'/' + key} onClick={close}>
                  {titles[key]}
                </NavLink>
              ),
            })),
          },
        ]}
      />
    </nav>
  )
}

function Guide() {
  const { owner } = useSession()
  const [open, setOpen] = useState(false)
  const sections = [
    {
      title: '管理项目',
      text: owner
        ? '在项目管理页新建项目，点击项目名称查看详情。项目名称不能重复，最多 100 个字符。'
        : '打开所有者发给你的邀请链接，登录并接受邀请后，就可以访问共享项目。',
    },
    {
      title: '共享与权限',
      text: owner
        ? '在项目详情中点击「分享项目」，为每位朋友单独生成邀请链接。你可以随时调整权限或撤销邀请。普通项目链接不会授予访问权限。'
        : '只读权限可以查看项目，可编辑权限还允许重命名。只有项目所有者能分享和删除项目。',
    },
    { title: '查找项目', text: '项目按 ID 从小到大排列。搜索只筛选当前页的名称或 ID，翻页后可以继续查找。' },
    {
      title: '星标与最近访问',
      text: '点击星形图标收藏项目。最近访问保留最近打开的 10 个项目。两项记录只保存在当前浏览器，清除网站数据会移除记录。',
    },
    {
      title: '修改与删除',
      text: '修改时会核对版本，若其他人已经更改了项目，请先查看最新内容。' + (owner ? '删除后无法恢复。' : ''),
    },
  ]
  return (
    <>
      <Tooltip title="使用指南">
        <Button
          type="text"
          aria-label="使用指南"
          icon={<QuestionCircleOutlined />}
          onClick={() => setOpen(true)}
        />
      </Tooltip>
      <Drawer open={open} title="使用指南" onClose={() => setOpen(false)}>
        {sections.map(section => (
          <div key={section.title}>
            <Typography.Title level={5}>{section.title}</Typography.Title>
            <Typography.Paragraph>{section.text}</Typography.Paragraph>
          </div>
        ))}
      </Drawer>
    </>
  )
}

function AccountMenu() {
  const { name, owner, signOut, userId } = useSession()
  const mobile = Grid.useBreakpoint().md === false
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: 'role',
            type: 'group',
            label: owner ? '工作区所有者' : '受邀用户',
            children: [
              {
                key: 'id',
                label: (
                  <Typography.Text type="secondary">{userId}</Typography.Text>
                ),
                disabled: true,
              },
            ],
          },
          { type: 'divider' },
          { key: 'logout', icon: <LogoutOutlined aria-hidden="true" />, label: '退出登录', onClick: signOut },
        ],
      }}
    >
      <Button color="default" variant="link" aria-label="账号菜单" title={name}>
        <Flex component="span" align="center" gap={4}>
          <Avatar>{Array.from(name)[0]?.toUpperCase()}</Avatar>
          {!mobile && (
            <>
              <Typography.Text>{name}</Typography.Text>
              <Typography.Text type="secondary">
                <DownOutlined aria-hidden="true" />
              </Typography.Text>
            </>
          )}
        </Flex>
      </Button>
    </Dropdown>
  )
}

export default function App() {
  const { token } = theme.useToken()
  const mobile = Grid.useBreakpoint().md === false
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { userId } = useSession()
  const location = useLocation()
  const path = location.pathname.replace(/\/$/, '') || '/projects'
  const library = useLibrary(userId)
  if (path === '/join') return <JoinProject />

  const { collection, title } = describePage(path)
  const toggleLabel = mobile ? '打开导航' : collapsed ? '展开侧栏' : '收起侧栏'
  const brand = (
    <AppLink to="/projects" aria-label="Lim Tools" onClick={() => setMobileOpen(false)}>
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="32" height="32" alt="" />
        {(mobile || !collapsed) && <Typography.Text strong>Lim Tools</Typography.Text>}
      </Flex>
    </AppLink>
  )

  return (
    <Layout style={{ height: '100dvh' }}>
      <title>{title + ' · Lim Tools'}</title>
      {!mobile && (
        <Layout.Sider
          theme="light"
          trigger={null}
          collapsible
          collapsed={collapsed}
          style={{ overflowY: 'auto', borderInlineEnd: `1px solid ${token.colorBorderSecondary}` }}
        >
          <Flex
            align="center"
            justify={collapsed ? 'center' : 'flex-start'}
            style={{ height: 64, paddingInline: collapsed ? 0 : 16 }}
          >
            {brand}
          </Flex>
          <Navigation current={collection} />
        </Layout.Sider>
      )}
      <Drawer
        title={brand}
        placement="left"
        size={256}
        open={mobile && mobileOpen}
        onClose={() => setMobileOpen(false)}
      >
        <Navigation current={collection} close={() => setMobileOpen(false)} />
      </Drawer>
      <Layout>
        <Layout.Header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            paddingInline: mobile ? 8 : 16,
          }}
        >
          <Flex align="center" gap="small">
            <Button
              type="text"
              aria-label={toggleLabel}
              title={toggleLabel}
              icon={mobile ? <MenuOutlined /> : collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => (mobile ? setMobileOpen(true) : setCollapsed(!collapsed))}
            />
            <Typography.Text strong>{title}</Typography.Text>
          </Flex>
          <Flex align="center" gap={4}>
            <Guide />
            <Divider vertical />
            <AccountMenu />
          </Flex>
        </Layout.Header>
        <Layout.Content
          style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: mobile ? 12 : 16 }}
        >
          <Routes>
            <Route path="/" element={<Navigate to="/projects" replace />} />
            {collections.map(key => (
              <Route key={key} path={'/' + key} element={<ProjectList collection={key} library={library} />} />
            ))}
            <Route path="/projects/:id" element={<ProjectDetail library={library} />} />
            <Route
              path="*"
              element={
                <Result
                  status="404"
                  title="页面不存在"
                  extra={<AppLink to="/projects">返回项目管理</AppLink>}
                />
              }
            />
          </Routes>
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
