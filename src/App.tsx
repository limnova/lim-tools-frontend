import { useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router'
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
  Tabs,
  Tooltip,
  Typography,
  theme,
} from 'antd'
import {
  AppstoreOutlined,
  DownOutlined,
  EllipsisOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import { ProjectList } from './projects/ProjectList'
import { ProjectDetail } from './projects/ProjectDetail'
import { JoinProject } from './projects/JoinProject'
import { useSession } from './auth/session'
import { titles, useLibrary, type Collection } from './projects/library'
import { describePage, useWorkspaceTabs } from './useWorkspaceTabs'
import './App.css'

const collections = Object.keys(titles) as Collection[]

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
        <div className="guide">
          <h3>管理项目</h3>
          <p>
            {owner
              ? '在项目管理页新建项目，点击项目名称查看详情。项目名称不能重复，最多 100 个字符。'
              : '打开所有者发给你的邀请链接，登录并接受邀请后，就可以访问共享项目。'}
          </p>
          <h3>共享与权限</h3>
          <p>
            {owner
              ? '在项目详情中点击「分享项目」，为每位朋友单独生成邀请链接。你可以随时调整权限或撤销邀请。普通项目链接不会授予访问权限。'
              : '只读权限可以查看项目，可编辑权限还允许重命名。只有项目所有者能分享和删除项目。'}
          </p>
          <h3>查找项目</h3>
          <p>项目按 ID 从小到大排列。搜索只筛选当前页的名称或 ID，翻页后可以继续查找。</p>
          <h3>星标与最近访问</h3>
          <p>
            点击星形图标收藏项目。最近访问保留最近打开的 10
            个项目。两项记录只保存在当前浏览器，清除网站数据会移除记录。
          </p>
          <h3>修改与删除</h3>
          <p>修改时会核对版本，若其他人已经更改了项目，请先查看最新内容。{owner && '删除后无法恢复。'}</p>
        </div>
      </Drawer>
    </>
  )
}

function AccountMenu() {
  const { name, owner, signOut, userId } = useSession()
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
                  <span className="account-id" title={userId}>
                    {userId}
                  </span>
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
      <Button type="text" aria-label="账号菜单" title={name} className="account-button">
        <Avatar>{Array.from(name)[0]?.toUpperCase()}</Avatar>
        <span className="account-name">{name}</span>
        <DownOutlined className="account-arrow" />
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
  const tabs = useWorkspaceTabs()
  const library = useLibrary(userId, tabs.forgetProjects)
  if (tabs.path === '/join') return <JoinProject />

  const { collection, title } = describePage(tabs.path)
  const toggleLabel = mobile ? '打开导航' : collapsed ? '展开侧栏' : '收起侧栏'
  const brand = (
    <Link to="/projects" className="brand" aria-label="Lim Tools" onClick={() => setMobileOpen(false)}>
      <img src="/favicon.svg" width="32" height="32" alt="" />
      {(mobile || !collapsed) && <Typography.Text strong>Lim Tools</Typography.Text>}
    </Link>
  )
  const content = (
    <Layout.Content className="page">
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        {collections.map(key => (
          <Route
            key={key}
            path={'/' + key}
            element={
              <ProjectList
                collection={key}
                library={library}
                search={tabs.filter}
                setSearch={tabs.setFilter}
              />
            }
          />
        ))}
        <Route path="/projects/:id" element={<ProjectDetail library={library} />} />
        <Route
          path="*"
          element={
            <Result status="404" title="页面不存在" extra={<Link to="/projects">返回项目管理</Link>} />
          }
        />
      </Routes>
    </Layout.Content>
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
          <div className={collapsed ? 'brand-row is-collapsed' : 'brand-row'}>{brand}</div>
          <Navigation current={collection} />
        </Layout.Sider>
      )}
      <Drawer
        title={brand}
        placement="left"
        size={256}
        open={mobile && mobileOpen}
        styles={{ body: { padding: 0 } }}
        onClose={() => setMobileOpen(false)}
      >
        <Navigation current={collection} close={() => setMobileOpen(false)} />
      </Drawer>
      <Layout>
        <Layout.Header
          className="topbar"
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            paddingInline: mobile ? 8 : 16,
            lineHeight: 'normal',
          }}
        >
          <Flex align="center">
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
        <Tabs
          type="editable-card"
          size={mobile ? 'small' : 'medium'}
          hideAdd
          destroyOnHidden
          more={{ trigger: 'click', icon: <EllipsisOutlined aria-label="更多标签页" /> }}
          style={{ minHeight: 0, flex: 1, background: token.colorBgContainer }}
          styles={{
            header: { margin: mobile ? '0 12px' : '0 16px' },
            body: { height: '100%', background: token.colorBgLayout },
            content: { height: '100%', overflow: 'auto' },
          }}
          activeKey={tabs.path}
          onChange={tabs.select}
          onEdit={(key, action) => {
            if (action === 'remove' && typeof key === 'string') tabs.close(key)
          }}
          items={tabs.paths.map(path => {
            const page = describePage(path)
            return {
              key: path,
              label: page.id ? '项目 #' + page.id : page.title,
              closable: path !== '/projects',
              children: path === tabs.path ? content : null,
            }
          })}
        />
      </Layout>
    </Layout>
  )
}
