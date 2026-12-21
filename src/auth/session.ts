import { createContext, useContext } from 'react'
import type { Account, Api } from '../projects/api'

interface Session extends Account {
  api: Api
  name: string
  signOut: () => void
}

export const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('Login required')
  return session
}
