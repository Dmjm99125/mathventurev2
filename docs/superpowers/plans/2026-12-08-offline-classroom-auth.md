# Offline classroom pack authentication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Download the teacher classroom pack only with an online teacher session and show an actionable sign-in state when the server rejects authentication.

**Architecture:** `loadAuthSession` will expose whether the teacher came from online Supabase auth separately from its offline-profile fallback. `AuthProvider` will publish that state to the classroom provider, which will gate automatic teacher-pack requests on it; cached pack restoration remains unchanged. Authentication failures will stop retrying and appear as a `needs-auth` lifecycle state while the Edge Function authorization contract stays intact.

**Tech Stack:** React 19, TypeScript, TanStack Query, Supabase JS, Vitest, Deno, Next.js static export, Tauri.

## Global Constraints

- Preserve all existing offline classroom behavior, local storage, pending outbox data, and server-side teacher authorization.
- Keep all existing tests and assertions; add regression coverage without focused or skipped tests.
- After edits, run the relevant frontend CI checks: Vitest, Deno tests, typecheck, production build, export verification, and Windows Tauri build.
- Do not claim remote CI has passed unless the matching GitHub Actions run is verified.

---

### Task 1: Distinguish online teacher sessions and gate classroom-pack requests

**Files:**
- Modify: `frontend/src/features/auth/session/service.ts`
- Test: `frontend/src/features/auth/session/service.test.ts`
- Modify: `frontend/src/features/auth/context.ts`
- Test: `frontend/src/features/auth/context.test.tsx`
- Modify: `frontend/src/features/auth/provider.tsx`
- Modify: `frontend/src/app/providers.tsx`
- Modify: `frontend/src/lib/offline/classroom/status.ts`
- Test: `frontend/test/src/lib/offline/classroom/status.test.ts`
- Modify: `frontend/src/lib/offline/classroom/bootstrap.ts`
- Test: `frontend/test/src/lib/offline/classroom/bootstrap-contract.test.ts`
- Modify: `frontend/src/lib/offline/classroom/useOfflineClassroom.ts`
- Modify: `frontend/src/components/offline/OfflinePackPanel.tsx`
- Modify: `frontend/src/features/classroom/api/hooks.ts`
- Test: `frontend/test/src/pages/offline-shell.test.ts`
- Modify: `docs/offline-classroom.md`

**Interfaces:**
- `AuthSessionResult` produces `hasOnlineTeacherSession: boolean`, true only for an online teacher profile and false for offline startup or offline fallback.
- `AuthContextType` exposes `hasOnlineTeacherSession: boolean`.
- `OfflineClassroomProvider` consumes `hasOnlineTeacherSession: boolean` alongside its existing `teacherId`.
- `shouldAutoBootstrapClassroom(teacherId: string | null, hasOnlineTeacherSession: boolean, isOnline: boolean): boolean` returns true only when all three conditions permit an authorized online download.
- `classroomPackNeedsSignIn(error: unknown): boolean` identifies the current `Unauthorized` response from the pack endpoint.
- `OfflinePackStatus` adds `needs-auth`, and the status reducer accepts an authentication-required pack action.

- [x] **Step 1: Write failing auth-session tests**

In `frontend/src/features/auth/session/service.test.ts`, assert that the online teacher case returns `hasOnlineTeacherSession: true`, that offline startup returns false, and that falling back to a saved offline teacher while online returns false. Update the existing complete-object expectations to include the new property.

- [x] **Step 2: Run the auth-session tests and confirm the expected failure**

Run: `npm run test:frontend --prefix frontend -- src/features/auth/session/service.test.ts`

Expected: Vitest fails because `loadAuthSession` does not yet return `hasOnlineTeacherSession`.

- [x] **Step 3: Implement the online-session result and publish it through auth state**

In `frontend/src/features/auth/session/service.ts`, add `hasOnlineTeacherSession` to `AuthSessionResult`. Return `false` in the offline branch. In the online branch, set it to `profile?.role === 'teacher'` before applying the `offlineSession` fallback to `teacherUser`.

In `frontend/src/features/auth/context.ts`, add `hasOnlineTeacherSession: boolean` to the context contract and default it to false. In `frontend/src/features/auth/provider.tsx`, store the value from `loadAuthSession`; update it from teacher auth-state events; set it false when auth is absent, errors, or the user explicitly unlocks the offline session. Pass it from `frontend/src/app/providers.tsx` into `OfflineClassroomProvider`.

- [x] **Step 4: Run the auth-session tests and confirm they pass**

Run: `npm run test:frontend --prefix frontend -- src/features/auth/session/service.test.ts`

Expected: all auth-session cases pass, including offline fallback marked as not online-authenticated.

- [x] **Step 5: Write failing pack-policy and lifecycle tests**

In `frontend/test/src/lib/offline/classroom/status.test.ts`, cover `shouldAutoBootstrapClassroom` returning true for `(teacher-1, true, true)` and false for missing teacher ID, missing online auth, or offline connectivity. Add a reducer case proving `pack-download-needs-auth` changes `packStatus` to `needs-auth`, preserves the error guidance, and changes the overall status to `needs-auth`. In `frontend/test/src/lib/offline/classroom/bootstrap-contract.test.ts`, cover `classroomPackNeedsSignIn(new Error('Unauthorized'))` returning true and an ordinary network error returning false.

- [x] **Step 6: Run the pack-policy tests and confirm the expected failure**

Run from `frontend`: `deno test --allow-read --allow-env --import-map=deno.json --lock=deno.lock --frozen test/src/lib/offline/classroom/status.test.ts test/src/lib/offline/classroom/bootstrap-contract.test.ts`

Expected: Deno fails because the policy helper and auth-required action are not implemented.

- [x] **Step 7: Implement the bootstrap gate and terminal auth error state**

In `frontend/src/lib/offline/classroom/status.ts`, add the pure policy helper, the `needs-auth` pack status, and the reducer action. Preserve `ready` only when a persisted bootstrap revision confirms a saved pack, including when `pack-restored` arrives after auth-required state. In `frontend/src/lib/offline/classroom/bootstrap.ts`, add `classroomPackNeedsSignIn` for the endpoint's exact `Unauthorized` message. In `frontend/src/lib/offline/classroom/useOfflineClassroom.ts`, consume the new prop, use the policy helper before starting automatic bootstrap, add the new prop to the effect dependencies, and classify the server message through `classroomPackNeedsSignIn`. Do not schedule another bootstrap retry for that failure; preserve retries for other errors. Dispatch the `pack-download-needs-auth` lifecycle action on this path.

In `frontend/src/components/offline/OfflinePackPanel.tsx`, show `sign-in required` for a fresh classroom pack and display concise instructions to sign in online to refresh it. Continue showing previously saved records as ready while displaying the sign-in guidance.

In `frontend/src/features/classroom/api/hooks.ts`, explicitly type the existing online server result and local pending result for `useAddStudentsToClass`. This resolves the pre-existing frontend typecheck failure without changing runtime behavior.

- [x] **Step 8: Add source contract and documentation coverage**

Update `frontend/test/src/pages/offline-shell.test.ts` to require the session-aware bootstrap gate in the provider while retaining its current retry and effect-order assertions. Update `docs/offline-classroom.md` so its one-time setup says the initial teacher sign-in must be online and that cached offline identity alone cannot download or refresh the server pack.

- [x] **Step 9: Run targeted tests**

Run: `npm run test:frontend --prefix frontend -- src/features/auth/session/service.test.ts`

Run from `frontend`: `deno test --allow-read --allow-env --import-map=deno.json --lock=deno.lock --frozen test/src/lib/offline/classroom/status.test.ts test/src/lib/offline/classroom/bootstrap-contract.test.ts test/src/pages/offline-shell.test.ts`

Expected: both commands pass with the new gate and auth-required state.

- [x] **Step 10: Run frontend CI checks**

Run: `npm run test:frontend:matrix`

Run: `npm test --prefix frontend`

Expected: Vitest, Deno, typecheck, production build, and static export checks pass.

- [x] **Step 11: Run the Windows Tauri CI lane's local equivalent**

Run: `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check`

Run: `cargo test --manifest-path src-tauri/Cargo.toml`

Run: `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`

Run: `npm run tauri:build -- --debug`

Expected: all commands pass; if a platform dependency is unavailable, record the exact blocked check.
