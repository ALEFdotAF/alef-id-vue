import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createALEF, Login } from '../src/index.js'
import { createClient, profile, tokens } from './helpers.js'

describe('Login', () => {
  it('renders an accessible branded native button', async () => {
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client: createClient() })] } })
    await flushPromises()
    const button = wrapper.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-busy')).toBe('false')
    expect(button.text()).toContain('Continue with ALEF ID')
    expect(button.classes()).toContain('alef-login__button')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('svg').attributes('focusable')).toBe('false')
  })

  it('starts login with component options', async () => {
    const client = createClient()
    const wrapper = mount(Login, {
      props: { returnTo: '/account', prompt: 'consent', loginHint: 'user@example.com' },
      global: { plugins: [createALEF({ client })] },
    })
    await flushPromises()
    await wrapper.get('button').trigger('click')
    expect(client.login).toHaveBeenCalledWith({
      returnTo: '/account',
      prompt: 'consent',
      loginHint: 'user@example.com',
    })
  })

  it('disables the button and announces progress while navigation is pending', async () => {
    let resolveLogin: (() => void) | undefined
    const pending = new Promise<void>((resolve) => { resolveLogin = resolve })
    const client = createClient({ login: vi.fn().mockReturnValue(pending) })
    const wrapper = mount(Login, {
      props: { loadingLabel: 'Opening ALEF ID' },
      global: { plugins: [createALEF({ client })] },
    })
    const click = wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('button').attributes('aria-busy')).toBe('true'))
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Opening ALEF ID')
    resolveLogin?.()
    await click
    await flushPromises()
    expect(wrapper.get('button').attributes('aria-busy')).toBe('false')
  })

  it('supports a custom accessible label and disabled state', async () => {
    const wrapper = mount(Login, {
      props: { label: 'Sign in with ALEF', disabled: true },
      global: { plugins: [createALEF({ client: createClient() })] },
    })
    await flushPromises()
    expect(wrapper.get('button').text()).toContain('Sign in with ALEF')
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('emits and announces login errors without exposing provider payloads', async () => {
    const failure = new Error('Unable to start ALEF ID sign-in.')
    const client = createClient({ login: vi.fn().mockRejectedValue(failure) })
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client })] } })
    await flushPromises()
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('error')).toEqual([[failure]]))
    const alert = wrapper.get('[role="alert"]')
    expect(alert.text()).toBe(failure.message)
    expect(wrapper.get('button').attributes('aria-describedby')).toBe(alert.attributes('id'))
  })

  it('shows the ALEF ID profile and continue action when already signed in', async () => {
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      getUserInfo: vi.fn().mockResolvedValue(profile),
    })
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client })] } })
    await flushPromises()
    const card = wrapper.get('[role="group"]')
    expect(card.attributes('aria-label')).toBe('ALEF ID profile')
    expect(card.text()).toContain('Alef User')
    expect(card.text()).toContain('user@example.com')
    expect(card.text()).toContain('Signed in with ALEF ID')
    expect(wrapper.find('button.alef-login__button').exists()).toBe(false)
    expect(wrapper.get('.alef-login__avatar').text()).toBe('AU')
    await wrapper.get('button.alef-login__continue').trigger('click')
    expect(wrapper.emitted('continue')).toEqual([[profile]])
  })

  it('offers sign out in the signed-in card when requested', async () => {
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      getUserInfo: vi.fn().mockResolvedValue(profile),
    })
    const wrapper = mount(Login, {
      props: { showLogout: true },
      global: { plugins: [createALEF({ client })] },
    })
    await flushPromises()
    await wrapper.get('button.alef-login__logout').trigger('click')
    await flushPromises()
    expect(client.logout).toHaveBeenCalledOnce()
    expect(wrapper.emitted('logout')).toHaveLength(1)
  })

  it('uses a custom continue label in the signed-in card', async () => {
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      getUserInfo: vi.fn().mockResolvedValue({ ...profile, picture: 'https://example.com/avatar.png' }),
    })
    const wrapper = mount(Login, {
      props: { continueLabel: 'Enter dashboard', theme: 'dark' },
      global: { plugins: [createALEF({ client })] },
    })
    await flushPromises()
    expect(wrapper.get('button.alef-login__continue').text()).toBe('Enter dashboard')
    expect(wrapper.get('.alef-login__avatar').element.tagName).toBe('IMG')
    expect(wrapper.classes()).toContain('alef-login--dark')
  })

  it('rejects an unsafe returnTo value before starting login', async () => {
    const client = createClient()
    const wrapper = mount(Login, {
      props: { returnTo: '//outside.example.com' },
      global: { plugins: [createALEF({ client })] },
    })
    await flushPromises()
    await wrapper.get('button.alef-login__button').trigger('click')
    expect(client.login).not.toHaveBeenCalled()
    expect(wrapper.emitted('error')?.[0]?.[0]).toBeInstanceOf(TypeError)
  })

  it('renders profile names as text rather than HTML', async () => {
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      getUserInfo: vi.fn().mockResolvedValue({ ...profile, name: '<img src=x onerror=alert(1)>' }),
    })
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client })] } })
    await flushPromises()
    expect(wrapper.get('.alef-login__name').text()).toBe('<img src=x onerror=alert(1)>')
    expect(wrapper.find('img[src="x"]').exists()).toBe(false)
  })
})
