import type { OfflineSyncStatus } from './types.ts';
import type { MediaDownloadStatus } from '@/pwa/mediaCache';

export type OfflinePackStatus = 'idle' | 'downloading' | 'ready' | 'retrying' | 'needs-auth';

export type OfflineLifecycleState = {
  status: OfflineSyncStatus;
  pendingCount: number;
  failedCount: number;
  lastSyncedAt: string | null;
  packSavedAt: string | null;
  packClassroomCount: number;
  hasCachedPack: boolean;
  packStatus: OfflinePackStatus;
  packError: string | null;
  mediaStatus: MediaDownloadStatus;
  error: string | null;
  leaseExpiresAt?: string | null;
  storage?: 'healthy' | 'best-effort' | 'unavailable' | 'unknown';
};

export type OfflineLifecycleAction =
  | { type: 'network-online' }
  | { type: 'network-offline' }
  | { type: 'sync-start' }
  | { type: 'sync-success'; pendingCount: number; failedCount: number; lastSyncedAt: string | null }
  | { type: 'sync-error'; error: string; pendingCount: number; failedCount: number }
  | { type: 'needs-auth' }
  | { type: 'counts'; pendingCount: number; failedCount: number }
  | { type: 'pack-restored'; hasCachedPack: boolean; lastSyncedAt: string | null; packSavedAt: string | null; classroomCount: number }
  | { type: 'pack-download-start' }
  | { type: 'pack-download-success'; lastSyncedAt: string; classroomCount: number }
  | { type: 'pack-download-failure'; error: string }
  | { type: 'pack-download-needs-auth' }
  | { type: 'media-status'; status: MediaDownloadStatus }
  | { type: 'media-download-failure'; error: string }
  | { type: 'lease-update'; leaseExpiresAt: string | null }
  | { type: 'storage-health'; storage: 'healthy' | 'best-effort' | 'unavailable' | 'unknown' };

export function shouldAutoBootstrapClassroom(
  teacherId: string | null,
  hasOnlineTeacherSession: boolean,
  isOnline: boolean,
): boolean {
  return Boolean(teacherId && hasOnlineTeacherSession && isOnline);
}

function isTimestampNewer(candidate: string | null, current: string | null): boolean {
  if (!candidate) return false;
  if (!current) return true;
  const candidateTime = Date.parse(candidate);
  const currentTime = Date.parse(current);
  return Number.isFinite(candidateTime) && (!Number.isFinite(currentTime) || candidateTime > currentTime);
}

export function offlineStatusReducer(
  state: OfflineLifecycleState,
  action: OfflineLifecycleAction,
): OfflineLifecycleState {
  switch (action.type) {
    case 'network-online':
      return { ...state, status: state.pendingCount ? 'online' : 'online', error: null };
    case 'network-offline':
      return { ...state, status: 'offline', error: null };
    case 'sync-start':
      return { ...state, status: 'syncing', error: null };
    case 'sync-success':
      return { ...state, status: 'online', pendingCount: action.pendingCount, failedCount: action.failedCount, lastSyncedAt: action.lastSyncedAt, error: null };
    case 'sync-error':
      return { ...state, status: 'error', pendingCount: action.pendingCount, failedCount: action.failedCount, error: action.error };
    case 'needs-auth':
      return { ...state, status: 'needs-auth' };
    case 'counts':
      return { ...state, pendingCount: action.pendingCount, failedCount: action.failedCount };
    case 'pack-restored': {
      const hasCachedPack = state.hasCachedPack || action.hasCachedPack;
      const restoredPackIsNewer = isTimestampNewer(action.packSavedAt, state.packSavedAt);
      return {
        ...state,
        hasCachedPack,
        lastSyncedAt: action.lastSyncedAt ?? state.lastSyncedAt,
        packSavedAt: restoredPackIsNewer ? action.packSavedAt : state.packSavedAt ?? action.packSavedAt,
        packClassroomCount: restoredPackIsNewer || !state.packSavedAt ? action.classroomCount : state.packClassroomCount,
        packStatus: (state.packStatus === 'idle' || state.packStatus === 'needs-auth') && hasCachedPack
          ? 'ready'
          : state.packStatus,
      };
    }
    case 'pack-download-start':
      return { ...state, packStatus: 'downloading', packError: null };
    case 'pack-download-success':
      return {
        ...state,
        hasCachedPack: true,
        packStatus: 'ready',
        packError: null,
        lastSyncedAt: action.lastSyncedAt,
        packSavedAt: action.lastSyncedAt,
        packClassroomCount: action.classroomCount,
      };
    case 'pack-download-failure':
      return { ...state, packStatus: 'retrying', packError: action.error };
    case 'pack-download-needs-auth':
      return {
        ...state,
        status: 'needs-auth',
        packStatus: state.hasCachedPack ? 'ready' : 'needs-auth',
        packError: 'Sign in online to download or refresh classroom data.',
      };
    case 'media-status':
      return { ...state, mediaStatus: action.status };
    case 'media-download-failure':
      return {
        ...state,
        mediaStatus: { ...state.mediaStatus, state: 'error', errorMessage: action.error },
      };
    case 'lease-update':
      return { ...state, leaseExpiresAt: action.leaseExpiresAt };
    case 'storage-health':
      return { ...state, storage: action.storage };
  }
}
