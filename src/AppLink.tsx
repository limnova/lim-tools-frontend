import type { ComponentProps } from 'react'
import { useNavigate } from 'react-router'
import { Typography } from 'antd'

type LinkProps = ComponentProps<typeof Typography.Link>

interface AppLinkProps extends Omit<LinkProps, 'href' | 'onClick'> {
  to: string
  state?: unknown
  replace?: boolean
  onClick?: LinkProps['onClick']
}

export function AppLink({ to, state, replace, onClick, ...rest }: AppLinkProps) {
  const navigate = useNavigate()
  return (
    <Typography.Link
      {...rest}
      href={to}
      onClick={event => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }
        event.preventDefault()
        navigate(to, { state, replace })
      }}
    />
  )
}
