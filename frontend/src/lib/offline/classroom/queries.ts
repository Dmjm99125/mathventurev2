import type { AssignmentForStudent, AssignmentForTeacher, AssignmentQuizStatus, TeacherAssignmentScore, TeacherClassStudent, TeacherClassSummary, TeacherClassesListResponse, TeacherGameScore } from '../../api/client.ts';
import type { OfflineRepository } from './repository.ts';
import { GAME_CATALOG } from '../../games/catalog.ts';
import { calculateDetailedCompletionPct, calculateDetailedLastPlayedPct } from '../../teacher/progress.ts';

export type OfflineProfile = { id: string } | null;

export function isClassroomDataReady(input: {
  isLoading: boolean;
  user: unknown;
  offlineProfile: OfflineProfile;
}): boolean {
  return !input.isLoading && Boolean(input.user || input.offlineProfile);
}

export function buildOfflinePage<T>(items: T[]) {
  return {
    items,
    page: { nextCursor: null, hasMore: false },
  };
}

export async function hasOfflineClassroom(repository: OfflineRepository, classId?: string): Promise<boolean> {
  const classrooms = await repository.readCollection('classrooms');
  return classId === undefined
    ? classrooms.length > 0
    : classrooms.some((classroom) => String(classroom.id) === classId);
}

export async function hasOfflineAssignment(repository: OfflineRepository, assignmentId: string): Promise<boolean> {
  const assignments = await repository.readCollection('assignments');
  return assignments.some((assignment) => String(assignment.id) === assignmentId);
}

export async function readOfflineTeacherClasses(repository: OfflineRepository) {
  const [classrooms, students] = await Promise.all([
    repository.readCollection('classrooms'),
    repository.readCollection('classStudents'),
  ]);
  return classrooms.map((classroom) => ({
    id: String(classroom.id),
    name: String(classroom.name ?? 'Classroom'),
    createdAt: String(classroom.created_at ?? classroom.createdAt ?? ''),
    archivedAt: typeof classroom.archived_at === 'string' ? classroom.archived_at : null,
    studentCount: students.filter((student) => String(student.class_id ?? student.classId ?? '') === String(classroom.id)).length,
  }));
}

export function mergePendingTeacherClasses(
  cached: TeacherClassSummary[],
  remote: TeacherClassesListResponse,
  pendingIds: ReadonlySet<string>,
): TeacherClassesListResponse {
  const cachedById = new Map(cached.map((classroom) => [classroom.id, classroom]));
  const remoteClasses = [...remote.classes, ...remote.archivedClasses];
  const merged = remoteClasses.map((classroom) => pendingIds.has(classroom.id) && cachedById.has(classroom.id)
    ? cachedById.get(classroom.id)!
    : classroom);
  const remoteIds = new Set(remoteClasses.map((classroom) => classroom.id));
  for (const classroom of cached) {
    if (pendingIds.has(classroom.id) && !remoteIds.has(classroom.id)) merged.push(classroom);
  }
  return {
    classes: merged.filter((classroom) => classroom.archivedAt === null),
    archivedClasses: merged.filter((classroom) => classroom.archivedAt !== null),
  };
}

export async function readPendingClassMutationIds(repository: OfflineRepository): Promise<string[]> {
  const operations = await repository.getOutbox();
  return operations
    .filter((operation) => operation.type === 'class.create' || operation.type === 'class.rename')
    .map((operation) => operation.entityId);
}

export async function hasPendingClassMutations(repository: OfflineRepository): Promise<boolean> {
  return (await readPendingClassMutationIds(repository)).length > 0;
}

export async function readOfflineClassroom(repository: OfflineRepository, role: 'teacher' | 'student', classId?: string) {
  const classrooms = await repository.readCollection('classrooms');
  const classroom = role === 'teacher'
    ? (classId ? classrooms.find((row) => String(row.id) === classId) : classrooms.length === 1 ? classrooms[0] : undefined) ?? null
    : classrooms[0] ?? null;
  if (!classroom) return null;
  const students = await repository.readCollection('classStudents');
  if (role === 'teacher') {
    const studentClassIds = new Set(students.map((row) => String(row.class_id ?? row.classId ?? '')).filter(Boolean));
    const classStudentCount = studentClassIds.size === 0 && classrooms.length === 1
      ? students.length
      : students.filter((row) => String(row.class_id ?? row.classId ?? '') === String(classroom.id)).length;
    return {
      id: String(classroom.id),
      name: String(classroom.name ?? 'Classroom'),
      createdAt: String(classroom.created_at ?? classroom.createdAt ?? ''),
      archivedAt: typeof classroom.archived_at === 'string' ? classroom.archived_at : null,
      studentCount: classStudentCount,
    };
  }
  return {
    id: String(classroom.id),
    teacherName: String(classroom.teacher_name ?? classroom.teacherName ?? 'Teacher'),
    joinedAt: String(classroom.joined_at ?? classroom.joinedAt ?? ''),
  };
}

export async function readOfflineRoster(repository: OfflineRepository, classId?: string) {
  const [rows, assignments, attempts, gameResults] = await Promise.all([
    repository.readCollection('classStudents'),
    repository.readCollection('assignments'),
    repository.readCollection('attempts'),
    repository.readCollection('attemptGameResults'),
  ]);
  const classIds = new Set(rows.map((row) => String(row.class_id ?? row.classId ?? '')).filter(Boolean));
  const selectedClassId = classId ?? (classIds.size === 1 ? [...classIds][0] : null);
  if (!selectedClassId && classIds.size > 1) return { students: [], page: { nextCursor: null, hasMore: false } };
  const scopedRows = selectedClassId ? rows.filter((row) => String(row.class_id ?? row.classId ?? '') === selectedClassId) : rows;
  const studentIds = new Set(scopedRows.map((row) => String(row.student_id ?? row.studentId ?? '')).filter(Boolean));
  const scopedAssignments = assignments.filter((assignment) => {
    const assignmentClassId = nullableStringValue(assignment, 'class_id', 'classId');
    const targetStudentId = nullableStringValue(assignment, 'student_id', 'studentId');
    if (assignmentClassId === selectedClassId) return !targetStudentId || studentIds.has(targetStudentId);
    return assignmentClassId === null && targetStudentId !== null && studentIds.has(targetStudentId);
  });
  const students: TeacherClassStudent[] = scopedRows.map((row) => {
    const profile = row.profiles && typeof row.profiles === 'object' ? row.profiles as Record<string, unknown> : row;
    const studentId = String(row.student_id ?? row.studentId ?? profile.id ?? row.id);
    const studentAssignments = scopedAssignments
      .filter((assignment) => {
        const targetStudentId = nullableStringValue(assignment, 'student_id', 'studentId');
        return !targetStudentId || targetStudentId === studentId;
      })
      .map((assignment): TeacherAssignmentScore => {
        const assignmentId = stringValue(assignment, 'id', 'id');
        const relatedAttempts = attempts
          .filter((attempt) => stringValue(attempt, 'assignment_id', 'assignmentId') === assignmentId
            && stringValue(attempt, 'student_id', 'studentId') === studentId)
          .sort((left, right) => stringValue(right, 'updated_at', 'updatedAt').localeCompare(stringValue(left, 'updated_at', 'updatedAt')));
        const attempt = relatedAttempts[0];
        const attemptId = attempt ? stringValue(attempt, 'id', 'id') : null;
        const isCompleted = attempt?.status === 'completed';
        const relatedResults = attemptId
          ? gameResults.filter((result) => stringValue(result, 'attempt_id', 'attemptId') === attemptId
            && stringValue(result, 'student_id', 'studentId') === studentId)
          : [];
        const mappedGameScores = latestGameScores(relatedResults);
        const score = numericValue(attempt, 'score', 'score');
        const maxScore = numericValue(attempt, 'max_score', 'maxScore');
        return {
          assignmentId,
          name: stringValue(assignment, 'name', 'name') || stringValue(assignment, 'lesson_id', 'lessonId'),
          lessonId: stringValue(assignment, 'lesson_id', 'lessonId'),
          dueAt: nullableStringValue(assignment, 'due_at', 'dueAt'),
          createdAt: stringValue(assignment, 'created_at', 'createdAt'),
          status: attempt ? attempt.status === 'completed' ? 'completed' : 'in_progress' : 'not_started',
          overallScore: isCompleted ? score : null,
          overallMaxScore: isCompleted ? maxScore : null,
          overallScorePct: isCompleted && maxScore > 0 ? Math.round(score / maxScore * 100) : null,
          gameScores: mappedGameScores,
        };
      })
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const studentAttempts = attempts.filter((attempt) => stringValue(attempt, 'student_id', 'studentId') === studentId
      && (stringValue(attempt, 'class_id', 'classId') === selectedClassId
        || studentAssignments.some((assignment) => assignment.assignmentId === stringValue(attempt, 'assignment_id', 'assignmentId'))));
    const studentAttemptIds = new Set(studentAttempts.map((attempt) => stringValue(attempt, 'id', 'id')));
    const studentResults = gameResults.filter((result) => studentAttemptIds.has(stringValue(result, 'attempt_id', 'attemptId'))
      && stringValue(result, 'student_id', 'studentId') === studentId);
    const latestCompletedAttempt = studentAttempts
      .filter((attempt) => attempt.status === 'completed')
      .sort((left, right) => stringValue(right, 'completed_at', 'completedAt').localeCompare(stringValue(left, 'completed_at', 'completedAt')))[0];
    const latestScore = latestCompletedAttempt ? numericValue(latestCompletedAttempt, 'score', 'score') : null;
    const latestMaxScore = latestCompletedAttempt ? numericValue(latestCompletedAttempt, 'max_score', 'maxScore') : null;
    const mappedStudentGameScores = latestGameScores(studentResults);
    return {
      id: studentId,
      fullName: String(profile.full_name ?? profile.fullName ?? 'Student'),
      firstName: String(profile.first_name ?? profile.firstName ?? ''),
      lastName: (profile.last_name ?? profile.lastName ?? null) as string | null,
      joinedAt: String(row.joined_at ?? row.joinedAt ?? ''),
      appCompletionPct: calculateDetailedCompletionPct(studentResults.map((result) => ({
        gameId: stringValue(result, 'game_id', 'gameId'),
        score: numericValue(result, 'score', 'score'),
        maxScore: numericValue(result, 'max_score', 'maxScore'),
      })), GAME_CATALOG.length),
      lastPlayedPct: calculateDetailedLastPlayedPct(studentResults.flatMap((result) => {
        const completedAt = nullableStringValue(result, 'completed_at', 'completedAt');
        return completedAt ? [{
          completedAt,
          score: numericValue(result, 'score', 'score'),
          maxScore: numericValue(result, 'max_score', 'maxScore'),
        }] : [];
      })),
      overallScore: latestScore,
      overallMaxScore: latestMaxScore,
      overallScorePct: latestScore !== null && latestMaxScore !== null && latestMaxScore > 0
        ? Math.round(latestScore / latestMaxScore * 100)
        : null,
      gameScores: mappedStudentGameScores,
      assignments: studentAssignments,
    };
  });
  return { students, page: { nextCursor: null, hasMore: false } };
}

function stringValue(row: Record<string, unknown>, snake: string, camel: string): string {
  return typeof row[snake] === 'string' ? row[snake] as string : String(row[camel] ?? '');
}

function nullableStringValue(row: Record<string, unknown>, snake: string, camel: string): string | null {
  const value = row[snake] ?? row[camel];
  return typeof value === 'string' ? value : null;
}

function numericValue(row: Record<string, unknown> | undefined, snake: string, camel: string): number {
  const value = row?.[snake] ?? row?.[camel];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function latestGameScores(rows: Record<string, unknown>[]): TeacherGameScore[] {
  const latestByGameId = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const gameId = stringValue(row, 'game_id', 'gameId');
    const current = latestByGameId.get(gameId);
    if (!current || stringValue(row, 'completed_at', 'completedAt') > stringValue(current, 'completed_at', 'completedAt')) {
      latestByGameId.set(gameId, row);
    }
  }
  return Array.from(latestByGameId.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([gameId, row]) => {
      const score = numericValue(row, 'score', 'score');
      const maxScore = numericValue(row, 'max_score', 'maxScore');
      return {
        gameId,
        score,
        maxScore,
        scorePct: maxScore > 0 ? Math.round(score / maxScore * 100) : 0,
        completedAt: stringValue(row, 'completed_at', 'completedAt'),
      };
    });
}

export async function readOfflineAssignments(
  repository: OfflineRepository,
  classIdOrStudentId?: string,
  studentId?: string | null,
): Promise<(AssignmentForStudent & Partial<AssignmentForTeacher>)[]> {
  const possibleClassIds = new Set((await repository.readCollection('classrooms')).map((row) => String(row.id)));
  const isClassScoped = studentId !== undefined || possibleClassIds.has(classIdOrStudentId ?? '');
  const classId = isClassScoped ? classIdOrStudentId : undefined;
  const selectedStudentId = isClassScoped ? studentId ?? undefined : classIdOrStudentId;
  const [assignments, attempts, classStudents] = await Promise.all([
    repository.readCollection('assignments'),
    repository.readCollection('attempts'),
    classId ? repository.readCollection('classStudents') : Promise.resolve([]),
  ]);
  const classStudentIds = new Set(classStudents
    .filter((row) => String(row.class_id ?? row.classId ?? '') === classId)
    .map((row) => String(row.student_id ?? row.studentId ?? '')));
  return assignments
    .filter((assignment) => {
      if (classId) {
        const assignmentClassId = nullableStringValue(assignment, 'class_id', 'classId');
        const targetStudentId = nullableStringValue(assignment, 'student_id', 'studentId');
        if (assignmentClassId !== classId
          && !(typeof studentId === 'string'
            && assignmentClassId === null
            && targetStudentId !== null
            && classStudentIds.has(targetStudentId))) return false;
      }
      if (!selectedStudentId) return true;
      const targetStudent = nullableStringValue(assignment, 'student_id', 'studentId');
      return !targetStudent || targetStudent === selectedStudentId;
    })
    .map((assignment) => {
      const id = stringValue(assignment, 'id', 'id');
      const attempt = attempts.filter((candidate) => {
        return stringValue(candidate, 'assignment_id', 'assignmentId') === id
          && (!selectedStudentId || stringValue(candidate, 'student_id', 'studentId') === selectedStudentId);
      }).sort((left, right) => stringValue(right, 'updated_at', 'updatedAt').localeCompare(stringValue(left, 'updated_at', 'updatedAt')))[0];
      const status: AssignmentQuizStatus = attempt
        ? (attempt.status === 'completed' ? 'completed' : 'in_progress')
        : 'not_started';
      return {
        id,
        name: stringValue(assignment, 'name', 'name') || stringValue(assignment, 'lesson_id', 'lessonId'),
        lessonId: stringValue(assignment, 'lesson_id', 'lessonId'),
        classId: nullableStringValue(assignment, 'class_id', 'classId'),
        dueAt: nullableStringValue(assignment, 'due_at', 'dueAt'),
        createdAt: stringValue(assignment, 'created_at', 'createdAt'),
        status,
        currentGameOrder: typeof attempt?.current_game_order === 'number' ? attempt.current_game_order : 0,
        score: typeof attempt?.score === 'number' ? attempt.score : 0,
        maxScore: typeof attempt?.max_score === 'number' ? attempt.max_score : 0,
        completed: status === 'completed',
        className: null,
        studentId: nullableStringValue(assignment, 'student_id', 'studentId'),
      };
    });
}
