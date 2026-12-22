import { isSafeApplicationPath } from './paths.js'
import type {
  ALEFContext,
  ALEFLoginRedirect,
  ALEFRouteGuard,
  ALEFRouteGuardOptions,
  ALEFRouteLocation,
} from './types.js'

interface ResolvedGuardOptions {
  loginPath: string
  redirectQuery: string
}

function resolveOptions(options: ALEFRouteGuardOptions): ResolvedGuardOptions {
  const loginPath = options.loginPath ?? '/login'
  const redirectQuery = options.redirectQuery ?? 'redirect'
  if (!isSafeApplicationPath(loginPath)) {
    throw new TypeError('loginPath must be an absolute application path.')
  }
  if (redirectQuery.trim() === '') throw new TypeError('redirectQuery must not be empty.')
  return { loginPath, redirectQuery }
}

export function getALEFLoginRedirect(
  to: ALEFRouteLocation,
  options: ALEFRouteGuardOptions = {},
): ALEFLoginRedirect {
  const resolved = resolveOptions(options)
  if (!isSafeApplicationPath(to.fullPath, { allowQueryAndHash: true })) {
    throw new TypeError('The protected route fullPath must be an absolute application path.')
  }
  return {
    path: resolved.loginPath,
    query: { [resolved.redirectQuery]: to.fullPath },
  }
}

export function createALEFRouteGuard(
  alef: ALEFContext,
  options: ALEFRouteGuardOptions = {},
): ALEFRouteGuard {
  const resolved = resolveOptions(options)
  return async (to: ALEFRouteLocation) => {
    await alef.initialize()
    if (alef.isAuthenticated.value) return true
    return getALEFLoginRedirect(to, resolved)
  }
}
