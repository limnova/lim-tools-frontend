import { Flex, Typography, theme } from 'antd'
import { AppLink } from '../AppLink'
import { routes } from '../projects/routes'

interface BrandLinkProps {
  dark: boolean
  showTitle: boolean
  onNavigate?: () => void
}

export function BrandLink({ dark, showTitle, onNavigate }: BrandLinkProps) {
  const { token } = theme.useToken()
  return (
    <AppLink to={routes.projects()} aria-label="Lim Tools" onClick={onNavigate}>
      <Flex align="center" gap="small">
        <img src="/favicon.svg" width="32" height="32" alt="" />
        {showTitle && (
          <Typography.Text strong style={dark ? { color: token.colorTextLightSolid } : undefined}>
            Lim Tools
          </Typography.Text>
        )}
      </Flex>
    </AppLink>
  )
}
