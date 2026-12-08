import { assertMatch } from 'jsr:@std/assert';

const frontendRoot = new URL('../../../', import.meta.url);

Deno.test('Deno test script uses deterministic full-coverage shards', async () => {
  const packageJson = JSON.parse(await Deno.readTextFile(new URL('package.json', frontendRoot)));
  const runner = await Deno.readTextFile(new URL('scripts/run-deno-tests.mjs', frontendRoot));

  assertMatch(packageJson.scripts.test, /run-deno-tests\.mjs/);
  assertMatch(runner, /const shardCount = 3/);
  assertMatch(runner, /index % shardCount/);
  assertMatch(runner, /assignedFiles\.length !== allFiles\.length/);
  assertMatch(runner, /'--frozen'/);
});
