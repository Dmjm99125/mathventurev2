import { assertMatch } from 'jsr:@std/assert';

Deno.test('offline pack panel reports automatic download and sync status', async () => {
  const source = await Deno.readTextFile(
    new URL('../../../src/components/offline/OfflinePackPanel.tsx', import.meta.url),
  );
  assertMatch(source, /All classroom records, lessons, games, images, sounds, and videos are ready offline/);
  assertMatch(source, /packStatus === 'needs-auth'/);
  assertMatch(source, /Sign in online with the teacher account to download or refresh classroom records\./);
  assertMatch(source, /packStatus === 'retrying' \|\| packStatus === 'needs-auth'/);
  assertMatch(source, /Changes sync automatically when online/);
  assertMatch(source, /Classroom lesson and game media download progress/);
  assertMatch(source, /pending/);
  assertMatch(source, /retrying automatically/);
  assertMatch(source, /leaseExpiresAt/);
  assertMatch(source, /Storage:/);
});
