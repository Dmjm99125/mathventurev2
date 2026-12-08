import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { resolveOfflineReadUser } from '@/lib/auth/offline-read';
import { isAuthReadyForData } from '@features/auth/model/session-state';
import {
  api,
  type StudentClassSummary,
  type StudentClassroomSummary,
  type TeacherClassSummary,
  type TeacherClassroomSummary,
  type TeacherClassesListResponse,
} from '@/lib/api/client';
import type { TeacherAddStudentDraft, TeacherAddStudentsResult } from '@/lib/teacher/add-students';
import { useOfflineClassroom } from '@/lib/offline/classroom/useOfflineClassroom';
import type { OfflineRepository } from '@/lib/offline/classroom/repository';
import {
  addOfflineStudents,
  createOfflineClass,
  removeOfflineStudent,
  renameOfflineClass,
} from '@/lib/offline/classroom/mutations';
import { requireOnlineOnly } from '@/lib/offline/onlineOnly';
import { mergePendingTeacherClasses, readOfflineClassroom, readOfflineTeacherClasses, readOfflineRoster, readPendingClassMutationIds } from '@/lib/offline/classroom/queries';
import { classroomKeys, dashboardKeys } from '@infrastructure/api/queryKeys';
import { loadOnlineFirst } from '@infrastructure/api/online-first';
import {
  invalidateClassChanged,
  invalidateClassCreated,
  invalidateRosterChanged,
  invalidateStudentJoined,
} from '@infrastructure/api/invalidation';

function browserIsOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function cacheTeacherClassrooms(repository: OfflineRepository, classrooms: TeacherClassSummary[]) {
  if (classrooms.length === 0) return;
  try {
    await repository.putSnapshot('classrooms', classrooms.map((classroom) => ({
      id: classroom.id,
      name: classroom.name,
      created_at: classroom.createdAt,
      archived_at: classroom.archivedAt,
    })));
  } catch (error) {
    console.warn('Could not save the online classroom list for offline use.', error);
  }
}

function toLegacyClassesResponse(input: {
  classroom: { id: string; createdAt: string; studentCount: number } | StudentClassroomSummary | null;
}): { classes: (TeacherClassSummary | StudentClassSummary)[] } {
  if (!input.classroom) return { classes: [] };

  if ('teacherName' in input.classroom) {
    return {
      classes: [{
        id: input.classroom.id,
        name: 'Classroom',
        teacherName: input.classroom.teacherName,
        joinedAt: input.classroom.joinedAt,
      }],
    };
  }

  return {
    classes: [{
      id: input.classroom.id,
      name: 'Classroom',
      createdAt: input.classroom.createdAt,
      archivedAt: null,
      studentCount: input.classroom.studentCount,
    }],
  };
}

export function useClasses() {
  const { user, teacherUser, isLoading } = useAuth();
  const { repository, bootstrapNow } = useOfflineClassroom();

  return useQuery({
    queryKey: classroomKeys.all(),
    queryFn: async () => {
      const activeUser = await resolveOfflineReadUser(
        teacherUser?.role === 'teacher' ? teacherUser : user?.role === 'teacher' ? user : null,
      );
      if (activeUser) {
        if (activeUser.role === 'teacher') {
          const cachedClasses = await readOfflineTeacherClasses(repository);
          const pendingClassIds = new Set(await readPendingClassMutationIds(repository));
          if (browserIsOffline()) {
            return {
              classes: cachedClasses.filter((classroom) => classroom.archivedAt === null),
              archivedClasses: cachedClasses.filter((classroom) => classroom.archivedAt !== null),
            } satisfies TeacherClassesListResponse;
          }
          return loadOnlineFirst({
            isOffline: false,
            readCache: async () => cachedClasses.length > 0 ? {
              classes: cachedClasses.filter((classroom) => classroom.archivedAt === null),
              archivedClasses: cachedClasses.filter((classroom) => classroom.archivedAt !== null),
            } satisfies TeacherClassesListResponse : null,
            readServer: async () => {
              const serverData = await api.classes.list();
              const remote = {
                classes: serverData.classes ?? [],
                archivedClasses: serverData.archivedClasses ?? [],
              } satisfies TeacherClassesListResponse;
              const result = pendingClassIds.size > 0
                ? mergePendingTeacherClasses(cachedClasses, remote, pendingClassIds)
                : remote;
              await cacheTeacherClassrooms(repository, [...result.classes, ...result.archivedClasses]);
              void bootstrapNow({ teacherId: activeUser.id, authenticatedRequest: true }).catch(() => undefined);
              return result;
            },
          });
        }
        const cached = await readOfflineClassroom(repository, activeUser.role);
        return loadOnlineFirst({
          isOffline: browserIsOffline(),
          readCache: async () => cached || browserIsOffline() ? toLegacyClassesResponse({ classroom: cached }) : null,
          readServer: async () => {
            const data = await api.classes.list();
            return toLegacyClassesResponse({ classroom: data.classroom ?? null });
          },
        });
      }
      const data = await api.classes.list();
      if (data.classes) {
        return {
          classes: data.classes,
          archivedClasses: data.archivedClasses ?? [],
        } satisfies TeacherClassesListResponse;
      }
      return toLegacyClassesResponse({ classroom: data.classroom ?? null });
    },
    enabled: !isLoading || browserIsOffline(),
  });
}

export function useTeacherClassroom(classId?: string) {
  const { user, teacherUser, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();

  return useQuery({
    queryKey: classroomKeys.teacher(classId ?? null),
    queryFn: async () => {
      if (!classId) return { classroom: null };
      const activeUser = await resolveOfflineReadUser(
        teacherUser?.role === 'teacher' ? teacherUser : user?.role === 'teacher' ? user : null,
      );
      if (activeUser?.role === 'teacher') {
        const cached = await readOfflineClassroom(repository, 'teacher', classId);
        const cachedTeacher = cached && 'studentCount' in cached ? cached as TeacherClassSummary : null;
        const pendingClassIds = new Set(await readPendingClassMutationIds(repository));
        if (browserIsOffline()) {
          if (!cachedTeacher || cachedTeacher.id !== classId) {
            const savedClassIds = (await repository.readCollection('classrooms'))
              .flatMap((classroom) => typeof classroom.id === 'string' ? [classroom.id] : []);
            throw new Error(`Offline classroom lookup missed ID ${classId}. Saved classroom IDs: ${savedClassIds.join(', ') || 'none'}.`);
          }
          return { classroom: cachedTeacher };
        }
        if (pendingClassIds.has(classId)) return { classroom: cachedTeacher && cachedTeacher.id === classId ? cachedTeacher : null };

        const data = await loadOnlineFirst<TeacherClassesListResponse>({
          isOffline: false,
          readCache: async () => {
            if (!cachedTeacher || cachedTeacher.id !== classId) return null;
            return cachedTeacher.archivedAt
              ? { classes: [], archivedClasses: [cachedTeacher] }
              : { classes: [cachedTeacher], archivedClasses: [] };
          },
          readServer: async () => {
            const serverData = await api.classes.list();
            const result = {
              classes: serverData.classes ?? [],
              archivedClasses: serverData.archivedClasses ?? [],
            };
            await cacheTeacherClassrooms(repository, [...result.classes, ...result.archivedClasses]);
            return result;
          },
        });
        const classrooms = [...(data.classes ?? []), ...(data.archivedClasses ?? [])];
        return { classroom: classrooms.find((classroom) => classroom.id === classId) ?? null };
      }
      const data = await api.classes.list();
      const classrooms = [...(data.classes ?? []), ...(data.archivedClasses ?? [])];
      return { classroom: classrooms.find((classroom) => classroom.id === classId) ?? null };
    },
    enabled: Boolean(classId) && (!isLoading || browserIsOffline()),
  });
}

export function useStudentClassroom() {
  const { user, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();

  return useQuery({
    queryKey: classroomKeys.student(),
    queryFn: async () => {
      if (user) {
        const cached = await readOfflineClassroom(repository, 'student');
        return loadOnlineFirst({
          isOffline: browserIsOffline(),
          readCache: async () => cached || browserIsOffline() ? { classroom: cached } : null,
          readServer: async () => {
            const data = await api.classes.list();
            return {
              classroom: data.classroom && 'teacherName' in data.classroom ? data.classroom : null,
            };
          },
        });
      }
      const data = await api.classes.list();
      return {
        classroom: data.classroom && 'teacherName' in data.classroom ? data.classroom : null,
      };
    },
    enabled: isAuthReadyForData(isLoading, user),
  });
}

export function useClassRoster(classId?: string) {
  const { user, teacherUser, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();

  return useInfiniteQuery({
    queryKey: classroomKeys.roster(classId ?? null),
    queryFn: async ({ pageParam }) => {
      const activeUser = await resolveOfflineReadUser(
        teacherUser?.role === 'teacher' ? teacherUser : user?.role === 'teacher' ? user : null,
      );
      const cached = await readOfflineRoster(repository, classId);
      const hasClassroom = activeUser?.role === 'teacher'
        ? await readOfflineClassroom(repository, 'teacher', classId)
        : null;
      return loadOnlineFirst({
        isOffline: browserIsOffline(),
        readCache: async () => hasClassroom ? cached : null,
        readServer: () => api.classes.roster(classId!, { cursor: pageParam }),
      });
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.page.hasMore ? lastPage.page.nextCursor : undefined,
    enabled: Boolean(classId) && (!isLoading || browserIsOffline()),
  });
}

export function useClassRosterStudent(classId?: string, studentId?: string | null) {
  const { user, isLoading } = useAuth();
  const { repository } = useOfflineClassroom();

  return useQuery({
    queryKey: classroomKeys.rosterStudent(classId ?? null, studentId),
    queryFn: async () => {
      const cached = (await readOfflineRoster(repository, classId)).students.filter((student) => student.id === studentId);
      return loadOnlineFirst({
        isOffline: browserIsOffline(),
        readCache: async () => cached.length || browserIsOffline()
          ? { students: cached, page: { nextCursor: null, hasMore: false } }
          : null,
        readServer: () => api.classes.rosterStudent(classId!, studentId!),
      });
    },
    enabled: Boolean(classId && studentId) && isAuthReadyForData(isLoading, user),
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { repository, bootstrapNow, syncNow } = useOfflineClassroom();
  return useMutation({
    mutationFn: async (name: string) => {
      if (user?.role === 'teacher') {
        const result = await createOfflineClass(repository, user.id, name);
        if (!browserIsOffline()) await syncNow();
        return result;
      }
      requireOnlineOnly();
      return api.classes.create(name);
    },
    onSuccess: () => {
      invalidateClassCreated(queryClient);
      void bootstrapNow().catch(() => {});
    },
  });
}

export function useUpdateClass() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { repository, bootstrapNow, syncNow } = useOfflineClassroom();
  return useMutation({
    mutationFn: async (input: { classId: string; action: 'rename' | 'archive' | 'unarchive'; name?: string }) => {
      if (input.action === 'rename' && user?.role === 'teacher') {
        if (browserIsOffline()) return renameOfflineClass(repository, user.id, input.classId, input.name ?? '');
        let result: Awaited<ReturnType<typeof renameOfflineClass>>;
        try {
          result = await renameOfflineClass(repository, user.id, input.classId, input.name ?? '');
        } catch {
          return api.classes.update(input);
        }
        await syncNow();
        return result;
      }
      if (input.action === 'archive' || input.action === 'unarchive') requireOnlineOnly();
      return api.classes.update(input);
    },
    onSuccess: (_, variables) => {
      invalidateClassChanged(queryClient, variables.classId);
      void bootstrapNow().catch(() => {});
    },
  });
}

export function useJoinClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (joinCode: string) => api.classes.join(joinCode),
    onSuccess: () => {
      invalidateStudentJoined(queryClient);
    },
  });
}

export function useRemoveStudentFromClass() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { repository, syncNow } = useOfflineClassroom();
  return useMutation({
    mutationFn: async ({ classId, studentId }: { classId: string; studentId: string }) => {
      if (user) {
        const result = await removeOfflineStudent(repository, user.id, classId, studentId);
        if (!browserIsOffline()) await syncNow();
        return { removed: true as const, syncState: result.syncState };
      }
      return api.classes.removeStudent(classId, studentId);
    },
    onSuccess: (_, variables) => {
      invalidateRosterChanged(queryClient, variables.classId);
    },
  });
}

export function useAddStudentsToClass() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { repository, syncNow } = useOfflineClassroom();
  return useMutation<
    TeacherAddStudentsResult | { createdCount: number; syncState: 'pending' },
    Error,
    { classId: string; students: TeacherAddStudentDraft[] }
  >({
    mutationFn: ({ classId, students }: { classId: string; students: TeacherAddStudentDraft[] }) => {
      if (user) {
        return addOfflineStudents(repository, user.id, classId, students).then((result) => {
          if (browserIsOffline()) return { createdCount: students.length, syncState: result.syncState };
          return syncNow().then(() => ({ createdCount: students.length, syncState: result.syncState }));
        });
      }
      return api.classes.addStudents(classId, students);
    },
    onSuccess: (_, variables) => {
      invalidateRosterChanged(queryClient, variables.classId);
    },
  });
}
