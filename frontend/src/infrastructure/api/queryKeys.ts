export const classroomKeys = {
  all: () => ['classes'] as const,
  classesRoster: (classId: string) => ['classes', classId, 'roster'] as const,
  teacher: (classId?: string | null) =>
    classId === undefined ? (['classroom', 'teacher'] as const) : (['classroom', 'teacher', classId] as const),
  student: (studentId?: string | null) =>
    studentId === undefined ? (['classroom', 'student'] as const) : (['classroom', 'student', studentId] as const),
  roster: (classId?: string | null) =>
    classId === undefined ? (['classroom', 'roster'] as const) : (['classroom', 'roster', classId] as const),
  rosterStudent: (classId: string | null, studentId: string | null | undefined) =>
    ['classroom', 'roster', classId, 'student', studentId] as const,
};

export const assignmentKeys = {
  all: () => ['assignments'] as const,
  list: (classId?: string, studentId?: string | null) =>
    studentId === undefined ? (['assignments', classId] as const) : (['assignments', classId, studentId] as const),
  quiz: (assignmentId?: string, lessonId?: string) =>
    ['assignment-quiz', assignmentId, lessonId] as const,
};

export const dashboardKeys = {
  student: (studentId?: string | null) =>
    studentId === undefined ? (['dashboard', 'student'] as const) : (['dashboard', 'student', studentId] as const),
  teacher: () => ['dashboard', 'teacher'] as const,
};

export const reportKeys = {
  overview: (classId: string, window: string, studentCursor: string | null) =>
    ['teacher-reports', 'overview', classId, window, studentCursor] as const,
  class: (classId: string, window: string, studentCursor: string | null) =>
    ['teacher-reports', 'class', classId, window, studentCursor] as const,
};

export const postKeys = {
  list: (classId: string) => ['posts', classId] as const,
};
