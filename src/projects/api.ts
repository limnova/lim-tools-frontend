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
  expired: boolean
  userId?: string
  acceptedAt?: string
}

export interface Invitation {
  share: Share
  token: string
}

export interface InvitationPreview {
  name: string
  role: ShareRole
}

const PROBLEM_NAMESPACE = 'urn:react-demo:'

export const PROBLEM_TYPES = {
  projectNotFound: PROBLEM_NAMESPACE + 'project-not-found',
  projectNameTaken: PROBLEM_NAMESPACE + 'project-name-taken',
  projectVersionConflict: PROBLEM_NAMESPACE + 'project-version-conflict',
  projectAlreadyShared: PROBLEM_NAMESPACE + 'project-already-shared',
  invitationUnavailable: PROBLEM_NAMESPACE + 'invitation-unavailable',
} as const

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
    return this.status === 404 && this.type === PROBLEM_TYPES.projectNotFound
  }

  get conflict() {
    return this.type === PROBLEM_TYPES.projectVersionConflict
  }

  get invitationUnavailable() {
    return (
      this.status === 409 ||
      this.status === 410 ||
      this.type === PROBLEM_TYPES.projectAlreadyShared ||
      this.type === PROBLEM_TYPES.invitationUnavailable
    )
  }
}

export function validId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isRole(value: unknown): value is ShareRole {
  return value === 'viewer' || value === 'editor'
}

function isAccount(value: unknown): value is Account {
  return isRecord(value) && typeof value.userId === 'string' && value.userId !== '' && typeof value.owner === 'boolean'
}

function isProject(value: unknown): value is Project {
  return (
    isRecord(value) &&
    validId(value.id) &&
    validId(value.version) &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    (value.access === 'owner' || isRole(value.access))
  )
}

function isShare(value: unknown): value is Share {
  return (
    isRecord(value) &&
    validId(value.id) &&
    validId(value.projectId) &&
    typeof value.label === 'string' &&
    isRole(value.role) &&
    typeof value.expiresAt === 'string' &&
    typeof value.expired === 'boolean' &&
    (value.userId === undefined || typeof value.userId === 'string') &&
    (value.acceptedAt === undefined || typeof value.acceptedAt === 'string')
  )
}

function isProjectPage(value: unknown): value is ProjectPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isProject) &&
    (value.nextAfter === undefined || validId(value.nextAfter))
  )
}

function isShareList(value: unknown): value is { items: Share[] } {
  return isRecord(value) && Array.isArray(value.items) && value.items.every(isShare)
}

function isInvitation(value: unknown): value is Invitation {
  return isRecord(value) && isShare(value.share) && typeof value.token === 'string' && value.token !== ''
}

function isInvitationPreview(value: unknown): value is InvitationPreview {
  return isRecord(value) && typeof value.name === 'string' && isRole(value.role)
}

function isAcceptedInvitation(value: unknown): value is { projectId: number } {
  return isRecord(value) && validId(value.projectId)
}

const REQUEST_TIMEOUT_MS = 15000

const PROBLEM_MESSAGES: Partial<Record<string, string>> = {
  [PROBLEM_TYPES.projectNameTaken]: '项目名称已被使用，请换一个名称',
}

function resolveErrorMessage(body: unknown): string {
  if (!isRecord(body)) return '项目服务暂不可用，请稍后重试'
  if (typeof body.type === 'string' && PROBLEM_MESSAGES[body.type]) {
    return PROBLEM_MESSAGES[body.type]!
  }
  if (typeof body.detail === 'string' && body.detail) {
    return body.detail
  }
  return '项目服务暂不可用，请稍后重试'
}

export type Api = ReturnType<typeof createApi>

export function createApi(getToken: () => Promise<string | null>, onUnauthorized: () => void) {
  async function fetchAuthorized(path: string, options: RequestInit): Promise<Response> {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    try {
      const token = await getToken()
      if (!token) {
        onUnauthorized()
        throw new ApiError(401, '请重新登录')
      }
      return await fetch('/api/v1' + path, {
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
  }

  async function request<T>(path: string, options: RequestInit, validate: (body: unknown) => body is T): Promise<T> {
    const response = await fetchAuthorized(path, options)
    if (response.status === 401) onUnauthorized()
    if (options.method === 'DELETE' && response.status === 204) return undefined as T

    const body: unknown = await response.json().catch(() => null)
    const bodyRequestId = isRecord(body) && typeof body.requestId === 'string' ? body.requestId : undefined
    const requestId = response.headers.get('X-Request-ID') ?? bodyRequestId
    if (!response.ok) {
      const problemType = isRecord(body) && typeof body.type === 'string' ? body.type : undefined
      throw new ApiError(response.status, resolveErrorMessage(body), problemType, requestId)
    }
    if (!validate(body)) {
      throw new ApiError(0, '项目数据格式异常，请检查接口代理配置', undefined, requestId)
    }
    return body
  }

  function remove(path: string): Promise<void> {
    return request<void>(path, { method: 'DELETE' }, (_body): _body is void => false)
  }

  return {
    me: (signal: AbortSignal) => request('/me', { signal }, isAccount),
    listProjects(after: number, limit: number, signal: AbortSignal) {
      const params = new URLSearchParams({ limit: String(limit) })
      if (after) params.set('after', String(after))
      return request('/projects?' + params, { signal }, isProjectPage)
    },
    getProject: (id: number, signal: AbortSignal) => request('/projects/' + id, { signal }, isProject),
    createProject: (name: string) =>
      request('/projects', { method: 'POST', body: JSON.stringify({ name }) }, isProject),
    renameProject: ({ id, version }: Project, name: string) =>
      request('/projects/' + id, { method: 'PUT', body: JSON.stringify({ name, version }) }, isProject),
    deleteProject: ({ id, version }: Project) => remove(`/projects/${id}?version=${version}`),
    listShares: (id: number, signal: AbortSignal) =>
      request(`/projects/${id}/shares`, { signal }, isShareList),
    invite: (id: number, label: string, role: ShareRole) =>
      request(`/projects/${id}/shares`, { method: 'POST', body: JSON.stringify({ label, role }) }, isInvitation),
    changeRole: ({ projectId, id }: Share, role: ShareRole) =>
      request(`/projects/${projectId}/shares/${id}`, { method: 'PUT', body: JSON.stringify({ role }) }, isShare),
    revoke: ({ projectId, id }: Share) => remove(`/projects/${projectId}/shares/${id}`),
    preview: (token: string, signal: AbortSignal) =>
      request('/shares/preview', { method: 'POST', body: JSON.stringify({ token }), signal }, isInvitationPreview),
    accept: (token: string) =>
      request('/shares/accept', { method: 'POST', body: JSON.stringify({ token }) }, isAcceptedInvitation),
  }
}
