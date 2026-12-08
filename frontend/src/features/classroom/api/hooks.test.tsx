import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OfflineRepository } from '@/lib/offline/classroom/repository';
import { createMemoryStore } from '@/lib/offline/classroom/memoryStore';
import { createOfflineRepository } from '@/lib/offline/classroom/repository';

const mocks = vi.hoisted(() => ({
  listClasses: vi.fn(),
  roster: vi.fn(),
  bootstrapNow: vi.fn(),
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
  api: { classes: { list: mocks.listClasses, roster: mocks.roster } },
}));

vi.mock('@/lib/offline/classroom/useOfflineClassroom', () => ({
  useOfflineClassroom: mocks.useOfflineClassroom,
}));

import { useClasses, useClassRoster, useStudentClassroom, useTeacherClassroom } from './hooks';

describe('classroom offline fallback', () => {
  let previousOnline: boolean;

  beforeEach(() => {
    vi.clearAllMocks();
    previousOnline = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    mocks.useAuth.mockReturnValue({
      user: { id: 'teacher-1', role: 'teacher', full_name: 'Teacher' },
      isLoading: false,
    });
    mocks.useOfflineClassroom.mockReturnValue({
      bootstrapNow: mocks.bootstrapNow,
      repository: {
        readCollection: vi.fn(async (collection: string) => collection === 'classrooms'
          ? [{ id: 'class-1', name: 'Offline Class', created_at: '2026-11-21T00:00:00.000Z', archived_at: null }]
          : []),
        getOutbox: vi.fn().mockResolvedValue([]),
      } as unknown as OfflineRepository,
    });
    mocks.listClasses.mockRejectedValue(new TypeError('Failed to fetch'));
    mocks.roster.mockRejectedValue(new TypeError('Failed to fetch'));
    mocks.bootstrapNow.mockResolvedValue(undefined);
    mocks.restoreOfflineSession.mockResolvedValue({ id: 'teacher-1', role: 'teacher', full_name: 'Teacher' });
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: previousOnline });
  });

  it('uses the cached classroom when the browser reports online but the server fetch fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useTeacherClassroom('class-1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      classroom: expect.objectContaining({ id: 'class-1', name: 'Offline Class' }),
    });
  });

  it('uses the cached teacher class list when the browser reports online but the server fetch fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useClasses(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      classes: [expect.objectContaining({ id: 'class-1', name: 'Offline Class' })],
      archivedClasses: [],
    });
  });

  it('loads the saved class list after validating an offline session when auth context is empty', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useClasses(), { wrapper });

    await waitFor(() => expect(result.current.data?.classes[0]?.name).toBe('Pilot Testing'));
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
  });

  it('keeps a classroom loaded online available from IndexedDB after disconnecting', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.listClasses.mockResolvedValue({
      classes: [{
        id: 'class-online-1',
        name: 'Year 5',
        createdAt: '2026-11-21T00:00:00.000Z',
        archivedAt: null,
        studentCount: 24,
      }],
      archivedClasses: [],
    });

    const onlineClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={onlineClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useClasses(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.bootstrapNow).toHaveBeenCalledOnce();
    expect(mocks.bootstrapNow).toHaveBeenCalledWith({
      teacherId: 'teacher-1',
      authenticatedRequest: true,
    });

    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const offlineClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const offlineWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={offlineClient}>{children}</QueryClientProvider>
    );
    const offlineClassroom = renderHook(() => useTeacherClassroom('class-online-1'), { wrapper: offlineWrapper });

    await waitFor(() => expect(offlineClassroom.result.current.isSuccess).toBe(true));
    expect(offlineClassroom.result.current.data?.classroom).toEqual(expect.objectContaining({
      id: 'class-online-1',
      name: 'Year 5',
    }));
    expect(mocks.listClasses).toHaveBeenCalledOnce();
  });

  it('restores cached classrooms offline when the auth context has not restored yet', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.classroom?.name).toBe('Pilot Testing'));
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
    expect(mocks.listClasses).not.toHaveBeenCalled();
  });

  it('opens the saved classroom when the network fails but the browser still reports online', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.classroom?.name).toBe('Pilot Testing'));
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
  });

  it('loads the saved class roster when auth context is empty and online requests fail', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useClassRoster('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0]?.students).toEqual([]);
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
  });

  it('restores the cached teacher class list offline when the auth context has not restored yet', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [
      { id: 'pilot-class-1', name: 'Pilot Testing', created_at: '2026-11-21T00:00:00.000Z', archived_at: null },
      { id: 'test-class-1', name: 'Test Class', created_at: '2026-11-21T00:00:00.000Z', archived_at: null },
    ]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useClasses(), { wrapper });

    await waitFor(() => expect(result.current.data?.classes.map((classroom) => classroom.name)).toEqual(['Pilot Testing', 'Test Class']));
    expect(mocks.restoreOfflineSession).toHaveBeenCalledWith({ online: false });
    expect(mocks.listClasses).not.toHaveBeenCalled();
  });

  it('uses the retained teacher profile when the active view is still a student after returning offline', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({
      user: { id: 'student-1', role: 'student', full_name: 'Student' },
      teacherUser: { id: 'teacher-1', role: 'teacher', full_name: 'Teacher' },
      isLoading: false,
    });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.classroom?.name).toBe('Pilot Testing'));
    expect(mocks.listClasses).not.toHaveBeenCalled();
  });

  it('does not expose cached classroom data without a valid offline session', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });
    mocks.restoreOfflineSession.mockRejectedValue(new Error('Offline teacher sign-in is required.'));
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('Offline teacher sign-in is required.'));
    expect(result.current.data).toBeUndefined();
  });

  it('does not expose cached classroom data when offline-session validation fails despite an online signal', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'pilot-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.useAuth.mockReturnValue({ user: null, isLoading: false });
    mocks.restoreOfflineSession.mockRejectedValue(new Error('Offline teacher sign-in is required.'));

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('pilot-class-1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(mocks.listClasses).toHaveBeenCalledOnce();
  });

  it('reports the requested and saved IDs when an offline classroom lookup misses', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    await repository.putSnapshot('classrooms', [{
      id: 'saved-class-1',
      name: 'Pilot Testing',
      created_at: '2026-11-21T00:00:00.000Z',
      archived_at: null,
    }]);
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTeacherClassroom('requested-class-1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toContain('requested-class-1');
    expect(result.current.error?.message).toContain('saved-class-1');
  });

  it('caches a classroom opened directly online for a later offline revisit', async () => {
    const repository = createOfflineRepository(createMemoryStore());
    mocks.useOfflineClassroom.mockReturnValue({ repository, bootstrapNow: mocks.bootstrapNow });
    mocks.listClasses.mockResolvedValue({
      classes: [{
        id: 'class-direct-1',
        name: 'Year 6',
        createdAt: '2026-11-21T00:00:00.000Z',
        archivedAt: null,
        studentCount: 18,
      }],
      archivedClasses: [],
    });

    const onlineClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const onlineWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={onlineClient}>{children}</QueryClientProvider>
    );
    const onlineClassroom = renderHook(() => useTeacherClassroom('class-direct-1'), { wrapper: onlineWrapper });
    await waitFor(() => expect(onlineClassroom.result.current.data?.classroom?.id).toBe('class-direct-1'));

    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const offlineClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const offlineWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={offlineClient}>{children}</QueryClientProvider>
    );
    const offlineClassroom = renderHook(() => useTeacherClassroom('class-direct-1'), { wrapper: offlineWrapper });

    await waitFor(() => expect(offlineClassroom.result.current.data?.classroom?.name).toBe('Year 6'));
    expect(mocks.listClasses).toHaveBeenCalledOnce();
  });

  it('keeps an empty cached roster usable when the browser reports online but the server fetch fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useClassRoster('class-1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      pages: [{ students: [], page: { nextCursor: null, hasMore: false } }],
      pageParams: [null],
    });
  });

  it('uses the cached student classroom when the class-list fetch fails', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: 'student-1', role: 'student', full_name: 'Student' },
      isLoading: false,
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useStudentClassroom(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.classroom).toEqual(expect.objectContaining({ id: 'class-1' }));
  });

  it('uses the cached student class list when the class-list fetch fails', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: 'student-1', role: 'student', full_name: 'Student' },
      isLoading: false,
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useClasses(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.classes).toEqual([expect.objectContaining({ id: 'class-1' })]);
  });
});
