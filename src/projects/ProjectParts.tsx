import { Button, Flex, Result, Spin, Tooltip, Typography } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { useSession } from '../auth/session'
import { ApiError } from './api'
import type { Library } from './library'

export function StarButton({ id, library }: { id: number; library: Library }) {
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
        icon={starred ? <StarFilled /> : <StarOutlined />}
      />
    </Tooltip>
  )
}

function formatLocalTimestamp(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function ProjectTime({ value }: { value: string }) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return <span>-</span>
  }
  return (
    <time dateTime={value} title={date.toLocaleString('zh-CN')}>
      {formatLocalTimestamp(date)}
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

export function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  const { owner } = useSession()
  const missing = error instanceof ApiError && error.missing
  if (missing) {
    return (
      <div role="alert">
        <Result
          status="warning"
          title={owner ? '项目不存在或已被删除' : '项目不存在或你已没有访问权限'}
        />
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
