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

export function shouldApplyTeacherAuthStateChange(event: string, profile: UserProfile | null): boolean {
  return event !== 'INITIAL_SESSION' || profile !== null;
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
