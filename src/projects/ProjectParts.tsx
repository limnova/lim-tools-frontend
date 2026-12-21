import { Button, Flex, Result, Spin, Tooltip, Typography } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { ApiError } from './api'
import { useSession } from '../auth/session'
import type { Library } from './library'

function starLabel(starred: boolean) {
  if (starred) return '取消星标'
  return '添加星标'
}

function starIcon(starred: boolean) {
  if (starred) return <StarFilled />
  return <StarOutlined />
}

export function StarButton({ id, library }: { id: number; library: Library }) {
  const starred = library.starred.includes(id)
  const label = starLabel(starred)
  return (
    <Tooltip title={label}>
      <Button
        type="text"
        size="small"
        aria-label={label}
        aria-pressed={starred}
        onClick={() => library.toggleStar(id)}
        icon={starIcon(starred)}
      />
    </Tooltip>
  )
}

export function ProjectTime({ value }: { value: string }) {
  const date = new Date(value)
  const pad = (n: number) => n.toString().padStart(2, '0')
  const text = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
  return (
    <time dateTime={value} title={date.toLocaleString('zh-CN')}>
      {text}
    </time>
  )
}

export function Loading() {
  return (
    <Flex align="center" justify="center" role="status" aria-label="加载项目">
      <Spin />
    </Flex>
  )
}

function missingProjectText(owner: boolean) {
  if (owner) return '项目不存在或已被删除'
  return '项目不存在或你已没有访问权限'
}

export function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  const { owner } = useSession()
  const missing = error instanceof ApiError && error.missing
  const unavailable = missingProjectText(owner)
  if (missing) {
    return (
      <div role="alert">
        <Result status="warning" title={unavailable} />
      </div>
    )
  }
  return (
    <div role="alert">
      <Result
        status="error"
        title="无法加载项目"
        subTitle={
          <>
            <div>{error.message}</div>
            {error instanceof ApiError && error.requestId && (
              <Typography.Text type="secondary">请求 ID：{error.requestId}</Typography.Text>
            )}
          </>
        }
        extra={<Button onClick={retry}>重新加载</Button>}
      />
    </div>
  )
}
