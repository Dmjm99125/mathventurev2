export type OfflineTeacherSnapshot = {
  revision: number;
  classrooms: Record<string, unknown>[];
  classroom?: Record<string, unknown> | null;
  students: Record<string, unknown>[];
  assignments: Record<string, unknown>[];
  attempts: Record<string, unknown>[];
  gameResults: Record<string, unknown>[];
  posts: Record<string, unknown>[];
  freePlaySessions: Record<string, unknown>[];
  freePlayProgress: Record<string, unknown>[];
};

type QueryResult<T> = { data: T | null; error: { message: string } | null };
type RowsQuery<T> = (from: number, to: number) => PromiseLike<QueryResult<T[]>>;

const SNAPSHOT_PAGE_SIZE = 1000;
const SNAPSHOT_FILTER_BATCH_SIZE = 200;

function assertQuery<T>(result: QueryResult<T>, label: string): T {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data as T;
}

async function readAllPages<T>(queryPage: RowsQuery<T>, label: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += SNAPSHOT_PAGE_SIZE) {
    const page = assertQuery(await queryPage(from, from + SNAPSHOT_PAGE_SIZE - 1), label) ?? [];
    rows.push(...page);
    if (page.length < SNAPSHOT_PAGE_SIZE) return rows;
  }
}

function chunks<T>(values: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }
  return result;
}

async function readByBatchedKeys<T>(
  keys: string[],
  queryPage: (keys: string[], from: number, to: number) => PromiseLike<QueryResult<T[]>>,
  label: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (const keyBatch of chunks(keys, SNAPSHOT_FILTER_BATCH_SIZE)) {
    rows.push(...await readAllPages((from, to) => queryPage(keyBatch, from, to), label));
  }
  return rows;
}

function uniqueRowsById(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (typeof row.id !== "string" || seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

function timestampOf(value: unknown): number {
  if (typeof value !== "string") return 0;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function snapshotRevision(rows: Record<string, unknown>[]): number {
  return rows.reduce((latest, row) => {
    return Math.max(
      latest,
      timestampOf(row.created_at),
      timestampOf(row.updated_at),
      timestampOf(row.completed_at),
      timestampOf(row.joined_at),
    );
  }, 0);
}

export async function getOfflineTeacherSnapshot(
  teacherId: string,
): Promise<OfflineTeacherSnapshot> {
  const { adminClient } = await import("./client.ts");

  const classrooms = await readAllPages<Record<string, unknown>>(
    (from, to) => adminClient
      .from("classes")
      .select("id, teacher_id, name, join_code, created_at, archived_at")
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to),
    "classes",
  );

  if (!classrooms.length) {
    return {
      revision: 0,
      classrooms: [],
      students: [],
      assignments: [],
      attempts: [],
      gameResults: [],
      posts: [],
      freePlaySessions: [],
      freePlayProgress: [],
    };
  }

  const classIds = classrooms
    .map((classroom) => classroom.id)
    .filter((id): id is string => typeof id === "string");
  const [students, classAssignments, posts] = await Promise.all([
    readByBatchedKeys<Record<string, unknown>>(
      classIds,
      (ids, from, to) => adminClient
        .from("class_students")
        .select("class_id, student_id, joined_at, profiles!class_students_student_id_fkey(id, role, full_name, first_name, last_name)")
        .in("class_id", ids)
        .order("joined_at", { ascending: true })
        .order("student_id", { ascending: true })
        .range(from, to),
      "class_students",
    ),
    readByBatchedKeys<Record<string, unknown>>(
      classIds,
      (ids, from, to) => adminClient
        .from("assignments")
        .select("id, name, lesson_id, class_id, student_id, assigned_by, due_at, created_at")
        .in("class_id", ids)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "class assignments",
    ),
    readByBatchedKeys<Record<string, unknown>>(
      classIds,
      (ids, from, to) => adminClient
        .from("class_posts")
        .select("id, class_id, author_id, content, created_at")
        .in("class_id", ids)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "class_posts",
    ),
  ]);

  const studentIds = Array.from(new Set(students
    .map((row) => row.student_id)
    .filter((id): id is string => typeof id === "string")));
  const studentAssignments = studentIds.length
    ? await readByBatchedKeys<Record<string, unknown>>(
      studentIds,
      (ids, from, to) => adminClient
        .from("assignments")
        .select("id, name, lesson_id, class_id, student_id, assigned_by, due_at, created_at")
        .in("student_id", ids)
        .eq("assigned_by", teacherId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "student assignments",
    )
    : [];
  const assignments = uniqueRowsById([...classAssignments, ...studentAssignments]);

  const assignmentIds = assignments
    .map((assignment) => assignment.id)
    .filter((id): id is string => typeof id === "string");
  const [classAttempts, assignmentAttempts] = await Promise.all([
    readByBatchedKeys<Record<string, unknown>>(
      classIds,
      (ids, from, to) => adminClient
        .from("attempts")
        .select("id, student_id, lesson_id, assignment_id, class_id, score, max_score, duration_seconds, status, quiz_mode, current_game_order, started_at, updated_at, completed_at")
        .in("class_id", ids)
        .order("updated_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "class attempts",
    ),
    assignmentIds.length
      ? readByBatchedKeys<Record<string, unknown>>(
        assignmentIds,
        (ids, from, to) => adminClient
          .from("attempts")
          .select("id, student_id, lesson_id, assignment_id, class_id, score, max_score, duration_seconds, status, quiz_mode, current_game_order, started_at, updated_at, completed_at")
          .in("assignment_id", ids)
          .order("updated_at", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
        "assignment attempts",
      )
      : Promise.resolve([]),
  ]);
  const attempts = uniqueRowsById([...classAttempts, ...assignmentAttempts]);

  const attemptIds = attempts
    .map((attempt) => attempt.id)
    .filter((id): id is string => typeof id === "string");
  let gameResults: Record<string, unknown>[] = [];
  if (attemptIds.length > 0) {
    const rawResults = await readByBatchedKeys<Record<string, unknown>>(
      attemptIds,
      (ids, from, to) => adminClient
        .from("attempt_game_results")
        .select("id, attempt_id, student_id, topic_id, game_id, game_order, score, max_score, score_pct, passed, completed_at")
        .in("attempt_id", ids)
        .order("completed_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "attempt_game_results",
    );
    const classIdByAttemptId = new Map(
      attempts.flatMap((attempt) => typeof attempt.id === "string" && typeof attempt.class_id === "string"
        ? [[attempt.id, attempt.class_id] as const]
        : []),
    );
    gameResults = rawResults.map((result) => ({
      ...result,
      class_id: typeof result.class_id === "string"
        ? result.class_id
        : classIdByAttemptId.get(String(result.attempt_id)) ?? null,
    }));
  }

  const profileIds = Array.from(new Set([teacherId, ...studentIds]));
  const [freePlaySessions, freePlayProgress] = await Promise.all([
    readByBatchedKeys<Record<string, unknown>>(
      profileIds,
      (ids, from, to) => adminClient
        .from("free_play_sessions")
        .select("id, profile_id, game_id, started_at, completed_at, score, max_score, data, created_at, updated_at")
        .in("profile_id", ids)
        .order("updated_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "free_play_sessions",
    ),
    readByBatchedKeys<Record<string, unknown>>(
      profileIds,
      (ids, from, to) => adminClient
        .from("free_play_progress")
        .select("id, profile_id, game_id, best_score, best_max_score, play_count, last_played_at, data, created_at, updated_at")
        .in("profile_id", ids)
        .order("updated_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
      "free_play_progress",
    ),
  ]);

  const allRows = [...classrooms, ...students, ...assignments, ...attempts, ...gameResults, ...posts, ...freePlaySessions, ...freePlayProgress];
  return {
    revision: snapshotRevision(allRows),
    classrooms,
    students,
    assignments,
    attempts,
    gameResults,
    posts,
    freePlaySessions,
    freePlayProgress,
  };
}
