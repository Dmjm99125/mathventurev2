import { assert, assertEquals, assertRejects } from 'jsr:@std/assert';
import {
  bootstrapRepository,
  classroomPackNeedsSignIn,
  downloadClassroomPack,
} from '../../../../../src/lib/offline/classroom/bootstrap.ts';
import { createMemoryStore } from '../../../../../src/lib/offline/classroom/memoryStore.ts';
import { createOfflineRepository } from '../../../../../src/lib/offline/classroom/repository.ts';
import { isOfflineBootstrapResponse } from '../../../../../src/lib/offline/classroom/types.ts';

Deno.test('bootstrap contract requires a revision and classroom collections', () => {
  assert(isOfflineBootstrapResponse({
    revision: 1,
    teacher: { id: 'teacher-1', role: 'teacher', fullName: 'Teacher' },
    classroom: null,
    students: [],
    assignments: [],
    attempts: [],
    gameResults: [],
    posts: [],
    freePlaySessions: [],
    freePlayProgress: [],
  }));
});

Deno.test('downloadClassroomPack validates the server response', async () => {
  const response = await downloadClassroomPack(async () => ({
    revision: 3,
    teacher: { id: 'teacher-1', role: 'teacher', fullName: 'Teacher' },
    classroom: null,
    students: [],
    assignments: [],
    attempts: [],
    gameResults: [],
    posts: [],
    freePlaySessions: [],
    freePlayProgress: [],
  }));
  assertEquals(response.revision, 3);
});

Deno.test('classroom pack unauthorized responses require an online sign-in', () => {
  assert(classroomPackNeedsSignIn(new Error('Unauthorized')));
  assert(!classroomPackNeedsSignIn(new Error('Network request failed')));
});

Deno.test('an empty bootstrap response cannot erase cached classroom records', async () => {
  const repository = createOfflineRepository(createMemoryStore());
  const cachedClass = { id: 'class-1', teacher_id: 'teacher-1', name: 'Year 5', archived_at: null };
  await repository.putSnapshot('classrooms', [cachedClass]);

  await assertRejects(
    () => bootstrapRepository(repository, async () => ({
      revision: 0,
      teacher: { id: 'teacher-1', role: 'teacher', fullName: 'Teacher' },
      classrooms: [],
      students: [],
      assignments: [],
      attempts: [],
      gameResults: [],
      posts: [],
      freePlaySessions: [],
      freePlayProgress: [],
    })),
    Error,
    'The classroom pack contains no classroom records.',
  );

  assertEquals(await repository.readByKey('classrooms', 'class-1'), cachedClass);
  assertEquals(await repository.readMeta('revision'), undefined);
});
