# Next.js Offline Migration Implementation Plan

**Goal:** Replace the Vite production application shell with a Next.js static export while preserving web and Windows Tauri offline functionality and retaining TanStack Query.

**Architecture:** Next.js exports a browser-rendered shell. Wouter continues resolving the existing routes, including arbitrary offline-created class IDs. A custom Workbox build injects the exported shell into the existing service worker. Classroom storage, outbox, sync, and Free Play caches retain their existing contracts and origin.

**Tech stack:** Next.js, React, TanStack Query, Wouter, Workbox, SQLite WASM/OPFS, IndexedDB, Tauri 2, Deno, Vitest.

## Global constraints

- Follow `docs/superpowers/specs/2026-12-03-nextjs-offline-migration-design.md` and the user's global CI rules. Preserve all behavior and coverage; update build-specific assertions only when replacing them with equivalent or stronger behavioral checks.
- Preserve routes, query keys, provider order, offline auth lease, local storage identities, transaction atomicity, outbox ordering, conflict handling, media metadata/cache identities and worker messages. Do not clear users' storage.
- Web and Windows Tauri must support direct navigation and offline reload for arbitrary class IDs, including IDs created offline. A web rewrite alone does not prove Tauri works. If this cannot be achieved with a static shell, stop and report the design limitation rather than silently changing URLs or dropping offline behavior.
- Test lanes target at most 110 seconds. Shard deterministically if needed, covering every test exactly once; do not use focused tests, skips, weakened assertions, increased timeouts, or advisory gates to get green.
- Keep Node pinned to the repository CI version; select and lock a Next.js release compatible with it and React 19. Preserve lockfiles and clean-install reproducibility.
- Work on an isolated branch/worktree if available, preserving the untracked design document. User requests 10–15 coherent, nonempty commits. Suggested boundaries below are logical checkpoints, not permission to manufacture unrelated changes. Do not push without authorization.
- Current checkout at planning: `d8e79c4`. Recheck status, instructions, workflow files and recent changes before implementing.

## Baseline and execution

Run from repository root using `npm.cmd` on Windows if PowerShell blocks `npm.ps1`. Establish a clean baseline for frontend typecheck, Deno tests, Vitest, build, Supabase tests, and the Windows Tauri workflow. Record command exit codes and durations. Identify any pre-existing failure before modifying code. Use test-first changes for behavioral work; run targeted checks during development and the complete relevant gates before handoff. Do not claim parity without actual browser and Windows verification.

## Tasks and commit boundaries

1. **Migration contract and baseline** — Commit the approved design and this plan together. Inspect `frontend/test/src/pwa/pwa-config.test.ts`, `frontend/src/App.routes.test.tsx`, `frontend/src/app/provider-order.test.tsx`, offline repository/sync tests, `.github/workflows/`, `netlify.toml`, and `src-tauri/tauri.conf.json`. Document baseline failures without changing them to pass.

2. **Offline navigation characterization** — Add integration coverage for public routes, teacher/student routes, arbitrary class IDs and sections, query strings, redirects, unknown routes, and offline shell reload. Exercise deployed output rather than merely matching source text. Include a newly created local class ID and distinguish a first network navigation from service-worker-controlled offline navigation. Verify the existing app's behavior and record any gap before migration.

3. **Persistence and upgrade characterization** — Add realistic tests for provisioned offline login, class creation, assignment/checkpoint writes, durable restart, outbox reconciliation and conflict handling; cover SQLite and IndexedDB fallback where supported. Add an upgrade scenario with a previous worker, existing active media cache, and pending classroom work. Retain existing tests and avoid mocks that make durability assertions tautological.

4. **Next.js shell and dependency setup** — Add a static-export Next app and lock dependencies. Mount the existing app as a browser-only client boundary so browser APIs are not executed during prerender. Preserve metadata, styles, aliases, provider order and TanStack Query. Keep existing Vite scripts temporarily for comparative testing; establish a separate Next build command and verify its exported HTML and JS load.

5. **Runtime configuration** — Replace Vite-only `import.meta.env` assumptions in `frontend/src/lib/supabase/client.ts`, `frontend/src/app/providers.tsx`, and startup with an explicitly browser-safe configuration compatible with the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` deployment inputs. Preserve frontend-versus-root env precedence where currently documented; never expose secrets. Test missing and supplied values, base paths, and Tauri paths.

6. **Client navigation and hosting** — Keep Wouter and the existing route contracts. Configure Netlify to serve the exported shell for arbitrary app paths without rewriting actual assets, manifests, worker or 404 errors into HTML. Test online direct URLs and offline reload including queries and class IDs. Separately determine and implement Tauri navigation fallback, and test in the actual packaged WebView.

7. **Free Play manifest generation** — Adapt `frontend/scripts/generate-free-play-media-manifest.ts` into a deterministic pre/post-build step usable by Next development and export. Keep manifest schema, media URL mapping and version behavior; test against actual `frontend/public/assets`, including path separators and reproducible builds. Ensure Tauri receives the manifest alongside bundled media.

8. **Service worker build** — Compile `frontend/src/pwa/sw.ts` and inject the Next output precache with a pinned Workbox-compatible tool. Include the shell, hashed JS/CSS, icons, manifest, SQLite worker and WASM assets required offline; exclude the large media library from automatic precache. Verify the output manifest and ensure the navigation fallback resolves the real exported shell. Preserve range responses, staged media updates and cache protocol. Test upgrade from the old `/sw.js` and avoid deleting unrelated caches.

9. **Worker registration and update flow** — Replace `virtual:pwa-register` at the client entry with equivalent registration and update behavior. Preserve the worker URL/scope and prompt behavior; avoid unregistering production workers or clearing data. Disable the PWA worker in Tauri. Test first install, update, offline reload and existing-client compatibility.

10. **SQLite worker and WASM** — Ensure `frontend/src/lib/offline/sqlite/pwaAdapter.ts` and `sqlite.worker.ts` bundle and resolve the SQLite WASM/OPFS support files in production and offline. Preserve COOP/COEP on local preview and Netlify; verify actual `crossOriginIsolated` and durable restart in a supported browser, plus the existing IndexedDB fallback when isolation/OPFS is unavailable. Confirm native Tauri storage remains unchanged.

11. **Tauri packaging** — Update `src-tauri/tauri.conf.json` to use the tested Next static output and dev server. Verify relative/root asset resolution, packaged media, offline initial launch, deep navigation/reload and native SQLite after restart. Run the actual Windows bundle and Rust transaction tests; do not infer WebView behavior from a browser test.

12. **Switch build and CI** — Switch `frontend/package.json`, root scripts, `netlify.toml`, and workflow jobs to the new build after parity checks. Preserve both Deno and Vitest, Supabase, typecheck, build, Rust fmt/test/clippy, and Tauri bundle gates. Deterministically shard any lane exceeding 110 seconds and verify argument forwarding and full coverage. Retain Vite as a Vitest dependency if required by the test runner; remove obsolete application-build tooling only after confirming no consumers remain.

13. **Documentation and final verification** — Update `README.md`, `docs/frontend-architecture.md`, `docs/offline-free-play.md`, and `docs/offline-classroom.md` with actual setup, deployment, update, recovery and verification instructions. Run clean install and every relevant CI command, plus manual browser/mobile and Windows scenarios below. Review the complete diff, dependency lockfiles and workflow YAML; fix all regressions and record remaining unverified items. Commit coherent documentation and integration changes separately where appropriate. Do not create empty or artificial commits to reach the requested count.

## Acceptance checklist

- After initial provisioning, disconnect and reload; cached teacher login, class switching, cached student view, lessons, quiz checkpoints, classroom edits, reports and pending counts work. Restart the browser/app, reconnect and verify ordered sync, acknowledged state and conflict recovery.
- Upgrade an already installed PWA on the same origin with a downloaded media library and unsynced work. Confirm both remain usable; test interrupted/retried download, staged update, audio/images and cached video seeking offline.
- Verify browser-managed storage and IndexedDB fallback honestly report their status; no volatile fallback. Confirm no unintended login lease renewal on reload.
- Verify online and offline direct navigation to arbitrary locally created class IDs on both web and Tauri, including asset and worker loading. Test actual production output, not only dev mode.
- Run `npm run typecheck --prefix frontend`, `npm test --prefix frontend`, `npm run test:frontend --prefix frontend`, `npm run build --prefix frontend`, the exact Supabase CI test, `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check`, `cargo test --manifest-path src-tauri/Cargo.toml`, `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`, and `npm run tauri:build -- --debug`, or their documented deterministic full-coverage shards. Run the Windows bundle and browser checks in environments that support them.
- Report precise results, durations, remote CI state, unverified manual scenarios, commit IDs, and any changes to the approved architecture. No deployment or push is authorized by this plan alone.
