import { useOfflineClassroom } from '@/lib/offline/classroom/useOfflineClassroom';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function offlineStorageLabel(storage: 'healthy' | 'best-effort' | 'unavailable' | 'unknown' | undefined): string {
  if (storage === 'healthy') return 'ready';
  if (storage === 'best-effort') return 'ready; browser-managed retention';
  if (storage === 'unavailable') return 'unavailable';
  return 'checking';
}

export function OfflinePackPanel() {
  const {
    pendingCount,
    failedCount,
    packSavedAt,
    packClassroomCount,
    leaseExpiresAt,
    storage,
    packStatus,
    packError,
    mediaStatus,
  } = useOfflineClassroom();
  const isOnline = typeof navigator === 'undefined' || (navigator as Navigator & { onLine?: boolean }).onLine !== false;
  const allContentReady = packStatus === 'ready' && mediaStatus.state === 'ready';
  const mediaPercent = mediaStatus.totalBytes > 0
    ? Math.min(100, Math.round(mediaStatus.completedBytes / mediaStatus.totalBytes * 100))
    : 0;

  return (
    <section aria-label="Offline classroom pack" className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="grid gap-3">
        <div>
          <h2 className="font-bold">Offline classroom pack</h2>
          <p className="text-sm text-muted-foreground">
            {allContentReady
              ? 'All classroom records, lessons, games, images, sounds, and videos are ready offline.'
              : !isOnline
                ? 'Offline content is incomplete. Downloads will resume automatically when you reconnect.'
                : packStatus === 'needs-auth'
                  ? 'Sign in online with the teacher account to download or refresh classroom records.'
                : 'All classroom records and lesson/game media download automatically after sign-in.'}
          </p>
        </div>

        <div className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
          <p>
            Classroom records: {packStatus === 'ready'
              ? `saved for ${packClassroomCount} classroom${packClassroomCount === 1 ? '' : 's'}${packSavedAt ? ` at ${packSavedAt}` : ''}`
              : packStatus === 'needs-auth' ? 'sign-in required'
                : packStatus === 'downloading' ? 'downloading automatically' : packStatus === 'retrying' ? 'retrying automatically' : 'waiting for download'}.
          </p>
          <p>
            Lesson and game media: {mediaStatus.state === 'ready'
              ? `${mediaStatus.totalFiles.toLocaleString()} files saved (${formatBytes(mediaStatus.totalBytes)}).`
              : mediaStatus.state === 'downloading'
                ? `${mediaStatus.completedFiles.toLocaleString()} of ${mediaStatus.totalFiles.toLocaleString()} files; ${formatBytes(mediaStatus.completedBytes)} of ${formatBytes(mediaStatus.totalBytes)}.`
                : mediaStatus.state === 'update-available'
                  ? 'new content found; updating automatically.'
                  : mediaStatus.state === 'error'
                    ? `download failed; ${isOnline ? 'retrying automatically' : 'will retry when online'}.`
                    : 'waiting for download.'}
          </p>
        </div>

        {mediaStatus.state === 'downloading' && (
          <div
            role="progressbar"
            aria-label="Classroom lesson and game media download progress"
            aria-valuenow={mediaPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${mediaPercent}%` }} />
          </div>
        )}

        {(packStatus === 'retrying' || packStatus === 'needs-auth' || packStatus === 'ready') && packError && <p role="status" className="text-sm text-muted-foreground">Classroom data: {packError}</p>}
        {mediaStatus.state === 'error' && mediaStatus.errorMessage && <p role="status" className="text-sm text-muted-foreground">Lesson/game media: {mediaStatus.errorMessage}</p>}

        <div>
          <p className="text-sm text-muted-foreground">{pendingCount} pending, {failedCount} failed. Changes sync automatically when online.</p>
          <p className="text-sm font-semibold text-muted-foreground">
            Storage: {offlineStorageLabel(storage)}.
          </p>
          {leaseExpiresAt && (
            <p className="text-sm font-semibold text-muted-foreground">
              Offline access until {new Date(leaseExpiresAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
