'use client';

import dynamic from 'next/dynamic';

const ExistingApplication = dynamic(() => import('../App'), {
  ssr: false,
  loading: () => <div aria-label="Loading MathVenture" role="status" />,
});

export function NextClientApp() {
  return <ExistingApplication />;
}
