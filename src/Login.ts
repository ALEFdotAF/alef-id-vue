import type { AlefProfile, LoginOptions } from '@alefdotaf/id-js'
import {
  computed,
  defineComponent,
  h,
  ref,
  useId,
  type PropType,
} from 'vue'
import {
  ALEF_LOCALE_NATIVE_NAMES,
  ALEF_LOCALES,
  alefMessages,
  formatALEFMessage,
  localeDirection,
  resolveALEFLocale,
  type ALEFLocale,
} from './locale.js'
import { isSafeApplicationPath } from './paths.js'
import { useALEF } from './plugin.js'

function BrandMark() {
  return h('svg', {
    class: 'alef-login__mark',
    viewBox: '0 0 512 512',
    width: 24,
    height: 24,
    'aria-hidden': 'true',
    focusable: 'false',
  }, [
    h('rect', { width: 512, height: 512, rx: 100, fill: '#4CA36C' }),
    h('rect', { x: 288, y: 102, width: 36, height: 310, rx: 18, fill: '#FFFFFF' }),
    h('path', {
      d: 'M306 139 H333 C354 139 368 153 368 177',
      fill: 'none',
      stroke: '#FFFFFF',
      'stroke-width': 36,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
    h('circle', { cx: 209, cy: 361, r: 25, fill: '#E3AB41' }),
  ])
}

function displayName(profile: AlefProfile | null, fallback: string): string {
  if (profile === null) return fallback
  return profile.name?.trim() || profile.preferred_username?.trim() || profile.email?.trim() || profile.sub
}

function secondaryName(profile: AlefProfile | null, name: string): string | null {
  if (profile === null) return null
  const email = profile.email?.trim()
  if (email !== undefined && email !== '' && email !== name) return email
  const username = profile.preferred_username?.trim()
  if (username !== undefined && username !== '' && username !== name) return username
  return null
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (first === undefined) return 'A'
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1] ?? first
  return `${first.slice(0, 1)}${last.slice(0, 1)}`.toUpperCase()
}

export const Login = defineComponent({
  name: 'ALEFLogin',
  inheritAttrs: false,
  props: {
    label: String,
    loadingLabel: String,
    continueLabel: String,
    theme: { type: String as PropType<'light' | 'dark'>, default: 'light' },
    showLogout: { type: Boolean, default: false },
    showLocaleSwitcher: { type: Boolean, default: true },
    locale: String as PropType<ALEFLocale | string>,
    returnTo: String,
    loginHint: String,
    prompt: String as PropType<LoginOptions['prompt']>,
    disabled: { type: Boolean, default: false },
  },
  emits: {
    error: (error: Error) => error instanceof Error,
    continue: (profile: AlefProfile | null) => profile === null || typeof profile === 'object',
    logout: () => true,
    localeChange: (locale: ALEFLocale) => typeof locale === 'string',
  },
  setup(props, { attrs, emit }) {
    const alef = useALEF()
    const submitting = ref(false)
    const loggingOut = ref(false)
    const busy = computed(() => submitting.value || alef.isLoading.value)
    const errorId = `alef-login-error-${useId()}`
    const localeId = `alef-login-locale-${useId()}`
    const locale = computed(() => (
      props.locale === undefined ? alef.locale.value : resolveALEFLocale(props.locale)
    ))
    const messages = computed(() => alefMessages(locale.value))
    const dir = computed(() => localeDirection(locale.value))
    const name = computed(() => displayName(alef.user.value, messages.value.defaultUser))
    const secondary = computed(() => secondaryName(alef.user.value, name.value))

    async function onClick(): Promise<void> {
      if (busy.value || props.disabled) return
      if (props.returnTo !== undefined && !isSafeApplicationPath(props.returnTo, { allowQueryAndHash: true })) {
        const error = new TypeError('returnTo must be an absolute application path.')
        emit('error', error)
        return
      }
      submitting.value = true
      try {
        await alef.login({
          ...(props.returnTo === undefined ? {} : { returnTo: props.returnTo }),
          ...(props.loginHint === undefined ? {} : { loginHint: props.loginHint }),
          ...(props.prompt === undefined ? {} : { prompt: props.prompt }),
        })
      } catch (error: unknown) {
        if (error instanceof Error) emit('error', error)
      } finally {
        submitting.value = false
      }
    }

    async function onLogout(): Promise<void> {
      if (loggingOut.value) return
      loggingOut.value = true
      try {
        await alef.logout()
        emit('logout')
      } catch (error: unknown) {
        if (error instanceof Error) emit('error', error)
      } finally {
        loggingOut.value = false
      }
    }

    function onLocaleChange(event: Event): void {
      const value = (event.target as HTMLSelectElement).value
      const next = resolveALEFLocale(value)
      alef.setLocale(next)
      emit('localeChange', next)
    }

    function renderLocaleSwitcher() {
      if (!props.showLocaleSwitcher || props.locale !== undefined) return null
      return h('label', { class: 'alef-login__locale', for: localeId }, [
        h('span', { class: 'alef-login__locale-label' }, messages.value.language),
        h('select', {
          id: localeId,
          class: 'alef-login__locale-select',
          value: locale.value,
          'aria-label': messages.value.language,
          onChange: onLocaleChange,
        }, ALEF_LOCALES.map((code) => h('option', {
          value: code,
          selected: code === locale.value,
        }, ALEF_LOCALE_NATIVE_NAMES[code]))),
      ])
    }

    function renderError() {
      return alef.error.value === null ? null : h('p', {
        id: errorId,
        class: 'alef-login__error',
        role: 'alert',
      }, alef.error.value.message)
    }

    function renderSignedIn() {
      const profile = alef.user.value
      const avatarSource = typeof profile?.picture === 'string' && profile.picture !== '' ? profile.picture : null
      return h('div', {
        class: ['alef-login', `alef-login--${props.theme}`],
        lang: locale.value,
        dir: dir.value,
      }, [
        h('div', {
          class: 'alef-login__profile',
          role: 'group',
          'aria-label': messages.value.profile,
          'data-alef-signed-in': 'true',
        }, [
          h('span', { class: 'alef-login__identity' }, [
            avatarSource === null
              ? h('span', { class: 'alef-login__avatar', 'aria-hidden': 'true' }, initials(name.value))
              : h('img', { class: 'alef-login__avatar', src: avatarSource, alt: '' }),
            h('span', { class: 'alef-login__details' }, [
              h('span', { class: 'alef-login__name-row' }, [
                h('strong', { class: 'alef-login__name' }, name.value),
                h('span', { class: 'alef-login__badge' }, [h(BrandMark), ' ALEF ID']),
              ]),
              h('span', { class: 'alef-login__meta' }, secondary.value === null ? messages.value.signedIn : `${secondary.value} · ${messages.value.signedIn}`),
            ]),
          ]),
          h('span', { class: 'alef-login__actions' }, [
            h('button', {
              type: 'button',
              class: 'alef-login__continue',
              onClick: () => emit('continue', profile),
            }, props.continueLabel ?? formatALEFMessage(messages.value.continueAs, { name: name.value })),
            props.showLogout
              ? h('button', {
                  type: 'button',
                  class: 'alef-login__logout',
                  disabled: loggingOut.value,
                  onClick: () => { void onLogout() },
                }, messages.value.signOut)
              : null,
          ]),
        ]),
        renderLocaleSwitcher(),
        renderError(),
      ])
    }

    return () => {
      if (alef.isAuthenticated.value) return renderSignedIn()

      return h('div', {
        class: ['alef-login', `alef-login--${props.theme}`],
        lang: locale.value,
        dir: dir.value,
      }, [
        h('button', {
          ...attrs,
          type: 'button',
          class: ['alef-login__button', attrs.class],
          disabled: props.disabled || busy.value,
          'aria-busy': String(busy.value),
          ...(alef.error.value === null ? {} : { 'aria-describedby': errorId }),
          onClick,
        }, [
          h(BrandMark),
          h('span', { class: 'alef-login__label' }, busy.value
            ? (props.loadingLabel ?? messages.value.redirecting)
            : (props.label ?? messages.value.continueWith)),
        ]),
        renderLocaleSwitcher(),
        renderError(),
      ])
    }
  },
})

export const ALEFLogin = Login
