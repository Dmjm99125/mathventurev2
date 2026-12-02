import { assertEquals } from "jsr:@std/assert";
import { GAME_CATALOG } from "../../../../frontend/src/lib/games/catalog.ts";
import { createClassesRosterHandler } from "../../../../supabase/functions/classes-roster/handler.ts";

Deno.test("classes-roster summary returns bounded rows without loading details", async () => {
  let detailCalls = 0;
  const handler = createClassesRosterHandler({
    getAuthedProfile: async () => ({ id: "teacher-1", role: "teacher", full_name: "Teacher One" }),
    getTeacherClass: async () => ({ id: "classroom-1", teacherId: "teacher-1", name: "Classroom", createdAt: "2026-07-01T00:00:00.000Z", archivedAt: null }),
    listRosterPage: async (...args: unknown[]) => {
      assertEquals(args[0], "teacher-1");
      assertEquals(args[1], "classroom-1");
      assertEquals(args[2], 50);
      return {
        students: [{
          id: "student-1",
          fullName: "Student One",
          firstName: "Student",
          lastName: "One",
          joinedAt: "2026-07-20T00:00:00.000Z",
          appCompletionPct: 12,
          lastPlayedPct: 80,
          overallScore: 8,
          overallMaxScore: 10,
          overallScorePct: 80,
        }],
        nextCursor: "next-cursor",
        hasMore: true,
      };
    },
    listStudentDetail: async () => {
      detailCalls += 1;
      return null;
    },
  } as unknown as Parameters<typeof createClassesRosterHandler>[0]);

  const response = await handler(new Request("http://local/classes-roster?classId=classroom-1&pageSize=50"));
  const json = await response.json();

  assertEquals(json.page, { nextCursor: "next-cursor", hasMore: true });
  assertEquals(json.students[0].assignments, []);
  assertEquals(json.students[0].gameScores, []);
  assertEquals(detailCalls, 0);
});

Deno.test("classes-roster derives names and detailed progress from child game rows", async () => {
  const handler = createClassesRosterHandler({
    getAuthedProfile: async () => ({ id: "teacher-1", role: "teacher", full_name: "Teacher One" }),
    getTeacherClass: async () => ({ id: "classroom-1", teacherId: "teacher-1", name: "Classroom", createdAt: "2026-07-01T00:00:00.000Z", archivedAt: null }),
    listRosterStudents: async () => [{
      id: "student-1",
      fullName: "Santos, Maria",
      firstName: "Maria",
      lastName: "Santos",
      joinedAt: "2026-07-20T00:00:00.000Z",
    }],
    listAssignments: async () => [
      {
        id: "assignment-1",
        name: "Colors Review",
        lessonId: "colors",
        classId: "classroom-1",
        studentId: null,
        dueAt: null,
        createdAt: "2026-07-25T00:00:00.000Z",
      },
      {
        id: "assignment-2",
        name: "Colors Retake",
        lessonId: "colors",
        classId: "classroom-1",
        studentId: null,
        dueAt: null,
        createdAt: "2026-07-26T00:00:00.000Z",
      },
    ],
    listDetailedGameResults: async () => [
      {
        studentId: "student-1",
        attemptStudentId: "student-1",
        attemptId: "attempt-1",
        gameId: "colors:0",
        score: 1,
        maxScore: 1,
        completedAt: "2026-07-27T09:00:00.000Z",
      },
      {
        studentId: "student-1",
        attemptStudentId: "student-2",
        attemptId: "attempt-2",
        gameId: "colors:9",
        score: 9,
        maxScore: 10,
        completedAt: "2026-07-29T09:30:00.000Z",
      },
      {
        studentId: "student-1",
        attemptStudentId: "student-1",
        attemptId: "attempt-2",
        gameId: "colors:0",
        score: 0,
        maxScore: 1,
        completedAt: "2026-07-28T09:30:00.000Z",
      },
      {
        studentId: "student-1",
        attemptStudentId: "student-1",
        attemptId: "attempt-1",
        gameId: "colors:1",
        score: 3,
        maxScore: 4,
        completedAt: "2026-07-28T09:00:00.000Z",
      },
    ],
    listCompletedAttempts: async () => [
      {
        attemptId: "attempt-1",
        assignmentId: "assignment-1",
        studentId: "student-1",
        status: "completed",
        score: 3,
        maxScore: 5,
        completedAt: "2026-07-28T09:00:00.000Z",
        updatedAt: "2026-07-28T09:00:00.000Z",
      },
      {
        attemptId: "attempt-2",
        assignmentId: "assignment-2",
        studentId: "student-1",
        status: "completed",
        score: 8,
        maxScore: 10,
        completedAt: "2026-07-29T09:00:00.000Z",
        updatedAt: "2026-07-29T09:00:00.000Z",
      },
    ],
  } as unknown as Parameters<typeof createClassesRosterHandler>[0]);

  const response = await handler(new Request("http://local/classes-roster?classId=classroom-1&studentId=student-1"));
  const json = await response.json();

  assertEquals(json.students[0], {
    id: "student-1",
    fullName: "Santos, Maria",
    firstName: "Maria",
    lastName: "Santos",
    joinedAt: "2026-07-20T00:00:00.000Z",
    appCompletionPct: Math.round((2 / GAME_CATALOG.length) * 100),
    lastPlayedPct: 0,
    overallScore: 8,
    overallMaxScore: 10,
    overallScorePct: 80,
    gameScores: [
      {
        gameId: "colors:0",
        score: 0,
        maxScore: 1,
        scorePct: 0,
        completedAt: "2026-07-28T09:30:00.000Z",
      },
      {
        gameId: "colors:1",
        score: 3,
        maxScore: 4,
        scorePct: 75,
        completedAt: "2026-07-28T09:00:00.000Z",
      },
    ],
    assignments: [
      {
        assignmentId: "assignment-2",
        name: "Colors Retake",
        lessonId: "colors",
        dueAt: null,
        createdAt: "2026-07-26T00:00:00.000Z",
        status: "completed",
        overallScore: 8,
        overallMaxScore: 10,
        overallScorePct: 80,
        gameScores: [
          {
            gameId: "colors:0",
            score: 0,
            maxScore: 1,
            scorePct: 0,
            completedAt: "2026-07-28T09:30:00.000Z",
          },
        ],
      },
      {
        assignmentId: "assignment-1",
        name: "Colors Review",
        lessonId: "colors",
        dueAt: null,
        createdAt: "2026-07-25T00:00:00.000Z",
        status: "completed",
        overallScore: 3,
        overallMaxScore: 5,
        overallScorePct: 60,
        gameScores: [
          {
            gameId: "colors:0",
            score: 1,
            maxScore: 1,
            scorePct: 100,
            completedAt: "2026-07-27T09:00:00.000Z",
          },
          {
            gameId: "colors:1",
            score: 3,
            maxScore: 4,
            scorePct: 75,
            completedAt: "2026-07-28T09:00:00.000Z",
          },
        ],
      },
    ],
  });
});

Deno.test("classes-roster leaves detailed progress empty when no child rows exist", async () => {
  const handler = createClassesRosterHandler({
    getAuthedProfile: async () => ({ id: "teacher-1", role: "teacher", full_name: "Teacher One" }),
    getTeacherClass: async () => ({ id: "classroom-1", teacherId: "teacher-1", name: "Classroom", createdAt: "2026-07-01T00:00:00.000Z", archivedAt: null }),
    listRosterStudents: async () => [{
      id: "student-1",
      fullName: "Student",
      firstName: "Student",
      lastName: null,
      joinedAt: "2026-07-20T00:00:00.000Z",
    }],
    listAssignments: async () => [],
    listDetailedGameResults: async () => [],
    listCompletedAttempts: async () => [],
  } as unknown as Parameters<typeof createClassesRosterHandler>[0]);

  const response = await handler(new Request("http://local/classes-roster?classId=classroom-1&studentId=student-1"));
  const json = await response.json();

  assertEquals(json.students[0].appCompletionPct, null);
  assertEquals(json.students[0].lastPlayedPct, null);
  assertEquals(json.students[0].overallScore, null);
  assertEquals(json.students[0].overallMaxScore, null);
  assertEquals(json.students[0].overallScorePct, null);
  assertEquals(json.students[0].gameScores, []);
});
