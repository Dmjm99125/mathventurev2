import { useOfflineClassroom } from '@/lib/offline/classroom/useOfflineClassroom';

function statusLabel(status: string): string {
  if (status === 'offline') return 'Offline';
  if (status === 'syncing') return 'Syncing';
  if (status === 'needs-auth') return 'Needs sign-in';
  if (status === 'error') return 'Sync error';
  return 'Online';
}

export function OfflineStatusIndicator() {
  const { status, pendingCount, failedCount, packStatus, mediaStatus } = useOfflineClassroom();
  const currentStatus = status === 'offline'
    ? statusLabel(status)
    : packStatus === 'downloading' || mediaStatus.state === 'downloading'
      ? 'Downloading offline content'
      : packStatus === 'retrying' || mediaStatus.state === 'error'
        ? 'Retrying offline content'
        : statusLabel(status);
  return (
    <div
      aria-live="polite"
      className="flex flex-col items-end justify-center gap-0.5 text-right text-[11px] leading-tight font-bold text-muted-foreground sm:flex-row sm:items-center sm:gap-2 sm:text-xs"
    >
      <span className="whitespace-nowrap">{currentStatus}</span>
      {(pendingCount > 0 || failedCount > 0) && (
        <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5 sm:gap-2">
          {pendingCount > 0 && <span className="whitespace-nowrap">{pendingCount} pending</span>}
          {failedCount > 0 && <span className="whitespace-nowrap">{failedCount} failed</span>}
        </div>
      )}
    </div>
  );
}
