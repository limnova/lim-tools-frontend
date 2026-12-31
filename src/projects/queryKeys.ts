export const queryKeys = {
  me: () => ['me'] as const,
  lists: () => ['lists'] as const,
  projectList: (limit: number, after: number) => ['lists', 'projects', limit, after] as const,
  savedList: (collection: 'starred' | 'recent', ids: number[]) => ['lists', collection, ids] as const,
  project: (id: number) => ['project', id] as const,
  shares: (projectId: number) => ['shares', projectId] as const,
  invitationPreview: (token: string) => ['invitation-preview', token] as const,
} as const
