import { assertStringIncludes } from 'jsr:@std/assert';

Deno.test('app shell mounts the offline classroom provider and status indicator', async () => {
  const app = await Deno.readTextFile(new URL('../../../src/App.tsx', import.meta.url));
  const providers = await Deno.readTextFile(new URL('../../../src/app/providers.tsx', import.meta.url));
  const layout = await Deno.readTextFile(new URL('../../../src/components/layout.tsx', import.meta.url));
  assertStringIncludes(`${app}\n${providers}`, 'OfflineClassroomProvider');
  assertStringIncludes(providers, 'hasOnlineTeacherSession={hasOnlineTeacherSession}');
  assertStringIncludes(layout, 'OfflineStatusIndicator');
});

Deno.test('teacher class management shows the automatic offline pack control', async () => {
  const classList = await Deno.readTextFile(new URL('../../../src/components/teacher/TeacherClassList.tsx', import.meta.url));
  assertStringIncludes(classList, 'OfflinePackPanel');
});

Deno.test('offline classroom provider declares callbacks before loading and syncs after startup', async () => {
  const provider = await Deno.readTextFile(new URL('../../../src/lib/offline/classroom/useOfflineClassroom.ts', import.meta.url));
  const loadingReturn = provider.indexOf("if (!resolvedRepository) {");
  const syncCallback = provider.indexOf('const syncNow = useCallback');
  const bootstrapCallback = provider.indexOf('const bootstrapNow = useCallback');
  const initialEffectStart = provider.indexOf('if (!resolvedRepository || !teacherId');
  const initialEffectEnd = provider.indexOf('\n  }, [', initialEffectStart);
  const initialEffect = provider.slice(initialEffectStart, initialEffectEnd);

  if (loadingReturn < 0 || syncCallback < 0 || bootstrapCallback < 0 || syncCallback > loadingReturn || bootstrapCallback > loadingReturn) {
    throw new Error('Offline callbacks must be declared before the provider loading return.');
  }
  if (initialEffectEnd < 0 || !initialEffect.includes('void downloadAndSync();') || !initialEffect.includes('if (active && !authenticationFailed) void syncNow();')) {
    throw new Error('Automatic online startup must also flush the durable outbox.');
  }
  if (!initialEffect.includes('shouldAutoBootstrapClassroom(teacherId, hasOnlineTeacherSession, isOnline)')) {
    throw new Error('Automatic classroom downloads must have a signed-in teacher session and network connection.');
  }
  const authFailureBranch = initialEffect.indexOf('if (classroomPackNeedsSignIn(error))');
  const authFailureReturn = initialEffect.indexOf('return;', authFailureBranch);
  const retryTimer = initialEffect.indexOf('retryTimer = setTimeout(', authFailureBranch);
  if (authFailureBranch < 0 || authFailureReturn < 0 || (retryTimer >= 0 && authFailureReturn > retryTimer)) {
    throw new Error('Unauthorized classroom downloads must request sign-in without entering the retry loop.');
  }
  if (!initialEffect.includes('Automatic offline classroom download failed; it will retry.') || !initialEffect.includes('retryTimer = setTimeout(')) {
    throw new Error('Failed classroom downloads must retry automatically.');
  }
  const retryEffect = provider.slice(provider.indexOf('const AUTO_SYNC_INTERVAL_MS'));
  if (!retryEffect.includes('window.setInterval') || !retryEffect.includes('summary.pendingCount > 0')) {
    throw new Error('Pending operations must be retried automatically while online.');
  }
});

Deno.test('offline outbox sync uses the active signed-in auth client', async () => {
  const provider = await Deno.readTextFile(new URL('../../../src/lib/offline/classroom/useOfflineClassroom.ts', import.meta.url));
  const syncStart = provider.indexOf('const syncNow = useCallback');
  const syncEnd = provider.indexOf('const bootstrapNow = useCallback');
  const syncCallback = provider.slice(syncStart, syncEnd);

  if (!syncCallback.includes('return invokeFunction<unknown>(name, options);')) {
    throw new Error('Offline outbox sync must use the active auth client so student sessions can sync their work.');
  }
  if (syncCallback.includes('return invokeTeacherFunction<unknown>(name, options);')) {
    throw new Error('Offline outbox sync must not force the teacher auth client.');
  }
});
