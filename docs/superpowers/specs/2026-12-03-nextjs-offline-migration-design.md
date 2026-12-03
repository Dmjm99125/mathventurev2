# Next.js offline migration design

## Goal

Move the frontend build and application shell from Vite to Next.js while retaining TanStack Query and the existing offline classroom and Free Play behavior on the web and Windows Tauri.

## Architecture

Use a Next.js static export with a browser-rendered application shell. Retain Wouter initially to resolve existing URLs, including class IDs created offline and unavailable at build time. Configure the web host and service worker to serve the shell for navigation, including direct loads of unknown classroom URLs. Validate Tauri deep navigation and reload separately; do not assume web host rewrites apply to Tauri. Keep existing route and query-key contracts, provider order, and public API behavior. This approach prioritizes offline compatibility over Next.js server rendering and file-based routing; a later router migration is a separate decision.

Preserve the SQLite/OPFS worker, IndexedDB fallback, native Tauri SQLite adapter, offline credentials and lease, outbox, conflict recovery, and sync behavior. Bundle worker and WASM assets with the new build, retaining cross-origin isolation headers on the web. Keep Tauri's packaged media and native storage path independent of the PWA service worker.

Replace the Vite PWA integration with a reproducible build step that compiles the existing service worker, injects the exported shell and required static assets into its precache, and generates the Free Play media manifest from the actual assets. Preserve media metadata, cache names, staged updates, range requests, and existing installed users' data. Verify service-worker upgrades from the existing deployment; do not clear browser storage or pending work.

## Delivery and verification

Update build, development, Netlify and Tauri configuration, environment-variable handling, and documentation to match the new output. Preserve existing test coverage and all required CI checks. Characterize navigation, provider ordering, offline persistence and outbox behavior before changing their integration. Add meaningful production-build checks for the shell, worker, manifest, SQLite worker/WASM and asset paths.

Run the relevant frontend typecheck, Deno and Vitest suites, production build, and Windows Tauri checks defined by the current workflows. Keep test execution lanes within 110 seconds using deterministic sharding if necessary, without reducing coverage. Verify in a real browser that a previously provisioned classroom survives offline reload, local writes survive restart and synchronize after reconnection, and an offline-created class URL opens. Verify an existing installed PWA upgrades without losing pending work or the downloaded library, and that media download, retry, staged update and video seeking work offline. Verify the Windows bundle offline with native SQLite and packaged media. Record any unavailable environment or manual checks explicitly; do not claim offline parity until verified.

## Risks and limits

Static export does not support arbitrary Next.js dynamic routes at runtime. The client router and navigation fallback are therefore required for existing class URLs. Service-worker cache upgrades, browser isolation headers, worker/WASM bundling, Tauri asset resolution, and origin continuity are migration-critical and must be verified before deployment. The Next.js shell alone does not provide server-side rendering or replace the client-side offline data layer.
