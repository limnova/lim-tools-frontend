import type { CSSProperties } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { Menu } from 'antd'
import { AppstoreOutlined } from '@ant-design/icons'
import { COLLECTIONS, COLLECTION_TITLES, routes, type Collection } from '../projects/routes'

const NAV_LINK_STYLE: CSSProperties = { color: 'inherit' }

interface NavigationMenuProps {
  current?: Collection
  dark: boolean
  onNavigate?: () => void
}

export function NavigationMenu({ current, dark, onNavigate }: NavigationMenuProps) {
  const navigate = useNavigate()
  return (
    <nav aria-label="主导航">
      <Menu
        mode="inline"
        theme={dark ? 'dark' : 'light'}
        defaultOpenKeys={['workspace']}
        selectedKeys={current ? [current] : []}
        onClick={({ key, domEvent }) => {
          // Enter on the menu item itself doesn't activate its nested link.
          if (domEvent.type === 'keydown') {
            domEvent.preventDefault()
            navigate(routes.collection(key as Collection))
            onNavigate?.()
          }
        }}
        items={[
          {
            key: 'workspace',
            icon: <AppstoreOutlined aria-hidden="true" />,
            label: '工作空间',
            children: COLLECTIONS.map(key => ({
              key,
              label: (
                <NavLink to={routes.collection(key)} style={NAV_LINK_STYLE} onClick={onNavigate}>
                  {COLLECTION_TITLES[key]}
                </NavLink>
              ),
            })),
          },
        ]}
      />
    </nav>
  )
}
