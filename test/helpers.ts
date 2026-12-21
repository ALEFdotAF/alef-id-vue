import type {
  AlefProfile,
  CallbackResult,
  TokenSet,
} from '@alefdotaf/id-js'
import { vi } from 'vitest'
import type { ALEFClient } from '../src/index.js'

export const profile: AlefProfile = {
  sub: 'user-123',
  name: 'Alef User',
  email: 'user@example.com',
}

export const tokens: TokenSet = {
  accessToken: 'test-access-token',
  tokenType: 'Bearer',
  expiresIn: 900,
  expiresAt: Date.now() + 900_000,
  scope: ['openid', 'profile', 'email'],
}

export const callbackResult: CallbackResult = {
  tokens,
  idTokenClaims: {
    iss: 'https://identity.example.com',
    sub: profile.sub,
    aud: 'vue-public-client',
    exp: Math.floor(Date.now() / 1000) + 900,
    iat: Math.floor(Date.now() / 1000),
    nonce: 'test-nonce',
  },
  returnTo: '/dashboard',
}

export function createClient(overrides: Partial<ALEFClient> = {}): ALEFClient {
  return {
    login: vi.fn<ALEFClient['login']>().mockResolvedValue(undefined),
    handleCallback: vi.fn<ALEFClient['handleCallback']>().mockResolvedValue(callbackResult),
    getTokens: vi.fn<ALEFClient['getTokens']>().mockResolvedValue(undefined),
    getUserInfo: vi.fn<ALEFClient['getUserInfo']>().mockResolvedValue(profile),
    refresh: vi.fn<ALEFClient['refresh']>().mockResolvedValue(tokens),
    logout: vi.fn<ALEFClient['logout']>().mockResolvedValue(undefined),
    clearTokens: vi.fn<ALEFClient['clearTokens']>().mockResolvedValue(undefined),
    ...overrides,
  }
}
