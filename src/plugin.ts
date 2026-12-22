import { AlefIdClient } from '@alefdotaf/id-js'
import type {
  AlefProfile,
  CallbackResult,
  LoginOptions,
  LogoutOptions,
  RequestOptions,
  TokenSet,
} from '@alefdotaf/id-js'
import {
  computed,
  inject,
  readonly,
  ref,
  shallowRef,
  type App,
  type InjectionKey,
} from 'vue'
import { stripOAuthCallbackParams } from './callback-url.js'
import {
  localeDirection,
  readHostLocale,
  resolveALEFLocale,
  type ALEFLocale,
} from './locale.js'
import type {
  ALEFClient,
  ALEFClientOptions,
  ALEFContext,
  ALEFOptions,
} from './types.js'

export interface ALEFPlugin extends ALEFContext {
  install(app: App): void
}

export const ALEFInjectionKey: InjectionKey<ALEFContext> = Symbol('@alefdotaf/vue-id')

function normalizeError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('ALEF ID operation failed.', { cause: value })
}

function isClientOptions(options: ALEFOptions): options is ALEFClientOptions {
  return 'client' in options
}

function observeHostLocale(onChange: () => void): void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
}

function createContext(
  client: ALEFClient,
  autoFetchProfile: boolean,
  initialLocale: string | undefined,
): ALEFContext {
  const user = shallowRef<AlefProfile | null>(null)
  const isAuthenticated = ref(false)
  const isLoading = ref(false)
  const isInitialized = ref(false)
  const error = shallowRef<Error | null>(null)
  const explicitLocale = ref<ALEFLocale | undefined>(
    initialLocale === undefined ? undefined : resolveALEFLocale(initialLocale),
  )
  const hostLocale = ref<ALEFLocale>(readHostLocale())
  const locale = computed(() => explicitLocale.value ?? hostLocale.value)
  const dir = computed(() => localeDirection(locale.value))
  let initialization: Promise<void> | undefined
  let pendingOperations = 0
  let queue: Promise<void> = Promise.resolve()

  observeHostLocale(() => {
    hostLocale.value = readHostLocale()
  })

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = queue.then(operation, operation)
    queue = result.then(() => undefined, () => undefined)
    return result
  }

  async function run<T>(operation: () => Promise<T>): Promise<T> {
    pendingOperations += 1
    isLoading.value = true
    error.value = null
    try {
      return await operation()
    } catch (value: unknown) {
      const normalized = normalizeError(value)
      error.value = normalized
      throw normalized
    } finally {
      pendingOperations -= 1
      isLoading.value = pendingOperations > 0
    }
  }

  function clearLocalState(): void {
    user.value = null
    isAuthenticated.value = false
  }

  async function initialize(): Promise<void> {
    initialization ??= enqueue(async () => {
      try {
        await run(async () => {
          const tokens = await client.getTokens()
          isAuthenticated.value = tokens !== undefined
          if (tokens !== undefined && autoFetchProfile) {
            user.value = await client.getUserInfo()
          }
        })
      } finally {
        isInitialized.value = true
      }
    })
    return initialization
  }

  async function login(options: LoginOptions = {}): Promise<void> {
    await run(() => client.login(options))
  }

  async function handleCallback(
    callbackUrl?: string | URL,
    options: RequestOptions = {},
  ): Promise<CallbackResult> {
    return enqueue(() => run(async () => {
      try {
        const result = await client.handleCallback(callbackUrl, options)
        isAuthenticated.value = true
        if (autoFetchProfile) user.value = await client.getUserInfo(options)
        return result
      } finally {
        stripOAuthCallbackParams(callbackUrl)
      }
    }))
  }

  async function fetchProfile(options: RequestOptions = {}): Promise<AlefProfile> {
    return enqueue(() => run(async () => {
      const profile = await client.getUserInfo(options)
      user.value = profile
      isAuthenticated.value = true
      return profile
    }))
  }

  async function refresh(options: RequestOptions = {}): Promise<TokenSet> {
    return enqueue(() => run(async () => {
      const tokens = await client.refresh(options)
      isAuthenticated.value = true
      return tokens
    }))
  }

  async function logout(options: LogoutOptions = {}): Promise<void> {
    await enqueue(() => run(async () => {
      try {
        await client.logout(options)
      } finally {
        clearLocalState()
      }
    }))
  }

  function setLocale(next: string): void {
    explicitLocale.value = resolveALEFLocale(next)
  }

  return {
    client,
    user: readonly(user),
    isAuthenticated: readonly(isAuthenticated),
    isLoading: readonly(isLoading),
    isInitialized: readonly(isInitialized),
    error: readonly(error),
    locale: readonly(locale),
    dir: readonly(dir),
    initialize,
    login,
    handleCallback,
    fetchProfile,
    refresh,
    logout,
    setLocale,
  }
}

export function createALEF(options: ALEFOptions): ALEFPlugin {
  const autoFetchProfile = isClientOptions(options) ? options.autoFetchProfile !== false : true
  const client = isClientOptions(options) ? options.client : new AlefIdClient(options)
  const context = createContext(client, autoFetchProfile, options.locale)
  const alef: ALEFPlugin = {
    ...context,
    install(app: App): void {
      app.provide(ALEFInjectionKey, alef)
      app.config.globalProperties.$alef = alef
      void alef.initialize().catch(() => undefined)
    },
  }
  return alef
}

export function useALEF(): ALEFContext {
  const alef = inject(ALEFInjectionKey, undefined)
  if (alef === undefined) {
    throw new Error('ALEF ID is not installed. Add app.use(createALEF(...)) before calling useALEF().')
  }
  return alef
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $alef: ALEFContext
  }
}
