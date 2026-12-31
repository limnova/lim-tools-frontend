import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App } from 'antd'
import { useSession } from '../auth/session'
import type { Share, ShareRole } from './api'
import { queryKeys } from './queryKeys'

export interface RemovalCopy {
  title: string
  confirmText: string
  successMessage: string
  actionLabel: string
  description: (label: string) => string
}

const REMOVAL_COPY: Record<'joined' | 'pending', RemovalCopy> = {
  joined: {
    title: '移除访问权限',
    confirmText: '确认移除',
    successMessage: '已移除访问权限',
    actionLabel: '移除',
    description: label => `「${label}」将无法继续访问这个项目。`,
  },
  pending: {
    title: '撤销邀请',
    confirmText: '确认撤销',
    successMessage: '邀请已撤销',
    actionLabel: '撤销',
    description: label => `「${label}」的邀请链接会立即失效。如果已经领取，访问权限也会一并移除。`,
  },
}

export function removalCopy(share: Share): RemovalCopy {
  return share.userId ? REMOVAL_COPY.joined : REMOVAL_COPY.pending
}

export function useProjectShares(projectId: number) {
  const { api } = useSession()
  const { message } = App.useApp()
  const client = useQueryClient()
  const queryKey = queryKeys.shares(projectId)

  function refresh() {
    return client.invalidateQueries({ queryKey })
  }

  const list = useQuery({
    queryKey,
    queryFn: ({ signal }) => api.listShares(projectId, signal),
    gcTime: 0,
  })

  const invite = useMutation({
    mutationFn: ({ label, role }: { label: string; role: ShareRole }) =>
      api.invite(projectId, label, role),
    onSuccess({ share }) {
      // Keep the one-time link available even if the subsequent list refresh fails.
      client.setQueryData<{ items: Share[] }>(queryKey, data => ({
        items: [share, ...(data?.items.filter(item => item.id !== share.id) ?? [])],
      }))
      refresh()
    },
  })

  const editRole = useMutation({
    mutationFn: ({ item, role }: { item: Share; role: ShareRole }) => api.changeRole(item, role),
    onSuccess: () => {
      message.success('权限已更新')
    },
    onError: error => {
      message.error(error.message)
    },
    onSettled: refresh,
  })

  const revoke = useMutation({
    mutationFn: api.revoke,
    onSuccess(_, item) {
      if (invite.data?.share.id === item.id) invite.reset()
      message.success(removalCopy(item).successMessage)
    },
    onSettled: refresh,
  })

  const busy = invite.isPending || editRole.isPending || revoke.isPending
  const latest = invite.data
  const activeShare = list.data?.items.find(item => item.id === latest?.share.id)
  const pendingInvite =
    latest && activeShare && !activeShare.userId && !activeShare.expired
      ? { token: latest.token, share: activeShare }
      : null

  return {
    list,
    invite,
    editRole,
    revoke,
    busy,
    pendingInvite,
  }
}
