export type ServiceWorkerRegistrationOptions = {
  serviceWorker?: ServiceWorkerContainer;
  isTauri: boolean;
  isDevelopment: boolean;
  reload?: () => void;
};

export async function registerPwaServiceWorker({
  serviceWorker,
  isTauri,
  isDevelopment,
  reload,
}: ServiceWorkerRegistrationOptions): Promise<ServiceWorkerRegistration | undefined> {
  if (!serviceWorker || isTauri) return undefined;

  if (isDevelopment) {
    const hadController = Boolean(serviceWorker.controller);
    const registrations = await serviceWorker.getRegistrations();
    const results = await Promise.all(registrations.map((registration) => registration.unregister()));
    if (hadController && results.some(Boolean)) reload?.();
    return undefined;
  }

  return serviceWorker.register('/sw.js', { scope: '/' });
}
