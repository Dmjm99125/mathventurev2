import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { isAuthReadyForData } from '@features/auth/model/session-state';
import type { StudentDashboard, TeacherDashboard } from '@/lib/api/client';
import { api } from '@/lib/api/client';
import { useOfflineClassroom } from '@/lib/offline/classroom/useOfflineClassroom';
import { hasOfflineClassroom, readOfflineClassroom } from '@/lib/offline/classroom/queries';
import {
  buildOfflineStudentDashboard,
  buildOfflineTeacherDashboard,
} from '@/lib/offline/classroom/reports';
import { dashboardKeys } from '@infrastructure/api/queryKeys';
import { loadOnlineFirst } from '@infrastructure/api/online-first';
import { getActiveStudentPrincipalId } from '@infrastructure/api/transport';

function browserIsOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function useStudentDashboard() {
  const { user, isViewingStudent, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();
  const offlineOnlyStudentView = Boolean(isViewingStudent) && user?.role === 'student'
    && getActiveStudentPrincipalId() !== user.id;

  return useQuery<StudentDashboard>({
    queryKey: dashboardKeys.student(user?.id ?? null),
    queryFn: async () => {
      return loadOnlineFirst({
        isOffline: browserIsOffline() || offlineOnlyStudentView,
        readCache: async () => {
          const allAttempts = await repository.readCollection('attempts');
          const attempts = user?.role === 'student'
            ? allAttempts.filter((attempt) => String(attempt.student_id ?? attempt.studentId ?? '') === user.id)
            : allAttempts;
          const hasClassroom = user?.role === 'student'
            ? Boolean(await readOfflineClassroom(repository, 'student', undefined, user.id))
            : await hasOfflineClassroom(repository);
          if (!attempts.length && !hasClassroom && !browserIsOffline() && !offlineOnlyStudentView) return null;
          return buildOfflineStudentDashboard(attempts);
        },
        readServer: () => api.dashboard.student(),
      });
    },
    enabled: isAuthReadyForData(isLoading, user),
  });
}

export function useTeacherDashboard() {
  const { user, teacherUser, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();
  const teacherActor = teacherUser?.role === 'teacher' ? teacherUser : user;

  return useQuery<TeacherDashboard>({
    queryKey: dashboardKeys.teacher(),
    queryFn: async () => {
      return loadOnlineFirst({
        isOffline: browserIsOffline(),
        readCache: async () => {
          const [classrooms, students, attempts] = await Promise.all([
            repository.readCollection('classrooms'),
            repository.readCollection('classStudents'),
            repository.readCollection('attempts'),
          ]);
          if (!classrooms.length && !browserIsOffline()) return null;
          return buildOfflineTeacherDashboard(classrooms, students, attempts);
        },
        readServer: () => api.dashboard.teacher(),
      });
    },
    enabled: isAuthReadyForData(isLoading, teacherActor),
  });
}
