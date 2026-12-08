# Offline classroom pack authentication design

## Goal

Allow a teacher with a valid online session to download and refresh the offline classroom pack. Keep previously cached classroom data available when the teacher is signed in only through the local offline session, and explain when an online sign-in is required.

## Current behavior

The auth session service can fall back to the locally saved teacher profile when the browser has no online teacher profile. The app passes that teacher ID to the offline classroom provider, which currently starts the online pack request whenever the browser reports a connection. The server correctly requires a real authenticated teacher profile and returns HTTP 401 when it cannot resolve one. The client then labels the failure as a retrying download and retries it automatically.

## Design

Track online teacher authentication separately from the teacher identity restored from offline storage. The auth provider sets this state only when a teacher profile comes from the current Supabase auth session. Offline startup and offline password unlock leave it false. A successful online teacher sign-in sets it true and retriggers automatic pack download, including when the teacher ID did not change.

The classroom provider starts or retries the bootstrap only when it has a teacher ID, an online teacher session, and network connectivity. It continues restoring cached pack state independently, so offline teachers retain access to downloaded classes and local work.

When the pack endpoint returns `Unauthorized`, stop the automatic retry loop, set the lifecycle to `needs-auth`, and show a direct instruction to sign in online before downloading or refreshing classroom data. Preserve an existing pack only when its persisted bootstrap revision confirms that a classroom snapshot was downloaded; a generic outbox sync timestamp does not prove the pack exists. Keep the server-side profile and teacher-role checks unchanged. Other failures continue using the current bounded-backoff retry behavior.

## Components and data flow

- `loadAuthSession` returns whether a teacher profile came from the online auth session, separately from `teacherUser` which may be restored locally.
- `AuthProvider` maintains and publishes that flag through `AuthContext`, updating it on auth-state changes and clearing it on offline sign-in or sign-out.
- `AppProviders` passes the flag into `OfflineClassroomProvider`.
- `OfflineClassroomProvider` gates only the teacher pack bootstrap on the flag. Cached pack restoration uses the persisted bootstrap revision marker, and local repository reads remain available regardless of online authentication.
- The offline status reducer and pack panel represent authentication-required as a distinct state with actionable copy. A 401 does not enter the timed retry loop.

## Error handling and security

The Edge Function continues to require a resolved teacher profile and returns its existing 401 response for an unauthenticated or unknown profile. The client does not infer authorization from local profile data, weaken server checks, or send additional credentials. A fresh online sign-in changes the auth state and triggers another pack request. Non-authentication download failures retain the existing retry behavior.

## Verification

- Add auth-session tests proving online teacher sessions are distinguished from offline teacher fallback and offline startup.
- Add lifecycle tests proving the pack bootstrap policy requires a teacher ID, online teacher auth, and network connectivity.
- Add reducer and panel coverage for the authentication-required state, preserving ready status only when a persisted pack is present and preventing sync timestamps from implying the pack exists.
- Run the frontend Vitest and Deno suites, TypeScript check, Next production build, export verification, and Windows Tauri build required by the repository workflows.
- Confirm remote GitHub Actions after pushing; until then remote CI remains unverified.

## Risks and limits

If a freshly signed-in teacher still receives 401, the account may lack a server-side `profiles` row or have another backend auth issue. This client change will make that state actionable but will not repair production account data or weaken authorization. Diagnose that case separately using the authenticated request and server profile state.
