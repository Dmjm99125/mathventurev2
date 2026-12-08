'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';

import { isTauriRuntime } from '@/lib/offline/sqlite/platform';
import { registerPwaServiceWorker } from '@/lib/pwa/registerServiceWorker';

const ExistingApplication = dynamic(() => import('../App'), {
  ssr: false,
  loading: () => <div aria-label="Loading MathVenture" role="status" />,
});

export function NextClientApp() {
  useEffect(() => {
    void registerPwaServiceWorker({
      serviceWorker: navigator.serviceWorker,
      isTauri: isTauriRuntime(),
      isDevelopment: process.env.NODE_ENV === 'development',
      reload: () => window.location.reload(),
    });
  }, []);

  return <ExistingApplication />;
}
