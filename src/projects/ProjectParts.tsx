import { Button, Flex, Result, Spin, Tooltip, Typography, theme } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { ApiError } from './api'
import { useSession } from '../auth/session'
import type { Library } from './library'

export function StarButton({ id, library }: { id: number; library: Library }) {
  const { token } = theme.useToken()
  const starred = library.starred.includes(id)
  const label = starred ? '取消星标' : '添加星标'
  return (
    <Tooltip title={label}>
      <Button
        type="text"
        size="small"
        aria-label={label}
        aria-pressed={starred}
        onClick={() => library.toggleStar(id)}
        icon={starred ? <StarFilled style={{ color: token.colorWarning }} /> : <StarOutlined />}
      />
    </Tooltip>
  )
}

export function ProjectTime({ value }: { value: string }) {
  const date = new Date(value)
  const pad = (n: number) => n.toString().padStart(2, '0')
  const text = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
  return (
    <time dateTime={value} title={date.toLocaleString('zh-CN')} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {text}
    </time>
  )
}

export function Loading() {
  return (
    <Flex
      align="center"
      justify="center"
      role="status"
      aria-label="加载项目"
      style={{ minHeight: 300, padding: '24px 0' }}
    >
      <Spin />
    </Flex>
  )
}

export function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  const { owner } = useSession()
  const missing = error instanceof ApiError && error.missing
  const unavailable = owner ? '项目不存在或已被删除' : '项目不存在或你已没有访问权限'
  return (
    <div role="alert">
      <Result
        status={missing ? 'warning' : 'error'}
        title={missing ? unavailable : '无法加载项目'}
        subTitle={
          <>
            {!missing && <div>{error.message}</div>}
            {error instanceof ApiError && error.requestId && (
              <Typography.Text type="secondary">请求 ID：{error.requestId}</Typography.Text>
            )}
          </>
        }
        extra={!missing && <Button onClick={retry}>重新加载</Button>}
      />
    </div>
  )
}
