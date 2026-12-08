import {
  AlertCircle,
  CheckCircle2,
  Download,
  HardDriveDownload,
  ChevronDown,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { InstallAppAction } from '@/components/pwa/InstallAppAction';
import { useFreePlayOffline } from '@/hooks/useFreePlayOffline';

function formatBytes(bytes: number): string {
  if (bytes <= 0) {
    return 'Full library';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function progressPercent(completed: number, total: number): number {
  if (!total) {
    return 0;
  }
  return Math.min(100, Math.round((completed / total) * 100));
}

export function FreePlayOfflinePanel() {
  const { status, isLoading, isSupported, errorMessage, download, cancel, retry } = useFreePlayOffline();
  const percent = progressPercent(status.completedBytes, status.totalBytes);

  const handleDownload = () => {
    void download().catch(() => undefined);
  };

  const handleRetry = () => {
    void retry().catch(() => undefined);
  };

  return (
    <details className="group w-full max-w-3xl overflow-hidden rounded-[28px] border-4 border-white/80 bg-white/95 text-left shadow-[0_18px_50px_rgba(34,94,49,0.12)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 font-extrabold text-foreground marker:hidden [&::-webkit-details-marker]:hidden md:p-5">
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-jungle-yellow text-jungle-green">
            <HardDriveDownload className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="truncate">For parents: Offline library</span>
        </span>
        <ChevronDown className="h-6 w-6 shrink-0 text-primary transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>

      <section aria-labelledby="free-play-offline-title" className="border-t-2 border-sky-100">
      <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.72fr)] md:p-7">
        <div>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-jungle-yellow text-jungle-green">
              <HardDriveDownload className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-primary">Offline library</p>
              <h2 id="free-play-offline-title" className="mt-1 text-2xl font-display font-extrabold text-foreground md:text-3xl">
                Keep Free Play ready without internet.
              </h2>
            </div>
          </div>
          <p className="mt-5 max-w-xl text-base font-semibold leading-7 text-muted-foreground">
            Signed-in teacher accounts download the complete lesson and game media library automatically. Guests can save every Free Play image, sound, and video here.
          </p>

          {!isSupported ? (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-slate-100 p-4 text-sm font-bold text-slate-700" role="status">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage ?? 'Offline Free Play is not supported in this browser.'}</span>
            </div>
          ) : status.state === 'not-downloaded' ? (
            <div className="mt-5 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button variant="jungle" size="lg" className="w-full sm:w-auto" onClick={handleDownload} disabled={isLoading}>
                <Download className="mr-2 h-5 w-5" aria-hidden="true" />
                Download Free Play for offline
              </Button>
              <span className="text-sm font-bold text-muted-foreground">One download for the full library</span>
            </div>
          ) : status.state === 'downloading' ? (
            <div className="mt-5 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="text-lg font-extrabold text-foreground">Saving Free Play</p>
                  <p className="text-sm font-bold text-muted-foreground" aria-live="polite">
                    {status.totalFiles ? `${status.completedFiles.toLocaleString()} of ${status.totalFiles.toLocaleString()} files` : 'Preparing the library list…'}
                  </p>
                </div>
                <span className="text-3xl font-display font-extrabold tabular-nums text-primary">{percent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Free Play offline download progress"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-4 overflow-hidden rounded-full bg-sky-100"
              >
                <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
              </div>
              <div className="flex flex-col items-stretch gap-3 text-sm font-bold text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>{formatBytes(status.completedBytes)} saved{status.totalBytes ? ` of ${formatBytes(status.totalBytes)}` : ''}</span>
                <Button variant="ghost" size="sm" onClick={() => void cancel()}>
                  <X className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Pause download
                </Button>
              </div>
            </div>
          ) : status.state === 'ready' ? (
            <div className="mt-5 flex min-w-0 items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800" role="status">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-extrabold">Offline ready</p>
                <p className="mt-1 text-sm font-semibold">Free Play can open with no internet on this device.</p>
              </div>
            </div>
          ) : status.state === 'update-available' ? (
            <div className="mt-5 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <p className="w-full text-lg font-extrabold text-foreground">Update available</p>
              <Button variant="jungle" size="lg" className="w-full sm:w-auto" onClick={handleDownload}>
                <RefreshCw className="mr-2 h-5 w-5" aria-hidden="true" />
                Download update
              </Button>
              <span className="text-sm font-bold text-muted-foreground">Your current offline library stays usable while it updates.</span>
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center" role="alert">
              <div className="flex min-w-0 items-start gap-3 rounded-2xl bg-rose-50 p-4 text-rose-800">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-sm font-bold">{errorMessage ?? status.errorMessage ?? 'The download stopped before it finished.'}</span>
              </div>
              <Button variant="outline" size="md" className="w-full sm:w-auto" onClick={handleRetry}>
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                Retry download
              </Button>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-2xl bg-sky-50 p-5">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-primary">What gets saved</p>
            <p className="mt-3 text-4xl font-display font-extrabold tabular-nums text-foreground">
              {formatBytes(status.totalBytes)}
            </p>
            <p className="mt-1 text-sm font-bold leading-6 text-muted-foreground">
              {status.totalFiles ? `${status.totalFiles.toLocaleString()} images, sounds, and videos` : 'The complete Free Play media library'}
            </p>
          </div>
          <p className="mt-6 text-sm font-semibold leading-6 text-muted-foreground">
            Classroom quizzes and progress save offline after sign-in and sync automatically when you reconnect.
          </p>
        </div>
      </div>

      <div className="border-t-2 border-sky-100 px-5 pb-5 md:px-7 md:pb-7">
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl bg-sky-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-extrabold text-foreground">Install MathVenture</p>
            <p className="mt-1 text-sm font-semibold leading-6 text-muted-foreground">
              Keep the app one tap away; this is separate from saving Free Play media.
            </p>
          </div>
          <InstallAppAction showFallback className="w-full sm:w-auto" />
        </div>
      </div>
      </section>
    </details>
  );
}
