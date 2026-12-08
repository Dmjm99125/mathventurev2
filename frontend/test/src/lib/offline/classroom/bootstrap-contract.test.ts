import { assert, assertEquals } from 'jsr:@std/assert';
import {
  classroomPackNeedsSignIn,
  downloadClassroomPack,
} from '../../../../../src/lib/offline/classroom/bootstrap.ts';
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
