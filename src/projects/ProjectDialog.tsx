import { useState, type ReactNode } from 'react'
import { Alert, App, Flex, Form, Input, Modal } from 'antd'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { ApiError, type Project } from './api'
import { formItemFeedback } from './formFeedback'

export type Operation = { kind: 'create' } | { kind: 'rename' | 'delete'; project: Project }

interface Props {
  operation: Operation
  close: () => void
  saved: (project: Project) => void
  reload: () => void
}

interface DialogCopy {
  title: string
  submit: string
  success: string
}

const DIALOG_COPY: Record<Operation['kind'], DialogCopy> = {
  create: { title: '新建项目', submit: '创建项目', success: '项目已创建' },
  rename: { title: '重命名项目', submit: '保存修改', success: '项目已重命名' },
  delete: { title: '删除项目', submit: '确认删除', success: '项目已删除' },
}

const VALIDATION_MESSAGES = {
  empty: '请输入项目名称',
  tooLong: '项目名称最多 100 个字符',
  nullChar: '名称中不能包含空字符',
  unchanged: '请输入不同的项目名称',
} as const

function initialProjectName(operation: Operation) {
  if (operation.kind === 'rename') return operation.project.name
  return ''
}

function isStaleError(error: unknown) {
  return error instanceof ApiError && (error.conflict || error.missing || error.status === 403)
}

function confirmText(stale: boolean, submitLabel: string) {
  if (stale) return '重新加载'
  return submitLabel
}

function alertType(stale: boolean): 'warning' | 'error' {
  if (stale) return 'warning'
  return 'error'
}

function errorDescription(error: unknown, stale: boolean) {
  if (stale || !(error instanceof ApiError) || !error.requestId) return undefined
  return '请求 ID：' + error.requestId
}

export function ProjectDialog({ operation, close, saved, reload }: Props) {
  const { api } = useSession()
  const { message } = App.useApp()
  const client = useQueryClient()
  const { kind } = operation
  const [name, setName] = useState(() => initialProjectName(operation))
  const [validation, setValidation] = useState('')
  const copy = DIALOG_COPY[kind]
  const deleting = kind === 'delete'
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async () => {
      if (operation.kind === 'create') return api.createProject(name.trim())
      if (operation.kind === 'rename') return api.renameProject(operation.project, name.trim())
      await api.deleteProject(operation.project)
      return operation.project
    },
    onSuccess(project) {
      if (kind !== 'delete') client.setQueryData(['project', project.id], project)
      client.invalidateQueries({ queryKey: ['lists'] })
      message.success(copy.success)
      saved(project)
    },
  })

  const stale = isStaleError(error)
  const okText = confirmText(stale, copy.submit)
  function submit() {
    if (isPending || stale) return
    if (!deleting) {
      const trimmed = name.trim()
      if (!trimmed) return setValidation(VALIDATION_MESSAGES.empty)
      if (Array.from(trimmed).length > 100) return setValidation(VALIDATION_MESSAGES.tooLong)
      if (name.includes('\0')) return setValidation(VALIDATION_MESSAGES.nullChar)
      if (operation.kind === 'rename' && trimmed === operation.project.name) {
        return setValidation(VALIDATION_MESSAGES.unchanged)
      }
    }
    mutate()
  }

  let okAction = submit
  if (stale) okAction = reload

  let content: ReactNode
  if (deleting) {
    content = (
      <Alert
        showIcon
        type="warning"
        title={
          <>
            确定删除项目「<strong>{operation.project.name}</strong>」吗？
          </>
        }
        description="删除后无法恢复，所有邀请和共享权限也会失效。"
      />
    )
  } else {
    content = (
      <Form layout="vertical" colon={false} onFinish={submit}>
        <Form.Item
          label="项目名称"
          htmlFor="project-name"
          {...formItemFeedback(validation, !!error)}
        >
          <Input
            id="project-name"
            autoFocus
            placeholder="请输入项目名称"
            value={name}
            disabled={isPending || stale}
            count={{ max: 100, show: true, strategy: text => Array.from(text).length }}
            aria-invalid={!!validation || !!error}
            onPressEnter={event => {
              if (!event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
            }}
            onChange={event => {
              setName(event.target.value)
              setValidation('')
              if (error) reset()
            }}
          />
        </Form.Item>
      </Form>
    )
  }

  return (
    <Modal
      open
      centered
      title={copy.title}
      width={440}
      onCancel={close}
      closable={!isPending}
      mask={{ closable: false }}
      keyboard={!isPending}
      cancelButtonProps={{ disabled: isPending }}
      onOk={okAction}
      okText={okText}
      okButtonProps={{ danger: deleting && !stale, 'aria-label': okText, 'aria-busy': isPending }}
      confirmLoading={isPending}
      cancelText="取消"
    >
      <Flex vertical gap="middle">
        {content}
        {error && (
          <Alert
            type={alertType(stale)}
            showIcon
            title={error.message}
            description={errorDescription(error, stale)}
          />
        )}
      </Flex>
    </Modal>
  )
}
