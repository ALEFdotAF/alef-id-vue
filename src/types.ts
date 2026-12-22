import type {
  AlefProfile,
  CallbackResult,
  LoginOptions,
  LogoutOptions,
  PublicAlefIdConfig,
  RequestOptions,
  TokenSet,
} from '@alefdotaf/id-js'
import type { Ref, ShallowRef } from 'vue'
import type { ALEFLocale, ALEFTextDirection } from './locale.js'

export type ALEFPublicClientOptions = PublicAlefIdConfig

export interface ALEFClient {
  login(options?: LoginOptions): Promise<void>
  handleCallback(callbackUrl?: string | URL, options?: RequestOptions): Promise<CallbackResult>
  getTokens(): Promise<TokenSet | undefined>
  getUserInfo(options?: RequestOptions): Promise<AlefProfile>
  refresh(options?: RequestOptions): Promise<TokenSet>
  logout(options?: LogoutOptions): Promise<void>
  clearTokens(): Promise<void>
}

export interface ALEFLocaleOptions {
  locale?: string
}

export interface ALEFClientOptions extends ALEFLocaleOptions {
  client: ALEFClient
  autoFetchProfile?: boolean
}

export type ALEFOptions = (ALEFPublicClientOptions & ALEFLocaleOptions) | ALEFClientOptions

export interface ALEFContext {
  readonly client: ALEFClient
  readonly user: Readonly<ShallowRef<AlefProfile | null>>
  readonly isAuthenticated: Readonly<Ref<boolean>>
  readonly isLoading: Readonly<Ref<boolean>>
  readonly isInitialized: Readonly<Ref<boolean>>
  readonly error: Readonly<ShallowRef<Error | null>>
  readonly locale: Readonly<Ref<ALEFLocale>>
  readonly dir: Readonly<Ref<ALEFTextDirection>>
  initialize(): Promise<void>
  login(options?: LoginOptions): Promise<void>
  handleCallback(callbackUrl?: string | URL, options?: RequestOptions): Promise<CallbackResult>
  fetchProfile(options?: RequestOptions): Promise<AlefProfile>
  refresh(options?: RequestOptions): Promise<TokenSet>
  logout(options?: LogoutOptions): Promise<void>
  setLocale(locale: string): void
}

export interface ALEFRouteLocation {
  fullPath: string
}

export interface ALEFLoginRedirect {
  path: string
  query: Record<string, string>
}

export interface ALEFRouteGuardOptions {
  loginPath?: string
  redirectQuery?: string
}

export type ALEFRouteGuardResult = true | ALEFLoginRedirect
export type ALEFRouteGuard = (to: ALEFRouteLocation) => Promise<ALEFRouteGuardResult>
