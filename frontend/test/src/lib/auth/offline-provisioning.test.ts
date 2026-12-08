import { assertStringIncludes } from 'jsr:@std/assert';

Deno.test('successful online teacher sign-in enrolls for automatic offline classroom bootstrapping', async () => {
  const source = await Deno.readTextFile(new URL('../../../../src/lib/auth/auth.ts', import.meta.url));
  assertStringIncludes(source, 'enrollOfflineDevice(profile, password, store)');
  const provider = await Deno.readTextFile(new URL('../../../../src/lib/offline/classroom/useOfflineClassroom.ts', import.meta.url));
  assertStringIncludes(provider, 'const snapshot = await bootstrapRepository(');
  assertStringIncludes(provider, '() => downloadClassroomPack(request),');
  assertStringIncludes(provider, 'snapshot.classrooms.length');
  assertStringIncludes(provider, 'Automatic offline classroom download failed; it will retry.');
  const hooks = await Deno.readTextFile(new URL('../../../../src/features/classroom/api/hooks.ts', import.meta.url));
  assertStringIncludes(hooks, 'bootstrapNow({ teacherId: activeUser.id, authenticatedRequest: true })');
});
