import { describe, expect, it, vi } from 'vitest'
import { createALEF, createALEFRouteGuard, getALEFLoginRedirect } from '../src/index.js'
import { createClient, tokens } from './helpers.js'

describe('route protection', () => {
  it('redirects anonymous users to login with their internal destination', async () => {
    const guard = createALEFRouteGuard(createALEF({ client: createClient() }))
    await expect(guard({ fullPath: '/billing?tab=invoices' })).resolves.toEqual({
      path: '/login',
      query: { redirect: '/billing?tab=invoices' },
    })
  })

  it('allows authenticated routes after initialization', async () => {
    const client = createClient({ getTokens: vi.fn().mockResolvedValue(tokens) })
    const guard = createALEFRouteGuard(createALEF({ client }))
    await expect(guard({ fullPath: '/account' })).resolves.toBe(true)
  })

  it('supports custom login paths and redirect query names', async () => {
    const guard = createALEFRouteGuard(createALEF({ client: createClient() }), {
      loginPath: '/sign-in',
      redirectQuery: 'returnTo',
    })
    await expect(guard({ fullPath: '/private' })).resolves.toEqual({
      path: '/sign-in',
      query: { returnTo: '/private' },
    })
  })

  it('fails closed when session initialization fails', async () => {
    const client = createClient({ getTokens: vi.fn().mockRejectedValue(new Error('storage unavailable')) })
    const guard = createALEFRouteGuard(createALEF({ client }))
    await expect(guard({ fullPath: '/private' })).rejects.toThrow('storage unavailable')
  })

  it('provides the redirect helper for custom guards', () => {
    expect(getALEFLoginRedirect({ fullPath: '/orders' })).toEqual({
      path: '/login',
      query: { redirect: '/orders' },
    })
  })

  it.each([
    '',
    'orders',
    '//outside.example.com',
    '/\\outside.example.com',
    '/%2f%2foutside.example.com',
    '/login?next=https://outside.example.com',
    '/login#outside',
  ])('rejects unsafe login path %s', (loginPath) => {
    expect(() => createALEFRouteGuard(createALEF({ client: createClient() }), { loginPath }))
      .toThrow('loginPath must be an absolute application path')
  })

  it.each([
    '//outside.example.com/phish',
    '/\\outside.example.com',
    '/%2f%2foutside.example.com',
    '/orders\u0000',
  ])('rejects unsafe protected path %s', (fullPath) => {
    expect(() => getALEFLoginRedirect({ fullPath }))
      .toThrow('The protected route fullPath must be an absolute application path')
  })

  it('rejects an empty redirect query name', () => {
    expect(() => getALEFLoginRedirect({ fullPath: '/private' }, { redirectQuery: '' }))
      .toThrow('redirectQuery must not be empty')
  })
})
