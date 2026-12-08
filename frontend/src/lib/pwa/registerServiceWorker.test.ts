import { describe, expect, it, vi } from 'vitest';

import { registerPwaServiceWorker } from './registerServiceWorker';

describe('PWA service worker registration', () => {
  it('registers the stable root worker in production on the web', async () => {
    const registration = { scope: '/' } as ServiceWorkerRegistration;
    const register = vi.fn().mockResolvedValue(registration);
    const serviceWorker = { register } as unknown as ServiceWorkerContainer;

    await expect(registerPwaServiceWorker({ serviceWorker, isTauri: false, isDevelopment: false }))
      .resolves.toBe(registration);
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
  });

  it('does not register a browser service worker in Tauri', async () => {
    const register = vi.fn();
    const serviceWorker = { register } as unknown as ServiceWorkerContainer;

    await expect(registerPwaServiceWorker({ serviceWorker, isTauri: true, isDevelopment: false }))
      .resolves.toBeUndefined();
    expect(register).not.toHaveBeenCalled();
  });

  it('removes only development registrations and reloads a controlled page', async () => {
    const unregister = vi.fn().mockResolvedValue(true);
    const getRegistrations = vi.fn().mockResolvedValue([{ unregister }]);
    const serviceWorker = { controller: {}, getRegistrations } as unknown as ServiceWorkerContainer;
    const reload = vi.fn();

    await expect(registerPwaServiceWorker({
      serviceWorker,
      isTauri: false,
      isDevelopment: true,
      reload,
    })).resolves.toBeUndefined();
    expect(unregister).toHaveBeenCalledOnce();
    expect(reload).toHaveBeenCalledOnce();
  });
});
