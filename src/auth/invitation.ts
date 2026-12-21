const storageKey = 'lim-tools.pending-invitation'
let pending = ''

// Remove the link secret before loading Clerk or starting a sign-in redirect.
// Keep it in this tab only. A reload without sessionStorage needs the original link.
export function captureInvitation() {
  if (location.pathname !== '/join') return
  if (location.hash.startsWith('#invite=')) {
    const token = new URLSearchParams(location.hash.slice(1)).get('invite') ?? ''
    pending = /^[a-zA-Z0-9_-]{1,128}$/.test(token) ? token : ''
    history.replaceState(history.state, '', '/join')
    try {
      sessionStorage.setItem(storageKey, pending)
    } catch {
      // The current page still has the invitation in memory.
    }
  } else {
    try {
      pending = sessionStorage.getItem(storageKey) ?? ''
    } catch {
      pending = ''
    }
  }
}

export function pendingInvitation() {
  return pending
}

export function clearInvitation() {
  pending = ''
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    // Storage is optional.
  }
}
