# MathVenture frontend architecture

The frontend remains a feature-oriented modular monolith. This refactor changes ownership and dependency direction only; it does not intentionally change UI, UX, routes, persistence behavior, offline behavior, authentication behavior, or game internals.

## Runtime and routing

Next.js builds a static export for the web and Windows Tauri. The existing React application runs in a client-only boundary, so browser storage, OPFS, and WebView APIs are not evaluated during server prerendering. TanStack Query remains the server-state layer; Wouter remains the application router inside that boundary. Static hosts must serve the exported shell for extensionless application paths while returning 404 for missing assets.

The web service worker is built from the existing Workbox worker and precaches the exported shell, hashed JavaScript and CSS, icons, manifest, and SQLite WASM runtime. The large Free Play media library stays in its separately versioned Cache Storage flow. Tauri uses hash-based Wouter navigation so locally created classroom routes survive launch and reload without relying on a server rewrite.

## Boundaries

- `src/app/` owns bootstrap, providers, and route composition.
- `src/features/` owns feature-specific hooks, policies, and UI-neutral view models.
- `src/infrastructure/` owns transport adapters, domain API modules, stable query-key contracts, and invalidation policy.
- `src/content/` owns lesson and curriculum data access.
- `src/shared/` owns reusable UI-neutral utilities.
- `src/lib/api/client.ts` remains the typed public API surface while domain operations are implemented under `src/infrastructure/api/`.
- `src/lib/auth/useAuth.tsx` and `src/lib/i18n/useLanguage.tsx` remain compatibility exports; their provider implementations are feature-owned.
- Report/export utilities that intentionally consume the game catalog remain outside the non-game feature move.
- `src/components/games/` and game-specific internals are out of scope for this refactor.

## State rules

- Server state belongs to TanStack Query.
- Auth identity and view-as-student state belong to the auth provider.
- Route/filter state belongs in the URL where it already exists.
- Transient interaction state stays local to the component or feature.
- New global state is not introduced without an explicit architecture decision.

## Change rules

1. Add or update a focused characterization test before moving behavior.
2. Preserve endpoint names, payloads, query-key identities, invalidation prefixes, and public imports.
3. Keep feature code out of shared and infrastructure layers.
4. Keep games outside non-game feature boundaries.
5. Keep page components dependent on feature-owned hooks and models rather than transport or legacy facades.
6. Run the frontend tests, typecheck, and production build before merging a refactor step.

Compatibility bridges can be removed only after all consumers migrate and an explicit regression proves the public import surface is no longer needed.

## Verification matrix

Run `npm run test:frontend:matrix` before merging architecture-only changes. It runs the frontend Vitest suite, TypeScript validation, the production/PWA build, and the exported-shell HTTP smoke check together. The route, provider-order, API contract, offline media, content-boundary, and import-boundary tests are included in the frontend suite; game internals remain excluded from the architecture scope.
