# Changelog

All notable changes to `@alefdotaf/vue-id` are documented here. This project follows Semantic Versioning.

## 0.1.1 - 2026-12-22

### Added

- Login UI translations for English, Pashto, Dari, Russian, and Simplified Chinese, with host-language detection, explicit locale selection, and RTL layout for Pashto and Dari.

### Fixed

- Serialized session operations so initialize, callback, profile fetch, and logout cannot overwrite each other.
- Rejected backslash, encoded protocol-relative, and control-character application paths in the route guard and `Login` `returnTo`.
- Removed OAuth callback parameters from the browser URL after `handleCallback()`.

### Changed

- Redesigned `Login` with the new ALEF logo mark, brand tokens, dark theme and signed-in profile card.

### Added

- `theme`, `continueLabel` and `showLogout` props; `continue` and `logout` events.
- Signed-in profile card with avatar/initials, display name, **Continue as {name}** and optional **Sign out**.

## 0.1.0 - 2026-11-29

### Added

- Independently installable ESM Vue 3 package with complete strict TypeScript declarations and source maps.
- `createALEF()` application plugin, `useALEF()` composable, injection key, and `$alef` component property typing.
- Readonly user, authentication, loading, initialization, and error state backed by `@alefdotaf/id-js` without reactive token storage.
- Login, single-use OAuth callback handling, UserInfo loading, explicit refresh, and logout with local-state cleanup on revocation failure.
- Accessible branded `Login` / `ALEFLogin` component with pending and error announcements, keyboard focus styling, and reduced-motion support.
- Vue Router-compatible `createALEFRouteGuard()` and `getALEFLoginRedirect()` helpers without a mandatory router dependency.
- Vitest and Vue Test Utils coverage for plugin, state, component, guard, error, and public-type behavior.
- Installation, source-checkout, upgrade, security, and callback usage instructions.

### Verification boundary

- Live integration was not run. No live success is claimed.
