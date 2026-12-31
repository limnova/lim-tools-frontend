import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Button, Divider, Drawer, Flex, Grid, Layout, Typography, theme } from 'antd'
import { MenuFoldOutlined, MenuOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import type { Collection } from '../projects/routes'
import { AccountMenu } from './AccountMenu'
import { BrandLink } from './BrandLink'
import { GuideDrawer } from './GuideDrawer'
import { NavigationMenu } from './NavigationMenu'

const HEADER_DIVIDER_STYLE: CSSProperties = { borderColor: 'rgba(255, 255, 255, 0.2)' }
const LAYOUT_STYLE: CSSProperties = { height: '100dvh' }
const SIDER_STYLE: CSSProperties = { overflowY: 'auto' }

function navigationToggle(mobile: boolean, collapsed: boolean): { label: string; icon: ReactNode } {
  if (mobile) return { label: '打开导航', icon: <MenuOutlined /> }
  if (collapsed) return { label: '展开侧栏', icon: <MenuUnfoldOutlined /> }
  return { label: '收起侧栏', icon: <MenuFoldOutlined /> }
}

interface WorkspaceLayoutProps {
  title: string
  collection?: Collection
  children: ReactNode
}

export function WorkspaceLayout({ title, collection, children }: WorkspaceLayoutProps) {
  const mobile = Grid.useBreakpoint().md === false
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { token } = theme.useToken()

  const styles = useMemo(() => {
    const pagePadding = mobile ? token.padding : token.paddingLG
    return {
      brandRow: {
        height: token.controlHeight * 2,
        paddingInline: collapsed ? 0 : token.paddingLG,
      } as CSSProperties,
      header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingInline: pagePadding,
      } as CSSProperties,
      content: {
        flex: 1,
        minHeight: 0,
        overflow: 'auto',
        padding: pagePadding,
      } as CSSProperties,
      lightSolidText: { color: token.colorTextLightSolid } as CSSProperties,
    }
  }, [mobile, collapsed, token])

  const toggle = navigationToggle(mobile, collapsed)
  const closeDrawer = () => setMobileOpen(false)

  function handleToggleNavigation() {
    if (mobile) {
      setMobileOpen(true)
      return
    }
    setCollapsed(current => !current)
  }

  return (
    <Layout style={LAYOUT_STYLE}>
      <title>{title + ' · Lim Tools'}</title>
      {!mobile && (
        <Layout.Sider trigger={null} collapsible collapsed={collapsed} style={SIDER_STYLE}>
          <Flex align="center" justify={collapsed ? 'center' : 'flex-start'} style={styles.brandRow}>
            <BrandLink dark showTitle={!collapsed} onNavigate={closeDrawer} />
          </Flex>
          <NavigationMenu current={collection} dark />
        </Layout.Sider>
      )}
      <Drawer
        title={<BrandLink dark={false} showTitle onNavigate={closeDrawer} />}
        placement="left"
        size={256}
        open={mobile && mobileOpen}
        onClose={closeDrawer}
      >
        <NavigationMenu current={collection} dark={false} onNavigate={closeDrawer} />
      </Drawer>
      <Layout>
        <Layout.Header style={styles.header}>
          <Flex align="center" gap="small">
            <Button
              type="text"
              style={styles.lightSolidText}
              aria-label={toggle.label}
              title={toggle.label}
              icon={toggle.icon}
              onClick={handleToggleNavigation}
            />
            <Typography.Text strong style={styles.lightSolidText}>
              {title}
            </Typography.Text>
          </Flex>
          <Flex align="center" gap={4}>
            <GuideDrawer />
            <Divider vertical style={HEADER_DIVIDER_STYLE} />
            <AccountMenu compact={mobile} />
          </Flex>
        </Layout.Header>
        <Layout.Content style={styles.content}>{children}</Layout.Content>
      </Layout>
    </Layout>
  )
}
