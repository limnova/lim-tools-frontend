import { useState, type ReactNode } from 'react'
import { Alert, App, Flex, Form, Input, Modal } from 'antd'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { ApiError, type Project } from './api'
import { formItemFeedback } from './formFeedback'
import { queryKeys } from './queryKeys'
import { MAX_PROJECT_NAME_LENGTH, runeLength, validateProjectName } from './validation'

export type Operation = { kind: 'create' } | { kind: 'rename' | 'delete'; project: Project }

interface ProjectDialogProps {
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

function initialProjectName(operation: Operation): string {
  return operation.kind === 'rename' ? operation.project.name : ''
}

function isStaleError(error: unknown): boolean {
  return error instanceof ApiError && (error.conflict || error.missing || error.status === 403)
}

function errorDescription(error: unknown, stale: boolean): string | undefined {
  if (stale || !(error instanceof ApiError) || !error.requestId) return undefined
  return '请求 ID：' + error.requestId
}

export function ProjectDialog({ operation, close, saved, reload }: ProjectDialogProps) {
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
      if (kind !== 'delete') client.setQueryData(queryKeys.project(project.id), project)
      client.invalidateQueries({ queryKey: queryKeys.lists() })
      message.success(copy.success)
      saved(project)
    },
  })

  const stale = isStaleError(error)
  const okText = stale ? '重新加载' : copy.submit

  function submit() {
    if (isPending || stale) return
    if (!deleting) {
      const previousName = operation.kind === 'rename' ? operation.project.name : undefined
      const problem = validateProjectName(name, previousName)
      if (problem) {
        setValidation(problem)
        return
      }
    }
    mutate()
  }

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
          {...formItemFeedback(validation, Boolean(error))}
        >
          <Input
            id="project-name"
            autoFocus
            placeholder="请输入项目名称"
            value={name}
            disabled={isPending || stale}
            count={{ max: MAX_PROJECT_NAME_LENGTH, show: true, strategy: runeLength }}
            aria-invalid={Boolean(validation || error)}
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
      onOk={stale ? reload : submit}
      okText={okText}
      okButtonProps={{ danger: deleting && !stale, 'aria-label': okText, 'aria-busy': isPending }}
      confirmLoading={isPending}
      cancelText="取消"
    >
      <Flex vertical gap="middle">
        {content}
        {error && (
          <Alert
            type={stale ? 'warning' : 'error'}
            showIcon
            title={error.message}
            description={errorDescription(error, stale)}
          />
        )}
      </Flex>
    </Modal>
  )
}
