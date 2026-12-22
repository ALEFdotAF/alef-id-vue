const CALLBACK_PARAMS = ['code', 'state', 'error', 'error_description', 'error_uri', 'session_state', 'iss'] as const

function callbackUrlMatchesLocation(callbackUrl: string | URL, currentHref: string): boolean {
  try {
    const provided = new URL(callbackUrl, currentHref)
    const current = new URL(currentHref)
    return provided.origin === current.origin && provided.pathname === current.pathname
  } catch {
    return false
  }
}

export function stripOAuthCallbackParams(callbackUrl?: string | URL): void {
  if (typeof window === 'undefined') return
  const currentHref = window.location.href
  if (callbackUrl !== undefined && !callbackUrlMatchesLocation(callbackUrl, currentHref)) return

  const url = new URL(currentHref)
  let changed = false
  for (const key of CALLBACK_PARAMS) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key)
      changed = true
    }
  }
  if (!changed) return
  const next = `${url.pathname}${url.search}${url.hash}`
  window.history.replaceState(window.history.state, '', next)
}
