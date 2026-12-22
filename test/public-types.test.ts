import { describe, expectTypeOf, it } from 'vitest'
import type { Ref, ShallowRef } from 'vue'
import type { AlefProfile } from '@alefdotaf/id-js'
import { createALEF, Login } from '../src/index.js'
import type { ALEFContext, ALEFPublicClientOptions } from '../src/index.js'
import { createClient } from './helpers.js'

describe('public TypeScript API', () => {
  it('exposes readonly user and session state', () => {
    const alef = createALEF({ client: createClient() })
    expectTypeOf(alef).toMatchTypeOf<ALEFContext>()
    expectTypeOf(alef.user).toEqualTypeOf<Readonly<ShallowRef<AlefProfile | null>>>()
    expectTypeOf(alef.isAuthenticated).toEqualTypeOf<Readonly<Ref<boolean>>>()
    expectTypeOf(alef.locale.value).toEqualTypeOf<'en' | 'ps' | 'da' | 'ru' | 'zh-CN'>()
    expectTypeOf(Login).not.toBeAny()
  })

  it('accepts public browser configuration only', () => {
    expectTypeOf<ALEFPublicClientOptions['clientType']>().toEqualTypeOf<'public' | undefined>()
    const options = {
      issuer: 'https://identity.example.com',
      clientId: 'public-client',
      redirectUri: 'https://app.example.com/callback',
      clientType: 'public',
    } satisfies ALEFPublicClientOptions
    expectTypeOf<ALEFPublicClientOptions['clientSecret']>().toEqualTypeOf<undefined>()
    // @ts-expect-error Public browser clients must not contain a client secret.
    const invalidOptions: ALEFPublicClientOptions = { ...options, clientSecret: 'not-allowed' }
    expectTypeOf(invalidOptions).toMatchTypeOf<ALEFPublicClientOptions>()
  })
})
