# ALEF ID Vue SDK — `@alefdotaf/vue-id` (0.1.0)

**Package:** `@alefdotaf/vue-id` · **Version:** `0.1.0` · **Runtime:** Vue 3.5+; Node.js 20.19+ for tooling · **License:** MIT

> **Status:** Local source and unit-test deliverable. Live ALEF ID interoperability, OIDC certification, and public package-registry publication are not claimed; see the verification and live-integration sections below.

## Package details

| Field | Value |
| --- | --- |
| Package | `@alefdotaf/vue-id` |
| Version | `0.1.0` |
| Runtime | Vue 3.5+; Node.js 20.19+ for tooling |
| Product | ALEF ID OAuth 2.0 / OpenID Connect |
| Repository | `https://github.com/ALEFdotAF/alef-id-vue` |
| Brand and login elements | [`BRAND.md`](https://github.com/ALEFdotAF/alef-id-vue/blob/main/BRAND.md) |
| License | MIT |

## Contents

- [Installation](#installation)
- [Application setup](#application-setup)
- [Language](#language)
- [Login component](#login-component)
- [Signed-in profile state](#signed-in-profile-state)
- [Callback and reactive state](#callback-and-reactive-state)
- [Route protection](#route-protection)
- [Logout](#logout)
- [Security and storage](#security-and-storage)
- [Upgrading](#upgrading)
- [Development and verification](#development-and-verification)
- [Live integration status](#live-integration-status)
- [License](#license)

## Installation

From npm, after the ALEF packages are published:

```sh
npm install @alefdotaf/vue-id@0.1.0 @alefdotaf/id-js@^0.1.0 vue@^3.5.0
```

Vue is a peer dependency. `@alefdotaf/id-js` is a runtime dependency and supplies PKCE, callback validation, ID-token verification, token storage, UserInfo, refresh, revocation, and logout.

For a source checkout where `@alefdotaf/id-js` is not yet published, pack both packages and install both tarballs together in the consumer:

```sh
npm install vue@^3.5.0 /absolute/path/alef-id-js-0.1.0.tgz /absolute/path/alef-vue-id-0.1.0.tgz
```

Installing only the Vue tarball cannot resolve an unpublished core package from npm.

## Application setup

Register the exact callback URL with ALEF ID before starting a login. Import the stylesheet once if using the included `Login` component.

```ts
// main.ts
import { createApp } from 'vue'
import { createALEF } from '@alefdotaf/vue-id'
import '@alefdotaf/vue-id/style.css'
import App from './App.vue'

const alef = createALEF({
  issuer: 'https://id.api.alef.af',
  clientId: 'your-public-client-id',
  redirectUri: 'https://alef.af/oauth/callback',
  scopes: ['openid', 'profile', 'email', 'offline_access'],
})

const app = createApp(App)
app.use(alef)
app.mount('#app')
```

Installation begins one idempotent `initialize()` call. It restores authentication from the core token store and, by default, fetches UserInfo when tokens exist. Await `alef.initialize()` when application startup must wait for restoration. Initialization failures are retained in `error` and reject direct calls to `initialize()`.

To use an existing core client or disable automatic UserInfo loading:

```ts
import { AlefIdClient } from '@alefdotaf/id-js'
import { createALEF } from '@alefdotaf/vue-id'

const client = new AlefIdClient({
  issuer: 'https://id.api.alef.af',
  clientId: 'your-public-client-id',
  redirectUri: 'https://alef.af/oauth/callback',
})

const alef = createALEF({ client, autoFetchProfile: false })
```

## Language

The `Login` component supports the same five languages as the ALEF frontend: English (`en`), Pashto (`ps`), Dari (`da`), Russian (`ru`), and Simplified Chinese (`zh-CN`). Pashto and Dari render right-to-left.

If the host page `lang` is one of those five, the component uses that language. Regional tags such as `ps-AF` and `zh-Hans` map to the matching supported language. Any other host language falls back to English.

The integrating application can set a language explicitly:

```ts
const alef = createALEF({
  issuer: 'https://id.api.alef.af',
  clientId: 'your-public-client-id',
  redirectUri: 'https://alef.af/oauth/callback',
  locale: 'ps',
})
```

```vue
<Login locale="da" />
```

Users can also choose a language from the control on `Login`. Call `alef.setLocale('ru')` to change it from application code. Hide the control with `show-locale-switcher="false"` when the host site already provides a language picker. An explicit `locale` prop on `Login` overrides the plugin language for that component and hides the switcher.

## Login component

```vue
<script setup lang="ts">
import { Login } from '@alefdotaf/vue-id'

function onLoginError(error: Error) {
  // Show a safe application message; do not log callback codes or tokens.
  console.error(error.message)
}
</script>

<template>
  <Login
    return-to="/dashboard"
    loading-label="Opening ALEF ID"
    @error="onLoginError"
  />
</template>
```

`Login` (also exported as `ALEFLogin`) renders a native `type="button"` with an ALEF mark, a visible label, `aria-busy`, disabled/pending handling, a keyboard-visible focus style, a minimum 44-pixel target, and reduced-motion support. Login errors are emitted and rendered in a linked `role="alert"` element. The stylesheet is optional, but without it the application must supply its own branding and accessibility styles.

Props:

| Prop | Type | Default |
| --- | --- | --- |
| `label` | `string` | `Continue with ALEF ID` |
| `loadingLabel` | `string` | `Redirecting to ALEF ID…` |
| `returnTo` | `string` | none |
| `loginHint` | `string` | none |
| `prompt` | `'none' \| 'login' \| 'consent' \| 'select_account'` | none |
| `disabled` | `boolean` | `false` |
| `locale` | `'en' \| 'ps' \| 'da' \| 'ru' \| 'zh-CN'` | plugin / host language |
| `showLocaleSwitcher` | `boolean` | `true` |

The browser navigates to ALEF ID after discovery and PKCE transaction creation. A resolved `login()` call does not mean the user has authenticated; only a successfully validated callback establishes local authentication.

## Signed-in profile state

`Login` (alias `ALEFLogin`) reads the plugin's reactive session state. When `isAuthenticated` is true it renders a profile card (`role="group"`, accessible name **ALEF ID profile**) with the new ALEF logo mark, an **ALEF ID** badge, avatar (`picture`) or initials, the display name (`name` → `preferred_username` → `email` → `sub`), the email/username line and **Signed in with ALEF ID**, plus a **Continue as {name}** button and an optional **Sign out** button.

```vue
<template>
  <Login
    theme="light"
    show-logout
    @continue="(profile) => router.push(profile ? '/dashboard' : '/login')"
    @logout="onLoggedOut"
    @error="onError"
  />
</template>
```

Additional props and events:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `theme` | `'light' \| 'dark'` | `'light'` | Adds `alef-login--light` / `alef-login--dark`. |
| `continueLabel` | `string` | `Continue as {name}` | Overrides the signed-in continue label. |
| `showLogout` | `boolean` | `false` | Shows **Sign out** and calls `logout()`. |

| Event | Payload | Description |
| --- | --- | --- |
| `continue` | `AlefProfile \| null` | The signed-in user chose **Continue as {name}**. |
| `logout` | — | Logout completed. |
| `error` | `Error` | Login or logout failed. |
| `localeChange` | `ALEFLocale` | The user chose a language from the `Login` control. |

The updated stylesheet includes the new brand tokens, profile card, avatar, continue/logout buttons, dark theme, gold focus ring and reduced-motion handling.

## Callback and reactive state

Handle the exact registered callback route once:

```ts
import { useALEF } from '@alefdotaf/vue-id'

const { handleCallback, user, isAuthenticated, isLoading, error } = useALEF()

const result = await handleCallback()
// handleCallback() removes code, state, and error parameters from the current browser URL.
// Allowlist application destinations. Never navigate to an arbitrary returnTo value.
if (result.returnTo === '/dashboard') {
  // router.replace('/dashboard')
}
```

`handleCallback()` delegates state, single-use transaction, redirect, PKCE, token, and ID-token checks to `@alefdotaf/id-js`. It marks the session authenticated after callback validation and then loads UserInfo by default. If UserInfo fails, verified token authentication remains true, the error is exposed, and the application can retry `fetchProfile()`.

Available state and operations from `useALEF()` or the object returned by `createALEF()`:

| API | Type / behavior |
| --- | --- |
| `user` | Readonly shallow ref containing `AlefProfile \| null`. |
| `isAuthenticated` | Readonly boolean ref based on local validated tokens. |
| `isLoading` | Readonly boolean ref for any active SDK operation. |
| `isInitialized` | Readonly boolean ref; becomes true even if initialization rejects. |
| `error` | Readonly shallow ref containing the latest `Error \| null`; cleared when another operation starts. |
| `client` | The underlying structural `ALEFClient`, for advanced core operations. |
| `initialize()` | Idempotently restores local tokens and optionally UserInfo. |
| `login(options?)` | Starts Authorization Code + S256 PKCE navigation. |
| `handleCallback(url?, options?)` | Validates the callback, stores tokens, and updates state. |
| `fetchProfile(options?)` | Fetches and replaces `user`, then marks the session authenticated. |
| `refresh(options?)` | Performs explicit core token refresh without exposing tokens in reactive state. |
| `logout(options?)` | Revokes when possible and always clears local Vue user/session state. |
| `locale` | Readonly supported UI language. |
| `dir` | Readonly `ltr` or `rtl` for the current language. |
| `setLocale(locale)` | Sets an explicit UI language. Unsupported values fall back to English. |

Request options support `AbortSignal`. Operation errors reject the returned promise and update `error`. Non-`Error` rejection values are replaced with a generic error message so arbitrary provider payloads are not copied into the UI.

## Route protection

The guard has no runtime dependency on `vue-router`; its parameter and return shape are compatible with Vue Router 4 navigation guards.

```ts
import { createRouter, createWebHistory } from 'vue-router'
import { createALEFRouteGuard } from '@alefdotaf/vue-id'

const requireALEF = createALEFRouteGuard(alef)
const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach(async (to) => {
  if (to.meta.requiresALEF !== true) return true
  return requireALEF(to)
})
```

Anonymous users receive `{ path: '/login', query: { redirect: to.fullPath } }`. Authenticated users receive `true`. Initialization failures reject instead of allowing the protected route. Customize the redirect with `{ loginPath: '/sign-in', redirectQuery: 'returnTo' }`. Only absolute application paths beginning with one `/` are accepted. Paths that use a second slash, a backslash, encoded protocol-relative values, or control characters are rejected.

For custom guard logic, `getALEFLoginRedirect(to, options?)` returns the same redirect object. A navigation guard is only a UI control; APIs and backend resources must independently authorize every request.

## Logout

```ts
const { logout } = useALEF()
await logout()                  // Revoke refresh/access token when possible.
await logout({ revoke: false }) // Local-only logout.
```

Local Vue state is cleared even if remote revocation fails; the rejection remains available to the caller and in `error`. As in the core SDK, this logout does not put an ID token in an end-session URL and therefore does **not** clear the central ALEF SSO cookie.

## Security and storage

- Only `PublicAlefIdConfig` is accepted for direct configuration. Never put a confidential client secret in Vue source or environment variables exposed by a bundler.
- Tokens stay in the core client's `MemoryTokenStore` by default. They are not added to Vue state and disappear on browser reload.
- OAuth transactions use browser `sessionStorage`; tokens are not written to local storage, session storage, cookies, or IndexedDB by this package.
- Allowlist `returnTo` values before navigating. Do not treat them as authorization decisions. `Login` accepts only absolute application paths for `returnTo`.
- `handleCallback()` strips authorization `code`, `state`, and error parameters from the current browser URL after the callback is processed.
- Do not log tokens, authorization codes, client secrets, or untrusted callback data.
- For SSR, create a separate plugin/client per request and provide browser navigation explicitly where needed. This release primarily targets browser public clients.

## Upgrading

For a published release:

```sh
npm install @alefdotaf/vue-id@latest @alefdotaf/id-js@latest
```

Review both packages' changelogs before upgrading, run application callback/logout tests, and keep Vue within the declared peer range. The initial `0.1.0` release has no earlier migration steps. Do not downgrade the core package below the range required by the installed Vue SDK.

For a local source upgrade, rebuild and repack `@alefdotaf/id-js` and `@alefdotaf/vue-id`, remove the old consumer installation, and clean-install both new tarballs together.

## Development and verification

This package intentionally uses package-local dependencies rather than root workspaces. With npm 10.9.2, the local core install uses `legacy-peer-deps` to work around an npm peer-tree resolution failure:

```sh
cd alef-id-vue
npm install --workspaces=false --legacy-peer-deps --no-save ../id-js
npm test
npm run typecheck
npm run test:coverage
npm run build
npm pack
```

Tests use Vitest, Vue Test Utils, and jsdom with a mocked structural core client. They verify plugin injection, restoration, callback/profile state, error and logout behavior, accessible component interaction, route decisions, and public TypeScript types. They do not contact ALEF ID.

## Live integration status

**Live integration: NOT RUN.** No live interoperability, production deployment, or OIDC certification success is claimed. Unit tests and packed consumer checks are not substitutes for a live end-to-end run.

## License

MIT
