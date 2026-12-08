import { assert, assertEquals } from 'jsr:@std/assert';
import {
  offlineStatusReducer,
  shouldAutoBootstrapClassroom,
  type OfflineLifecycleState,
} from '../../../../../src/lib/offline/classroom/status.ts';

Deno.test('offline lifecycle moves from offline to syncing to online', () => {
  const initial: OfflineLifecycleState = {
    status: 'offline',
    pendingCount: 2,
    failedCount: 0,
    lastSyncedAt: null,
    packSavedAt: null,
    packClassroomCount: 0,
    hasCachedPack: false,
    packStatus: 'idle',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  };
  const syncing = offlineStatusReducer(initial, { type: 'sync-start' });
  const online = offlineStatusReducer(syncing, {
    type: 'sync-success',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: '2026-10-07T00:00:00.000Z',
  });

  assertEquals(syncing.status, 'syncing');
  assertEquals(online, {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: '2026-10-07T00:00:00.000Z',
    packSavedAt: null,
    packClassroomCount: 0,
    hasCachedPack: false,
    packStatus: 'idle',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  });
});

Deno.test('offline lifecycle reports browser-managed retention as best effort', () => {
  const state: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: null,
    packSavedAt: null,
    packClassroomCount: 0,
    hasCachedPack: false,
    packStatus: 'idle',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
    storage: 'unknown',
  };

  assertEquals(offlineStatusReducer(state, { type: 'storage-health', storage: 'best-effort' }).storage, 'best-effort');
});

Deno.test('classroom pack bootstrap requires a teacher, online auth, and connectivity', () => {
  assert(shouldAutoBootstrapClassroom('teacher-1', true, true));
  assert(!shouldAutoBootstrapClassroom(null, true, true));
  assert(!shouldAutoBootstrapClassroom('teacher-1', false, true));
  assert(!shouldAutoBootstrapClassroom('teacher-1', true, false));
});

Deno.test('classroom pack authentication failures enter a needs-auth state', () => {
  const state: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: null,
    packSavedAt: null,
    packClassroomCount: 0,
    hasCachedPack: false,
    packStatus: 'downloading',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  };

  const next = offlineStatusReducer(state, { type: 'pack-download-needs-auth' });
  assertEquals(next.status, 'needs-auth');
  assertEquals(next.packStatus, 'needs-auth');
  assertEquals(next.packError, 'Sign in online to download or refresh classroom data.');
});

Deno.test('classroom pack authentication requirements preserve cached records', () => {
  const savedAt = '2000-01-01T00:00:00.000Z';
  const cachedState: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: savedAt,
    packSavedAt: savedAt,
    packClassroomCount: 2,
    hasCachedPack: true,
    packStatus: 'ready',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  };

  const needsAuth = offlineStatusReducer(cachedState, { type: 'pack-download-needs-auth' });
  assertEquals(needsAuth.packStatus, 'ready');
  assertEquals(needsAuth.packError, 'Sign in online to download or refresh classroom data.');

  const restored = offlineStatusReducer({
    ...cachedState,
    lastSyncedAt: null,
    packSavedAt: null,
    packClassroomCount: 0,
    packStatus: 'needs-auth',
  }, { type: 'pack-restored', hasCachedPack: true, lastSyncedAt: savedAt, packSavedAt: savedAt, classroomCount: 2 });
  assertEquals(restored.packStatus, 'ready');
  assertEquals(restored.packSavedAt, savedAt);
  assertEquals(restored.packClassroomCount, 2);
});

Deno.test('a successful outbox sync does not make an empty classroom cache look ready', () => {
  const state: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: null,
    packSavedAt: null,
    packClassroomCount: 0,
    hasCachedPack: false,
    packStatus: 'needs-auth',
    packError: 'Sign in online to download or refresh classroom data.',
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  };

  const synced = offlineStatusReducer(state, {
    type: 'sync-success',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: '2000-01-01T00:00:00.000Z',
  });
  const restored = offlineStatusReducer(synced, {
    type: 'pack-restored',
    hasCachedPack: false,
    lastSyncedAt: '2000-01-01T00:00:00.000Z',
    packSavedAt: null,
    classroomCount: 0,
  });
  const needsAuth = offlineStatusReducer(restored, { type: 'pack-download-needs-auth' });

  assertEquals(needsAuth.hasCachedPack, false);
  assertEquals(needsAuth.packStatus, 'needs-auth');
});

Deno.test('outbox sync timestamps do not change the last complete classroom pack timestamp', () => {
  const packSavedAt = '2026-12-08T11:39:04.682Z';
  const state: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: packSavedAt,
    packSavedAt,
    packClassroomCount: 3,
    hasCachedPack: true,
    packStatus: 'ready',
    packError: 'Sign in online to download or refresh classroom data.',
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, totalBytes: 0, completedBytes: 0 },
    error: null,
  };

  const synced = offlineStatusReducer(state, {
    type: 'sync-success',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: '2026-12-08T11:50:18.000Z',
  });

  assertEquals(synced.lastSyncedAt, '2026-12-08T11:50:18.000Z');
  assertEquals(synced.packSavedAt, packSavedAt);
});

Deno.test('restoring an older saved pack cannot replace a newer pack status', () => {
  const state: OfflineLifecycleState = {
    status: 'online',
    pendingCount: 0,
    failedCount: 0,
    lastSyncedAt: '2026-12-08T11:50:18.000Z',
    packSavedAt: '2026-12-08T11:50:18.000Z',
    packClassroomCount: 3,
    hasCachedPack: true,
    packStatus: 'ready',
    packError: null,
    mediaStatus: { state: 'not-downloaded', totalFiles: 0, completedFiles: 0, completedBytes: 0, totalBytes: 0 },
    error: null,
  };

  const restored = offlineStatusReducer(state, {
    type: 'pack-restored',
    hasCachedPack: true,
    lastSyncedAt: '2026-12-08T11:39:04.682Z',
    packSavedAt: '2026-12-08T11:39:04.682Z',
    classroomCount: 1,
  });

  assertEquals(restored.packSavedAt, state.packSavedAt);
  assertEquals(restored.packClassroomCount, state.packClassroomCount);
});
