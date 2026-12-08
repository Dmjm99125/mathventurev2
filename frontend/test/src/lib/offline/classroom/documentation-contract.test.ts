import { assertStringIncludes } from 'jsr:@std/assert';

Deno.test('offline classroom documentation explains automatic provisioning, sync, and online-only account actions', async () => {
  const document = await Deno.readTextFile(new URL('../../../../../../docs/offline-classroom.md', import.meta.url));
  assertStringIncludes(document, 'first online login');
  assertStringIncludes(document, 'signed in online with the teacher account');
  assertStringIncludes(document, 'cannot download or refresh server records');
  assertStringIncludes(document, 'complete lesson/game image, sound, and video library');
  assertStringIncludes(document, 'automatically refreshes classroom records');
  assertStringIncludes(document, 'syncs dependency-ordered operations');
  assertStringIncludes(document, 'retry automatically with backoff');
  assertStringIncludes(document, 'password reset');
  assertStringIncludes(document, 'SQLite');
  assertStringIncludes(document, 'seven-day');
  assertStringIncludes(document, 'force-reload');
  assertStringIncludes(document, 'Cache Storage');
});
