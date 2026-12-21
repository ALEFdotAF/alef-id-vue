import { AlefIdError } from '@alefdotaf/id-js'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createALEF, useALEF, type ALEFClient } from '../src/index.js'
import { callbackResult, createClient, profile, tokens } from './helpers.js'

function mountContext(client = createClient()) {
  const alef = createALEF({ client })
  let injected: ReturnType<typeof useALEF> | undefined
  const Consumer = defineComponent({
    setup() {
      injected = useALEF()
      return () => null
    },
  })
  mount(Consumer, { global: { plugins: [alef] } })
  if (injected === undefined) throw new Error('ALEF context was not injected')
  return { alef, client, injected }
}

describe('Vue plugin and useALEF', () => {
  it('provides one context through injection and globalProperties', async () => {
    const { alef, injected } = mountContext()
    await alef.initialize()
    expect(injected).toBe(alef)
    expect(alef.isInitialized.value).toBe(true)
    expect(alef.isAuthenticated.value).toBe(false)
  })

  it('throws a clear error when the plugin is missing', () => {
    const Consumer = defineComponent({ setup: () => useALEF() })
    expect(() => mount(Consumer)).toThrow('createALEF')
  })

  it('restores authentication and profile from an existing token set', async () => {
    const client = createClient({ getTokens: vi.fn().mockResolvedValue(tokens) })
    const { alef } = mountContext(client)
    await alef.initialize()
    expect(alef.isAuthenticated.value).toBe(true)
    expect(alef.user.value).toEqual(profile)
    expect(client.getUserInfo).toHaveBeenCalledOnce()
  })

  it('can initialize authentication without fetching a profile', async () => {
    const client = createClient({ getTokens: vi.fn().mockResolvedValue(tokens) })
    const alef = createALEF({ client, autoFetchProfile: false })
    await alef.initialize()
    expect(alef.isAuthenticated.value).toBe(true)
    expect(alef.user.value).toBeNull()
    expect(client.getUserInfo).not.toHaveBeenCalled()
  })

  it('shares concurrent initialization work', async () => {
    const { alef, client } = mountContext()
    await Promise.all([alef.initialize(), alef.initialize()])
    expect(client.getTokens).toHaveBeenCalledOnce()
  })

  it('delegates login options and clears an earlier error', async () => {
    const client = createClient({
      login: vi.fn<ALEFClient['login']>()
        .mockRejectedValueOnce(new Error('login failed'))
        .mockResolvedValueOnce(undefined),
    })
    const { alef } = mountContext(client)
    await expect(alef.login()).rejects.toThrow('login failed')
    expect(alef.error.value).toBeInstanceOf(Error)
    await alef.login({ returnTo: '/settings', prompt: 'login' })
    expect(client.login).toHaveBeenLastCalledWith({ returnTo: '/settings', prompt: 'login' })
    expect(alef.error.value).toBeNull()
  })

  it('handles the OAuth callback and loads the authenticated profile', async () => {
    const { alef, client } = mountContext()
    const result = await alef.handleCallback('https://app.example.com/callback?code=code&state=state', {
      signal: new AbortController().signal,
    })
    expect(result).toBe(callbackResult)
    expect(client.handleCallback).toHaveBeenCalledWith(
      'https://app.example.com/callback?code=code&state=state',
      { signal: expect.any(AbortSignal) },
    )
    expect(alef.isAuthenticated.value).toBe(true)
    expect(alef.user.value).toEqual(profile)
  })

  it('keeps verified authentication when profile loading fails after callback', async () => {
    const failure = new AlefIdError('userinfo_failed', 'UserInfo request failed.')
    const client = createClient({ getUserInfo: vi.fn().mockRejectedValue(failure) })
    const { alef } = mountContext(client)
    await expect(alef.handleCallback()).rejects.toBe(failure)
    expect(alef.isAuthenticated.value).toBe(true)
    expect(alef.user.value).toBeNull()
    expect(alef.error.value).toBe(failure)
  })

  it('fetches and replaces profile state immutably', async () => {
    const updated = { ...profile, name: 'Updated User' }
    const client = createClient({
      getUserInfo: vi.fn().mockResolvedValueOnce(profile).mockResolvedValueOnce(updated),
    })
    const { alef } = mountContext(client)
    const first = await alef.fetchProfile()
    await nextTick()
    const second = await alef.fetchProfile()
    expect(first).toBe(profile)
    expect(second).toBe(updated)
    expect(alef.user.value).toEqual(updated)
    expect(alef.user.value).not.toBe(first)
  })

  it('refreshes tokens without exposing them as reactive state', async () => {
    const { alef, client } = mountContext()
    await expect(alef.refresh()).resolves.toBe(tokens)
    expect(client.refresh).toHaveBeenCalledOnce()
    expect(alef).not.toHaveProperty('tokens')
  })

  it('logs out and clears all local user state', async () => {
    const client = createClient({ getTokens: vi.fn().mockResolvedValue(tokens) })
    const { alef } = mountContext(client)
    await alef.initialize()
    await alef.logout({ revoke: false })
    expect(client.logout).toHaveBeenCalledWith({ revoke: false })
    expect(alef.user.value).toBeNull()
    expect(alef.isAuthenticated.value).toBe(false)
    expect(alef.error.value).toBeNull()
  })

  it('clears local state even when remote revocation fails', async () => {
    const failure = new AlefIdError('logout_failed', 'Local logout completed, but remote token revocation failed.')
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      logout: vi.fn().mockRejectedValue(failure),
    })
    const { alef } = mountContext(client)
    await alef.initialize()
    await expect(alef.logout()).rejects.toBe(failure)
    expect(alef.user.value).toBeNull()
    expect(alef.isAuthenticated.value).toBe(false)
    expect(alef.error.value).toBe(failure)
  })

  it('normalizes non-Error failures without leaking arbitrary values', async () => {
    const client = createClient({ login: vi.fn().mockRejectedValue('sensitive provider response') })
    const { alef } = mountContext(client)
    await expect(alef.login()).rejects.toThrow('ALEF ID operation failed.')
    expect(alef.error.value?.message).toBe('ALEF ID operation failed.')
    expect(alef.error.value?.message).not.toContain('sensitive')
  })

  it('creates a real core client from public configuration', () => {
    const alef = createALEF({
      issuer: 'https://identity.example.com',
      clientId: 'vue-public-client',
      redirectUri: 'https://app.example.com/callback',
      fetch: vi.fn(),
    })
    expect(alef.client).toBeDefined()
    expect(alef.isAuthenticated.value).toBe(false)
  })
})
