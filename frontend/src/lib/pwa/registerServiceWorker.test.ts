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

  it('reloads an existing PWA once when its controller updates', async () => {
    const registration = { scope: '/' } as ServiceWorkerRegistration;
    const listeners = new Map<string, EventListener>();
    const serviceWorker = {
      controller: {},
      register: vi.fn().mockResolvedValue(registration),
      addEventListener: vi.fn((type: string, listener: EventListener) => listeners.set(type, listener)),
    } as unknown as ServiceWorkerContainer;
    const reload = vi.fn();

    await registerPwaServiceWorker({ serviceWorker, isTauri: false, isDevelopment: false, reload });
    const controllerChange = listeners.get('controllerchange');
    if (!controllerChange) throw new Error('Expected a controllerchange listener.');
    controllerChange(new Event('controllerchange'));

    expect(reload).toHaveBeenCalledOnce();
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
