import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OfflineRepository } from '@/lib/offline/classroom/repository';

const mocks = vi.hoisted(() => ({
  overview: vi.fn(),
  restoreOfflineSession: vi.fn(),
  useAuth: vi.fn(),
  useOfflineClassroom: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  useAuth: mocks.useAuth,
}));

vi.mock('@/lib/auth/auth', () => ({
  restoreOfflineSession: mocks.restoreOfflineSession,
}));

vi.mock('@/lib/api/client', () => ({
  api: { reports: { overview: mocks.overview } },
}));

vi.mock('@/lib/offline/classroom/useOfflineClassroom', () => ({
  useOfflineClassroom: mocks.useOfflineClassroom,
}));

import { useTeacherReportsOverview } from './hooks';

describe('teacher reports offline fallback', () => {
  let previousOnline: boolean;

  beforeEach(() => {
    vi.clearAllMocks();
    previousOnline = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });
    mocks.useOfflineClassroom.mockReturnValue({
      repository: {
        readCollection: vi.fn(async (collection: string) => collection === 'classrooms'
          ? [{ id: 'pilot-class-1', name: 'Pilot Testing', join_code: 'PILOT', archived_at: null }]
          : []),
      } as unknown as OfflineRepository,
    });
    mocks.restoreOfflineSession.mockResolvedValue({ id: 'teacher-1', role: 'teacher', full_name: 'Teacher' });
    mocks.overview.mockRejectedValue(new TypeError('Failed to fetch'));
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: previousOnline });
  });

  it('loads the saved classroom report when auth context is empty and online requests fail', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherReportsOverview('pilot-class-1', '30d'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeDefined();
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
  });
});
