import type { UserProfile } from '@/lib/auth/profile';

export type AuthViewState = {
  user: UserProfile | null;
  teacherUser: UserProfile | null;
  viewingStudent: UserProfile | null;
  isViewingStudent: boolean;
};

export function isAuthReadyForData(
  isLoading: boolean,
  user: { id: string } | null,
): boolean {
  return !isLoading && user !== null;
}

export function shouldApplyTeacherAuthStateChange(
  event: string,
  profile: UserProfile | null,
  isOffline: boolean,
): boolean {
  if (profile?.role === 'teacher') return true;
  if (event === 'INITIAL_SESSION' || isOffline) return false;
  return event === 'SIGNED_OUT';
}

export function shouldApplyStudentAuthStateChange(profile: UserProfile | null): boolean {
  return profile?.role === 'student';
}

export function buildAuthViewState(
  teacherUser: UserProfile | null,
  viewingStudent: UserProfile | null,
): AuthViewState {
  return {
    user: viewingStudent ?? teacherUser,
    teacherUser,
    viewingStudent,
    isViewingStudent: viewingStudent !== null,
  };
}
