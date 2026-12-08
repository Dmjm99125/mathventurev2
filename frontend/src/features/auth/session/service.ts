import type { UserProfile } from '@/lib/auth/profile';

export type AuthSessionResult = {
  teacherUser: UserProfile | null;
  viewingStudent: UserProfile | null;
  useStudentAuthClient: boolean;
  studentPrincipalId?: string | null;
};

export type AuthSessionDependencies = {
  isOffline: boolean;
  getProfile: () => Promise<UserProfile | null>;
  getStudentSession: () => Promise<{ session: unknown }>;
  readOfflineSession: () => Promise<UserProfile | null>;
  readOfflineViewingStudent: () => Promise<UserProfile | null>;
  restoreOfflineSession: (options: { online: false }) => Promise<UserProfile | null>;
  profileFromSession: (session: unknown) => UserProfile | null;
};

export async function loadAuthSession({
  isOffline,
  getProfile,
  getStudentSession,
  readOfflineSession,
  readOfflineViewingStudent,
  restoreOfflineSession,
  profileFromSession,
}: AuthSessionDependencies): Promise<AuthSessionResult> {
  if (isOffline) {
    const [offlineSession, selectedStudent] = await Promise.all([
      restoreOfflineSession({ online: false }),
      readOfflineViewingStudent(),
    ]);
    return {
      teacherUser: offlineSession,
      viewingStudent: offlineSession && selectedStudent?.role === 'student' ? selectedStudent : null,
      useStudentAuthClient: offlineSession !== null && selectedStudent?.role === 'student',
    };
  }

  const [profileResult, studentSessionResult, offlineSession, offlineViewingStudent] = await Promise.all([
    getProfile().then((profile) => ({ profile }), (error: unknown) => ({ error })),
    getStudentSession().catch(() => ({ session: null })),
    readOfflineSession().catch(() => null),
    readOfflineViewingStudent().catch(() => null),
  ]);

  if ('error' in profileResult) {
    const teacherUser = await restoreOfflineSession({ online: false }).catch(() => offlineSession);
    const viewingStudent = teacherUser && offlineViewingStudent?.role === 'student'
      ? offlineViewingStudent
      : null;
    return {
      teacherUser,
      viewingStudent,
      useStudentAuthClient: false,
      studentPrincipalId: null,
    };
  }

  const { profile } = profileResult;
  const teacherUser = profile?.role === 'teacher' ? profile : offlineSession;
  const studentProfile = profileFromSession(studentSessionResult.session);
  const selectedStudent = studentProfile?.role === 'student'
    ? studentProfile
    : offlineViewingStudent?.role === 'student'
      ? offlineViewingStudent
      : null;
  const viewingStudent = teacherUser && selectedStudent ? selectedStudent : null;
  const hasMatchingStudentSession = Boolean(
    viewingStudent && studentProfile?.role === 'student' && studentProfile.id === viewingStudent.id,
  );

  return {
    teacherUser,
    viewingStudent,
    useStudentAuthClient: hasMatchingStudentSession,
    studentPrincipalId: hasMatchingStudentSession ? studentProfile!.id : null,
  };
}
