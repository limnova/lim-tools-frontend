import { useState, type CSSProperties, type ReactNode } from 'react'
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

interface GuideSection {
  title: string
  text: string
}

function describePage(path: string) {
  const collection = collections.find(key => path === '/' + key)
  if (collection) return { title: titles[collection], collection }
  const detail = path.match(/^\/projects\/([1-9]\d*)$/)
  if (detail && validId(Number(detail[1]))) {
    return { title: '项目详情', id: detail[1], collection: 'projects' as const }
  }
  return { title: '页面不存在' }
}

function guideSections(owner: boolean): GuideSection[] {
  let manage = '打开所有者发给你的邀请链接，登录并接受邀请后，就可以访问共享项目。'
  let sharing = '只读权限可以查看项目，可编辑权限还允许重命名。只有项目所有者能分享和删除项目。'
  let modify = '修改时会核对版本，若其他人已经更改了项目，请先查看最新内容。'
  if (owner) {
    manage = '在项目管理页新建项目，点击项目名称查看详情。项目名称不能重复，最多 100 个字符。'
    sharing =
      '在项目详情中点击「分享项目」，为每位朋友单独生成邀请链接。你可以随时调整权限或撤销邀请。普通项目链接不会授予访问权限。'
    modify += '删除后无法恢复。'
  }
  return [
    { title: '管理项目', text: manage },
    { title: '共享与权限', text: sharing },
    { title: '查找项目', text: '项目按 ID 从小到大排列。搜索只筛选当前页的名称或 ID，翻页后可以继续查找。' },
    {
      title: '星标与最近访问',
      text: '点击星形图标收藏项目。最近访问保留最近打开的 10 个项目。两项记录只保存在当前浏览器，清除网站数据会移除记录。',
    },
    { title: '修改与删除', text: modify },
  ]
}

function accountRoleLabel(owner: boolean) {
  if (owner) return '工作区所有者'
  return '受邀用户'
}

function toggleLabel(mobile: boolean, collapsed: boolean) {
  if (mobile) return '打开导航'
  if (collapsed) return '展开侧栏'
  return '收起侧栏'
}

function toggleIcon(mobile: boolean, collapsed: boolean): ReactNode {
  if (mobile) return <MenuOutlined />
  if (collapsed) return <MenuUnfoldOutlined />
  return <MenuFoldOutlined />
}

function brandJustify(collapsed: boolean): 'center' | 'flex-start' {
  if (collapsed) return 'center'
  return 'flex-start'
}

function useLayoutStyles(mobile: boolean, collapsed: boolean) {
  const { token } = theme.useToken()
  const border = `${token.lineWidth}px solid ${token.colorBorderSecondary}`
  let brandPadding = token.padding
  if (collapsed) brandPadding = 0
  let headerPadding = token.padding
  if (mobile) headerPadding = token.paddingXS
  let contentPadding = token.padding
  if (mobile) contentPadding = token.paddingSM
  return {
    layout: { height: '100dvh' } as CSSProperties,
    sider: { overflowY: 'auto', borderInlineEnd: border } as CSSProperties,
    brandRow: { height: token.controlHeight * 2, paddingInline: brandPadding } as CSSProperties,
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      background: token.colorBgContainer,
      borderBottom: border,
      paddingInline: headerPadding,
    } as CSSProperties,
    content: {
      flex: 1,
      minHeight: 0,
      overflow: 'auto',
      padding: contentPadding,
    } as CSSProperties,
  }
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
  const sections = guideSections(owner)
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
            label: accountRoleLabel(owner),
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
  const mobile = Grid.useBreakpoint().md === false
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { userId } = useSession()
  const location = useLocation()
  const path = location.pathname.replace(/\/$/, '') || '/projects'
  const library = useLibrary(userId)
  const styles = useLayoutStyles(mobile, collapsed)
  if (path === '/join') return <JoinProject />

  const { collection, title } = describePage(path)
  const navigationLabel = toggleLabel(mobile, collapsed)
  const justifyBrand = brandJustify(collapsed)
  const toggleNavigation = () => {
    if (mobile) {
      setMobileOpen(true)
      return
    }
    setCollapsed(!collapsed)
  }
  const brand = (
    <AppLink to="/projects" aria-label="Lim Tools" onClick={() => setMobileOpen(false)}>
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="32" height="32" alt="" />
        {(mobile || !collapsed) && <Typography.Text strong>Lim Tools</Typography.Text>}
      </Flex>
    </AppLink>
  )

  return (
    <Layout style={styles.layout}>
      <title>{title + ' · Lim Tools'}</title>
      {!mobile && (
        <Layout.Sider
          theme="light"
          trigger={null}
          collapsible
          collapsed={collapsed}
          style={styles.sider}
        >
          <Flex align="center" justify={justifyBrand} style={styles.brandRow}>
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
        <Layout.Header style={styles.header}>
          <Flex align="center" gap="small">
            <Button
              type="text"
              aria-label={navigationLabel}
              title={navigationLabel}
              icon={toggleIcon(mobile, collapsed)}
              onClick={toggleNavigation}
            />
            <Typography.Text strong>{title}</Typography.Text>
          </Flex>
          <Flex align="center" gap={4}>
            <Guide />
            <Divider vertical />
            <AccountMenu />
          </Flex>
        </Layout.Header>
        <Layout.Content style={styles.content}>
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
