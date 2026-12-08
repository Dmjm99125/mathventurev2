import { AppLoadingScreen } from '@/components/AppLoadingScreen';
import { createContext, createElement, useContext, useEffect, useMemo, useReducer, useRef, useCallback, useState, type ReactNode } from 'react';
import { createOfflineRepository, type OfflineRepository } from './repository.ts';
import { bootstrapRepository, classroomPackNeedsSignIn, downloadClassroomPack } from './bootstrap.ts';
import { syncOfflineClassroom } from './index.ts';
import type { SyncProgress } from './sync.ts';
import { offlineStatusReducer, shouldAutoBootstrapClassroom, type OfflineLifecycleState } from './status.ts';
import type { BootstrapInvoker } from './bootstrap.ts';
import { getOrCreateDeviceId } from './crypto.ts';
import { createFreePlayOfflineClient, type FreePlayOfflineClient } from '../freePlayOfflineClient';
import { getApplicationStorage, resetApplicationDatabaseForTests, type ApplicationStorage } from '../sqlite/runtime.ts';
import type { MediaDownloadStatus } from '@/pwa/mediaCache';

const emptyMediaStatus: MediaDownloadStatus = {
  state: 'not-downloaded',
  totalFiles: 0,
  completedFiles: 0,
  totalBytes: 0,
  completedBytes: 0,
};

const initialState: OfflineLifecycleState = {
  status: typeof navigator !== 'undefined' && (navigator as Navigator & { onLine?: boolean }).onLine === false ? 'offline' : 'online',
  pendingCount: 0,
  failedCount: 0,
  lastSyncedAt: null,
  packSavedAt: null,
  packClassroomCount: 0,
  hasCachedPack: false,
  packStatus: 'idle',
  packError: null,
  mediaStatus: emptyMediaStatus,
  error: null,
  leaseExpiresAt: null,
  storage: 'unknown',
};

type OfflineClassroomContextValue = OfflineLifecycleState & {
  repository: OfflineRepository;
  bootstrapNow: (authorization?: { teacherId: string; authenticatedRequest?: boolean }) => Promise<void>;
  syncNow: () => Promise<SyncProgress | null>;
};

const OfflineClassroomContext = createContext<OfflineClassroomContextValue | null>(null);
const AUTO_SYNC_INTERVAL_MS = 5000;
const AUTO_BOOTSTRAP_RETRY_DELAYS_MS = [2_000, 10_000, 30_000, 60_000] as const;

function browserIsOnline(): boolean {
  return typeof navigator === 'undefined' || (navigator as Navigator & { onLine?: boolean }).onLine !== false;
}

export function OfflineClassroomProvider({ children, repository, invoke, teacherId = null, hasOnlineTeacherSession = false }: {
  children: ReactNode;
  repository?: OfflineRepository;
  invoke?: BootstrapInvoker;
  teacherId?: string | null;
  hasOnlineTeacherSession?: boolean;
}) {
  const [state, dispatch] = useReducer(offlineStatusReducer, initialState);
  const [applicationStorage, setApplicationStorage] = useState<ApplicationStorage | null>(null);
  const [storageError, setStorageError] = useState<Error | null>(null);
  const [mediaClient, setMediaClient] = useState<FreePlayOfflineClient | null>(null);
  const syncInFlight = useRef<Promise<SyncProgress | null> | null>(null);
  const bootstrapInFlight = useRef<Promise<void> | null>(null);
  const resolvedRepository = useMemo(() => {
    if (repository) return repository;
    if (!applicationStorage) return null;
    const storage = typeof window === 'undefined' ? undefined : window.localStorage;
    const deviceId = storage ? getOrCreateDeviceId(storage) : 'local-device';
    return createOfflineRepository(applicationStorage, undefined, undefined, deviceId);
  }, [applicationStorage, repository]);
  useEffect(() => {
    if (repository) return;
    let active = true;
    void getApplicationStorage()
      .then(async (opened) => {
        const health = 'health' in opened ? await opened.health() : null;
        if (active) {
          dispatch({ type: 'storage-health', storage: health?.quality === 'best-effort' || !health ? 'best-effort' : 'healthy' });
          setApplicationStorage(opened);
        }
      })
      .catch((error: unknown) => {
        if (active) setStorageError(error instanceof Error ? error : new Error('Durable offline storage is unavailable.'));
      });
    return () => { active = false; };
  }, [repository]);
  useEffect(() => {
    if (repository || !applicationStorage || !('close' in applicationStorage)) return;
    return () => {
      void applicationStorage.close().finally(() => resetApplicationDatabaseForTests());
    };
  }, [applicationStorage, repository]);
  useEffect(() => {
    const client = createFreePlayOfflineClient();
    const unsubscribe = client.subscribe((status) => dispatch({ type: 'media-status', status }));
    setMediaClient(client);
    return () => {
      unsubscribe();
      client.dispose();
    };
  }, []);
  const syncNow = useCallback(async (): Promise<SyncProgress | null> => {
    if (!resolvedRepository) return null;
    if (syncInFlight.current) return syncInFlight.current;

    const activeRepository = resolvedRepository;
    const run = (async () => {
      dispatch({ type: 'sync-start' });
      try {
        const request = invoke ?? (async (name, options) => {
          const { invokeFunction } = await import('../../api/client.ts');
          return invokeFunction<unknown>(name, options);
        });
        const progress = await syncOfflineClassroom(activeRepository, request);
        const summary = await activeRepository.getSyncSummary();
        dispatch({ type: 'sync-success', pendingCount: summary.pendingCount, failedCount: summary.failedCount, lastSyncedAt: new Date().toISOString() });
        const leaseExpiresAt = await activeRepository.readMeta('offlineAccessUntil');
        if (typeof leaseExpiresAt === 'string') dispatch({ type: 'lease-update', leaseExpiresAt });
        return progress;
      } catch (error) {
        const summary = await activeRepository.getSyncSummary();
        dispatch({ type: 'sync-error', pendingCount: summary.pendingCount, failedCount: summary.failedCount, error: error instanceof Error ? error.message : 'Sync failed.' });
        return { completed: 0, remaining: summary.pendingCount, failed: summary.failedCount };
      }
    })();

    syncInFlight.current = run;
    try {
      return await run;
    } finally {
      if (syncInFlight.current === run) syncInFlight.current = null;
    }
  }, [invoke, resolvedRepository]);
  const bootstrapNow = useCallback(async (authorization?: { teacherId: string; authenticatedRequest?: boolean }) => {
    if (!resolvedRepository) return;
    const activeRepository = resolvedRepository;
    if (!browserIsOnline()) {
      throw new Error('An internet connection is required to refresh the classroom pack.');
    }
    const activeTeacherId = authorization?.teacherId ?? teacherId;
    const hasAuthorizedTeacherSession = hasOnlineTeacherSession || authorization?.authenticatedRequest === true;
    if (!shouldAutoBootstrapClassroom(activeTeacherId, hasAuthorizedTeacherSession, true)) {
      dispatch({ type: 'pack-download-needs-auth' });
      throw new Error('Sign in online to download or refresh classroom data.');
    }
    if (bootstrapInFlight.current) return bootstrapInFlight.current;
    const request = invoke ?? (async (name, options) => {
      const { invokeTeacherFunction } = await import('../../api/client.ts');
      return invokeTeacherFunction<unknown>(name, options);
    });
    const run = (async () => {
      dispatch({ type: 'pack-download-start' });
      try {
        const savedAt = new Date().toISOString();
        const snapshot = await bootstrapRepository(
          activeRepository,
          () => downloadClassroomPack(request),
          () => savedAt,
        );
        const summary = await activeRepository.getSyncSummary();
        dispatch({ type: 'sync-success', pendingCount: summary.pendingCount, failedCount: summary.failedCount, lastSyncedAt: savedAt });
        dispatch({ type: 'pack-download-success', lastSyncedAt: savedAt, classroomCount: snapshot.classrooms.length });
        const leaseExpiresAt = await activeRepository.readMeta('offlineAccessUntil');
        if (typeof leaseExpiresAt === 'string') dispatch({ type: 'lease-update', leaseExpiresAt });
      } catch (error) {
        const requiresSignIn = classroomPackNeedsSignIn(error);
        if (requiresSignIn) {
          dispatch({ type: 'pack-download-needs-auth' });
        } else {
          dispatch({
            type: 'pack-download-failure',
            error: error instanceof Error ? error.message : 'The classroom pack could not be downloaded.',
          });
        }
        throw error;
      }
    })();
    bootstrapInFlight.current = run;
    try {
      await run;
    } finally {
      if (bootstrapInFlight.current === run) bootstrapInFlight.current = null;
    }
  }, [hasOnlineTeacherSession, invoke, resolvedRepository, teacherId]);
  useEffect(() => {
    if (!resolvedRepository || !teacherId) return;
    let active = true;
    let attemptInFlight = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;

    const downloadAndSync = async () => {
      const isOnline = browserIsOnline();
      if (!active || !isOnline || attemptInFlight) return;
      if (!shouldAutoBootstrapClassroom(teacherId, hasOnlineTeacherSession, isOnline)) {
        dispatch({ type: 'pack-download-needs-auth' });
        return;
      }
      attemptInFlight = true;
      let authenticationFailed = false;
      try {
        await bootstrapNow();
        retryAttempt = 0;
      } catch (error) {
        if (!active) return;
        if (classroomPackNeedsSignIn(error)) {
          authenticationFailed = true;
          return;
        }
        console.warn('Automatic offline classroom download failed; it will retry.', error);
        const delay = AUTO_BOOTSTRAP_RETRY_DELAYS_MS[
          Math.min(retryAttempt, AUTO_BOOTSTRAP_RETRY_DELAYS_MS.length - 1)
        ];
        retryAttempt += 1;
        retryTimer = setTimeout(() => {
          retryTimer = null;
          void downloadAndSync();
        }, delay);
      } finally {
        attemptInFlight = false;
        if (active && !authenticationFailed) void syncNow();
      }
    };

    const onOnline = () => {
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
      retryAttempt = 0;
      void downloadAndSync();
    };

    window.addEventListener('online', onOnline);
    void downloadAndSync();
    return () => {
      active = false;
      if (retryTimer !== null) clearTimeout(retryTimer);
      window.removeEventListener('online', onOnline);
    };
  }, [bootstrapNow, hasOnlineTeacherSession, resolvedRepository, syncNow, teacherId]);
  useEffect(() => {
    if (!teacherId || !mediaClient) return;
    let active = true;
    let attemptInFlight = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;

    const downloadAllMedia = async () => {
      if (!active || attemptInFlight) return;
      attemptInFlight = true;
      try {
        const saved = await mediaClient.getStatus();
        if (!active) return;
        dispatch({ type: 'media-status', status: saved });
        if (!browserIsOnline()) return;

        const current = await mediaClient.checkForUpdate();
        if (!active) return;
        dispatch({ type: 'media-status', status: current });
        if (current.state === 'ready') {
          retryAttempt = 0;
          return;
        }

        dispatch({
          type: 'media-status',
          status: { ...current, state: 'downloading', errorMessage: undefined },
        });
        const downloaded = await mediaClient.download();
        if (!active) return;
        if (!downloaded || downloaded.state !== 'ready') {
          throw new Error(downloaded?.errorMessage ?? 'The complete lesson and game media library is not ready yet.');
        }
        dispatch({ type: 'media-status', status: downloaded });
        retryAttempt = 0;
      } catch (error) {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'The lesson and game media could not be downloaded.';
        dispatch({ type: 'media-download-failure', error: message });
        console.warn('Automatic classroom media download failed; it will retry.', error);
        if (!browserIsOnline()) return;
        const delay = AUTO_BOOTSTRAP_RETRY_DELAYS_MS[
          Math.min(retryAttempt, AUTO_BOOTSTRAP_RETRY_DELAYS_MS.length - 1)
        ];
        retryAttempt += 1;
        retryTimer = setTimeout(() => {
          retryTimer = null;
          void downloadAllMedia();
        }, delay);
      } finally {
        attemptInFlight = false;
      }
    };

    const onOnline = () => {
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
      retryAttempt = 0;
      void downloadAllMedia();
    };

    window.addEventListener('online', onOnline);
    void downloadAllMedia();
    return () => {
      active = false;
      if (retryTimer !== null) clearTimeout(retryTimer);
      window.removeEventListener('online', onOnline);
    };
  }, [mediaClient, teacherId]);
  useEffect(() => {
    if (!resolvedRepository) return;
    const activeRepository = resolvedRepository;
    const onOnline = () => dispatch({ type: 'network-online' });
    const onOffline = () => dispatch({ type: 'network-offline' });
    addEventListener('online', onOnline);
    addEventListener('offline', onOffline);
    void Promise.all([
      activeRepository.getSyncSummary(),
      activeRepository.readMeta('offlineAccessUntil'),
      activeRepository.readMeta('lastSyncedAt'),
      activeRepository.readMeta('revision'),
      activeRepository.readCollection('classrooms'),
      activeRepository.readMeta('offlinePack'),
    ]).then(([summary, leaseExpiresAt, lastSyncedAt, revision, classrooms, offlinePack]) => {
      dispatch({ type: 'counts', ...summary });
      if (typeof leaseExpiresAt === 'string') dispatch({ type: 'lease-update', leaseExpiresAt });
      const savedPack = offlinePack && typeof offlinePack === 'object'
        ? offlinePack as { savedAt?: unknown; classroomCount?: unknown }
        : null;
      const hasCachedPack = typeof revision === 'number' && Number.isInteger(revision) && classrooms.length > 0;
      dispatch({
        type: 'pack-restored',
        hasCachedPack,
        lastSyncedAt: typeof lastSyncedAt === 'string' ? lastSyncedAt : null,
        packSavedAt: typeof savedPack?.savedAt === 'string'
          ? savedPack.savedAt
          : hasCachedPack && typeof lastSyncedAt === 'string' ? lastSyncedAt : null,
        classroomCount: typeof savedPack?.classroomCount === 'number'
          ? savedPack.classroomCount
          : hasCachedPack ? classrooms.length : 0,
      });
    });
    return () => {
      removeEventListener('online', onOnline);
      removeEventListener('offline', onOffline);
    };
  }, [resolvedRepository]);
  useEffect(() => {
    if (!resolvedRepository || typeof window === 'undefined') return;
    const activeRepository = resolvedRepository;
    const retryPendingSync = () => {
      if (typeof navigator !== 'undefined' && (navigator as Navigator & { onLine?: boolean }).onLine === false) return;
      void activeRepository.getSyncSummary()
        .then((summary) => {
          if (summary.pendingCount > 0) void syncNow();
        })
        .catch(() => undefined);
    };
    const retryTimer = window.setInterval(retryPendingSync, AUTO_SYNC_INTERVAL_MS);
    return () => window.clearInterval(retryTimer);
  }, [resolvedRepository, syncNow]);
  if (!resolvedRepository) {
    if (!storageError) return createElement(AppLoadingScreen);
    return createElement(
      'div',
      { role: 'alert', className: 'min-h-[100dvh] bg-background p-6 text-center text-foreground' },
      `Offline storage could not be prepared. ${storageError.message}`,
    );
  }
  return createElement(OfflineClassroomContext.Provider, { value: { ...state, repository: resolvedRepository, bootstrapNow, syncNow } }, children);
}

export function useOfflineClassroom(): OfflineClassroomContextValue {
  const context = useContext(OfflineClassroomContext);
  if (!context) throw new Error('useOfflineClassroom must be used inside OfflineClassroomProvider.');
  return context;
}
