import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  loadAuthSession: vi.fn(),
  returnToTeacherAccount: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  resetActiveAuthClient: vi.fn(),
  setActiveAuthClient: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

vi.mock('@/lib/supabase/student-client', () => ({
  studentSupabase: {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

vi.mock('@/lib/auth/auth', () => ({
  getProfile: vi.fn(),
  offlineSignIn: vi.fn(),
  readOfflineSession: vi.fn(),
  readOfflineViewingStudent: vi.fn(),
  restoreOfflineSession: vi.fn(),
  returnToTeacherAccount: mocks.returnToTeacherAccount,
  viewStudentAccount: vi.fn(),
}));

vi.mock('@/lib/auth/profile', () => ({ profileFromAuthSession: vi.fn() }));
vi.mock('@features/auth/session/service', () => ({ loadAuthSession: mocks.loadAuthSession }));

import { AuthProvider } from './provider';
import { useAuth } from './context';

function AuthStateProbe() {
  const auth = useAuth();
  return (
    <>
      <p data-testid="active-role">{auth.user?.role ?? 'none'}</p>
      <button type="button" onClick={() => void auth.returnToTeacherAccount('secret')}>
        Return to teacher
      </button>
    </>
  );
}

describe('AuthProvider offline student return', () => {
  it('adopts the restored teacher profile before returning to the teacher route', async () => {
    const teacher = { id: 'teacher-1', role: 'teacher' as const, full_name: 'Teacher' };
    const student = { id: 'student-1', role: 'student' as const, full_name: 'Student' };
    mocks.loadAuthSession.mockResolvedValue({
      teacherUser: null,
      viewingStudent: student,
      useStudentAuthClient: true,
      hasOnlineTeacherSession: false,
    });
    mocks.returnToTeacherAccount.mockResolvedValue(teacher);

    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
    render(<AuthStateProbe />, { wrapper });

    await waitFor(() => expect(screen.getByTestId('active-role')).toHaveTextContent('student'));
    fireEvent.click(screen.getByRole('button', { name: 'Return to teacher' }));

    await waitFor(() => expect(screen.getByTestId('active-role')).toHaveTextContent('teacher'));
    expect(mocks.returnToTeacherAccount).toHaveBeenCalledWith('secret');
  });
});
