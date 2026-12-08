import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  location: '/teacher/classes/class-1/students',
  setLocation: vi.fn(),
  viewStudentAccount: vi.fn(),
  viewingStudent: null,
}));

vi.mock('wouter', () => ({
  useLocation: () => [mocks.location, mocks.setLocation],
}));

vi.mock('@/lib/auth', () => ({
  useAuth: () => ({
    viewStudentAccount: mocks.viewStudentAccount,
    viewingStudent: mocks.viewingStudent,
  }),
}));

import { useTeacherStudentAccountActions } from './account-actions';

describe('teacher student account navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.viewStudentAccount.mockResolvedValue({ id: 'student-1', role: 'student', full_name: 'Student' });
  });

  it('saves the current teacher page before opening a student account', async () => {
    const { result } = renderHook(() => useTeacherStudentAccountActions());

    await act(async () => {
      await result.current.viewStudent('student-1');
    });

    expect(localStorage.getItem('mathventure.teacherReturnPath')).toBe('/teacher/classes/class-1/students');
    expect(mocks.setLocation).toHaveBeenCalledWith('/student');
  });
});
