export type ShareRole = 'viewer' | 'editor'

export interface Account {
  userId: string
  owner: boolean
}

export interface Project {
  id: number
  name: string
  version: number
  createdAt: string
  updatedAt: string
  access: 'owner' | ShareRole
}

export interface ProjectPage {
  items: Project[]
  nextAfter?: number
}

export interface Share {
  id: number
  projectId: number
  label: string
  role: ShareRole
  expiresAt: string
  userId?: string
  acceptedAt?: string
}

export interface Invitation {
  share: Share
  token: string
}

export class ApiError extends Error {
  status: number
  type?: string
  requestId?: string

  constructor(status: number, message: string, type?: string, requestId?: string) {
    super(message)
    this.status = status
    this.type = type
    this.requestId = requestId
  }

  get missing() {
    // A reverse proxy can also return 404. Only forget local IDs on the API's project error.
    return this.status === 404 && this.message === '项目不存在'
  }

  get conflict() {
    return this.type === 'urn:react-demo:project-version-conflict'
  }
}

export function validId(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function isRole(role: string) {
  return role === 'viewer' || role === 'editor'
}

function isProject(value: Project) {
  return (
    validId(value?.id) &&
    validId(value.version) &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    (value.access === 'owner' || isRole(value.access))
  )
}

function isShare(value: Share) {
  return (
    validId(value?.id) &&
    validId(value.projectId) &&
    typeof value.label === 'string' &&
    isRole(value.role) &&
    typeof value.expiresAt === 'string' &&
    (value.userId === undefined || typeof value.userId === 'string')
  )
}

export type Api = ReturnType<typeof createApi>

export function createApi(getToken: () => Promise<string | null>, onUnauthorized: () => void) {
  async function request<T>(path: string, options: RequestInit, valid: (body: T) => boolean): Promise<T> {
    const timeout = AbortSignal.timeout(15000)
    let response: Response
    try {
      const token = await getToken()
      if (!token) {
        onUnauthorized()
        throw new ApiError(401, '请重新登录')
      }
      response = await fetch('/api/v1' + path, {
        ...options,
        credentials: 'omit',
        redirect: 'error',
        signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
        headers: {
          Authorization: 'Bearer ' + token,
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        },
      })
    } catch (error) {
      if (options.signal?.aborted || error instanceof ApiError) throw error
      throw new ApiError(
        0,
        timeout.aborted ? '请求超时，请刷新后重试' : '无法连接项目服务，请检查网络和后端服务',
      )
    }
    if (response.status === 401) onUnauthorized()
    if (options.method === 'DELETE' && response.status === 204) return undefined as T

    const body = await response.json().catch(() => null)
    const requestId = response.headers.get('X-Request-ID') ?? body?.requestId
    if (!response.ok) {
      const message =
        body?.type === 'urn:react-demo:project-name-taken'
          ? '项目名称已被使用，请换一个名称'
          : typeof body?.detail === 'string'
            ? body.detail
            : '项目服务暂不可用，请稍后重试'
      throw new ApiError(response.status, message, body?.type, requestId)
    }
    if (!valid(body)) throw new ApiError(0, '项目数据格式异常，请检查接口代理配置', undefined, requestId)
    return body
  }

  const remove = (path: string) => request<void>(path, { method: 'DELETE' }, () => false)
  return {
    me: (signal: AbortSignal) =>
      request<Account>('/me', { signal }, body => !!body?.userId && typeof body.owner === 'boolean'),
    listProjects(after: number, limit: number, signal: AbortSignal) {
      const params = new URLSearchParams({ limit: String(limit) })
      if (after) params.set('after', String(after))
      return request<ProjectPage>(
        '/projects?' + params,
        { signal },
        body =>
          Array.isArray(body?.items) &&
          body.items.every(isProject) &&
          (body.nextAfter === undefined || validId(body.nextAfter)),
      )
    },
    getProject: (id: number, signal: AbortSignal) => request('/projects/' + id, { signal }, isProject),
    createProject: (name: string) =>
      request('/projects', { method: 'POST', body: JSON.stringify({ name }) }, isProject),
    renameProject: ({ id, version }: Project, name: string) =>
      request('/projects/' + id, { method: 'PUT', body: JSON.stringify({ name, version }) }, isProject),
    deleteProject: ({ id, version }: Project) => remove(`/projects/${id}?version=${version}`),
    listShares: (id: number, signal: AbortSignal) =>
      request<{ items: Share[] }>(
        `/projects/${id}/shares`,
        { signal },
        body => Array.isArray(body?.items) && body.items.every(isShare),
      ),
    invite: (id: number, label: string, role: ShareRole) =>
      request<Invitation>(
        `/projects/${id}/shares`,
        { method: 'POST', body: JSON.stringify({ label, role }) },
        body => isShare(body?.share) && typeof body.token === 'string' && !!body.token,
      ),
    changeRole: ({ projectId, id }: Share, role: ShareRole) =>
      request(
        `/projects/${projectId}/shares/${id}`,
        { method: 'PUT', body: JSON.stringify({ role }) },
        isShare,
      ),
    revoke: ({ projectId, id }: Share) => remove(`/projects/${projectId}/shares/${id}`),
    preview: (token: string, signal: AbortSignal) =>
      request<{ name: string; role: ShareRole }>(
        '/shares/preview',
        { method: 'POST', body: JSON.stringify({ token }), signal },
        body => typeof body?.name === 'string' && isRole(body.role),
      ),
    accept: (token: string) =>
      request<{ projectId: number }>(
        '/shares/accept',
        { method: 'POST', body: JSON.stringify({ token }) },
        body => validId(body?.projectId),
      ),
  }
}
