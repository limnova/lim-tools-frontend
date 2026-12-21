import { useState } from 'react'
import { Alert, App, Flex, Form, Input, Modal } from 'antd'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { ApiError, type Project } from './api'

export type Operation = { kind: 'create' } | { kind: 'rename' | 'delete'; project: Project }

interface Props {
  operation: Operation
  close: () => void
  saved: (project: Project) => void
  reload: () => void
}

const labels = {
  create: ['新建项目', '创建项目', '项目已创建'],
  rename: ['重命名项目', '保存修改', '项目已重命名'],
  delete: ['删除项目', '确认删除', '项目已删除'],
}

export function ProjectDialog({ operation, close, saved, reload }: Props) {
  const { api } = useSession()
  const { message } = App.useApp()
  const client = useQueryClient()
  const { kind } = operation
  const [name, setName] = useState(kind === 'rename' ? operation.project.name : '')
  const [validation, setValidation] = useState('')
  const [title, submitLabel, success] = labels[kind]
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
      message.success(success)
      saved(project)
    },
  })

  const stale = error instanceof ApiError && (error.conflict || error.missing || error.status === 403)
  const okText = stale ? '重新加载' : submitLabel
  function submit() {
    if (isPending || stale) return
    if (!deleting) {
      if (!name.trim()) return setValidation('请输入项目名称')
      if (Array.from(name.trim()).length > 100) return setValidation('项目名称最多 100 个字符')
      if (name.includes('\0')) return setValidation('名称中不能包含空字符')
      if (operation.kind === 'rename' && name.trim() === operation.project.name) {
        return setValidation('请输入不同的项目名称')
      }
    }
    mutate()
  }

  return (
    <Modal
      open
      centered
      title={title}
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
        {deleting ? (
          <Alert
            showIcon
            type="warning"
            title={
              <>
                确定删除项目「<strong>{operation.project.name}</strong>」吗？
              </>
            }
            description="删除后无法恢复，所有邀请和共享权限也会失效。"
            style={{ overflowWrap: 'anywhere' }}
          />
        ) : (
          <Form layout="vertical" colon={false} onFinish={submit}>
            <Form.Item
              label="项目名称"
              htmlFor="project-name"
              validateStatus={validation || error ? 'error' : undefined}
              help={validation ? <span role="alert">{validation}</span> : undefined}
              style={{ marginBottom: 0 }}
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
        )}
        {error && (
          <Alert
            type={stale ? 'warning' : 'error'}
            showIcon
            title={error.message}
            description={
              error instanceof ApiError && error.requestId && !stale
                ? '请求 ID：' + error.requestId
                : undefined
            }
          />
        )}
      </Flex>
    </Modal>
  )
}
