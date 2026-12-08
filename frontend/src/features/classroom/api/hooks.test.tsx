import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OfflineRepository } from '@/lib/offline/classroom/repository';

const mocks = vi.hoisted(() => ({
  listClasses: vi.fn(),
  roster: vi.fn(),
  useAuth: vi.fn(),
  useOfflineClassroom: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  useAuth: mocks.useAuth,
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
      repository: {
        readCollection: vi.fn(async (collection: string) => collection === 'classrooms'
          ? [{ id: 'class-1', name: 'Offline Class', created_at: '2026-11-21T00:00:00.000Z', archived_at: null }]
          : []),
        getOutbox: vi.fn().mockResolvedValue([]),
      } as unknown as OfflineRepository,
    });
    mocks.listClasses.mockRejectedValue(new TypeError('Failed to fetch'));
    mocks.roster.mockRejectedValue(new TypeError('Failed to fetch'));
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

  it('resolves the student classroom by membership across multiple cached classrooms', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: 'student-2', role: 'student', full_name: 'Student Two' },
      isLoading: false,
    });
    mocks.useOfflineClassroom.mockReturnValue({
      repository: {
        readCollection: vi.fn(async (collection: string) => {
          if (collection === 'classrooms') {
            return [
              { id: 'class-1', teacher_id: 'teacher-1', name: 'Morning', created_at: '2026-11-21T00:00:00.000Z' },
              { id: 'class-2', teacher_id: 'teacher-1', name: 'Afternoon', created_at: '2026-11-22T00:00:00.000Z' },
            ];
          }
          if (collection === 'classStudents') {
            return [
              { id: 'student-1', student_id: 'student-1', class_id: 'class-1', joined_at: '2026-11-21T01:00:00.000Z' },
              { id: 'student-2', student_id: 'student-2', class_id: 'class-2', joined_at: '2026-11-22T01:00:00.000Z' },
            ];
          }
          if (collection === 'profiles') {
            return [{ id: 'teacher-1', role: 'teacher', full_name: 'Ms. Rivera' }];
          }
          return [];
        }),
        getOutbox: vi.fn().mockResolvedValue([]),
      } as unknown as OfflineRepository,
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useStudentClassroom(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.classroom).toEqual({
      id: 'class-2',
      teacherName: 'Ms. Rivera',
      joinedAt: '2026-11-22T01:00:00.000Z',
    });
  });

  it('preserves teacher classroom reads using teacherUser when viewing a student offline', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    mocks.useAuth.mockReturnValue({
      user: { id: 'student-1', role: 'student', full_name: 'Student' },
      teacherUser: { id: 'teacher-1', role: 'teacher', full_name: 'Teacher' },
      isLoading: false,
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useTeacherClassroom('class-1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      classroom: expect.objectContaining({ id: 'class-1', name: 'Offline Class' }),
    });
    expect(mocks.listClasses).not.toHaveBeenCalled();
  });
});
