import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createALEF, Login, resolveALEFLocale } from '../src/index.js'
import { createClient, profile, tokens } from './helpers.js'

afterEach(() => {
  document.documentElement.lang = ''
  document.documentElement.dir = 'ltr'
})

describe('locale resolution', () => {
  it.each([
    ['en', 'en'],
    ['en-US', 'en'],
    ['ps', 'ps'],
    ['ps-AF', 'ps'],
    ['da', 'da'],
    ['ru-RU', 'ru'],
    ['zh-CN', 'zh-CN'],
    ['zh-Hans', 'zh-CN'],
    ['zh', 'zh-CN'],
    ['fr', 'en'],
    ['zh-TW', 'en'],
    ['', 'en'],
  ] as const)('maps %s to %s', (input, expected) => {
    expect(resolveALEFLocale(input)).toBe(expected)
  })
})

describe('Login language', () => {
  it('uses the host site language when it is supported', async () => {
    document.documentElement.lang = 'ps'
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client: createClient() })] } })
    await flushPromises()
    expect(wrapper.get('button.alef-login__button').text()).toContain('د ALEF ID سره دوام ورکړئ')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('lang')).toBe('ps')
  })

  it('falls back to English when the host language is unsupported', async () => {
    document.documentElement.lang = 'fr'
    const wrapper = mount(Login, { global: { plugins: [createALEF({ client: createClient() })] } })
    await flushPromises()
    expect(wrapper.get('button.alef-login__button').text()).toContain('Continue with ALEF ID')
    expect(wrapper.attributes('dir')).toBe('ltr')
  })

  it('lets the integrating application choose the language', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Login, {
      props: { locale: 'da' },
      global: { plugins: [createALEF({ client: createClient(), locale: 'ru' })] },
    })
    await flushPromises()
    expect(wrapper.get('button.alef-login__button').text()).toContain('ادامه با ALEF ID')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.find('select.alef-login__locale-select').exists()).toBe(false)
  })

  it('lets the user choose a language from the switcher', async () => {
    const alef = createALEF({ client: createClient() })
    const wrapper = mount(Login, { global: { plugins: [alef] } })
    await flushPromises()
    await wrapper.get('select.alef-login__locale-select').setValue('zh-CN')
    expect(alef.locale.value).toBe('zh-CN')
    expect(wrapper.get('button.alef-login__button').text()).toContain('使用 ALEF ID 继续')
    expect(wrapper.emitted('localeChange')).toEqual([['zh-CN']])
  })

  it('translates the signed-in card and keeps RTL for Dari', async () => {
    const client = createClient({
      getTokens: vi.fn().mockResolvedValue(tokens),
      getUserInfo: vi.fn().mockResolvedValue(profile),
    })
    const wrapper = mount(Login, {
      props: { locale: 'da', showLogout: true },
      global: { plugins: [createALEF({ client })] },
    })
    await flushPromises()
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('نمایه ALEF ID')
    expect(wrapper.get('button.alef-login__continue').text()).toBe('ادامه به‌عنوان Alef User')
    expect(wrapper.get('button.alef-login__logout').text()).toBe('خروج')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
  })
})
