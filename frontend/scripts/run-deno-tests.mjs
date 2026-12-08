import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const testRoot = path.join(frontendRoot, 'test');
const shardCount = 3;
const shardTimeoutMs = 100_000;

async function collectTestFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectTestFiles(fullPath));
    } else if (entry.isFile() && /\.test\.[cm]?[jt]sx?$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

function relativeTestPaths(files) {
  return files.map((file) => path.relative(frontendRoot, file).split(path.sep).join('/'));
}

function runDeno(args, label, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn('deno', args, {
      cwd: frontendRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, timeoutMs);

    child.once('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ code: 1, signal: null, stdout, stderr: `${stderr}${error.message}\n`, timedOut, label });
    });

    child.once('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ code: code ?? 1, signal, stdout, stderr, timedOut, label });
    });
  });
}

const allFiles = relativeTestPaths(await collectTestFiles(testRoot)).sort();
if (allFiles.length === 0) throw new Error('No Deno test files were found under frontend/test.');

const shards = Array.from({ length: shardCount }, () => []);
for (const [index, file] of allFiles.entries()) shards[index % shardCount].push(file);

const assignedFiles = shards.flat().sort();
if (assignedFiles.length !== allFiles.length || assignedFiles.some((file, index) => file !== allFiles[index])) {
  throw new Error('Deno test sharding did not assign every test file exactly once.');
}

console.log(`Caching imports for ${allFiles.length} Deno test files before starting ${shardCount} shards.`);
const cacheResult = await runDeno([
  'cache',
  '--import-map=deno.json',
  '--lock=deno.lock',
  '--frozen',
  ...allFiles,
], 'dependency cache', shardTimeoutMs);

if (cacheResult.code !== 0) {
  console.error(`Deno dependency cache failed (exit ${cacheResult.code}).`);
  process.stderr.write(cacheResult.stdout);
  process.stderr.write(cacheResult.stderr);
  process.exitCode = 1;
} else {
  const results = await Promise.all(shards.map(async (files, index) => ({
    ...await runDeno([
      'test',
      '--allow-read',
      '--allow-env',
      '--import-map=deno.json',
      '--lock=deno.lock',
      '--frozen',
      ...files,
    ], `shard ${index + 1}/${shardCount}`, shardTimeoutMs),
    fileCount: files.length,
  })));

  let failed = false;
  for (const result of results) {
    if (result.code === 0) {
      const summary = result.stdout.match(/ok \|[^\r\n]+/)?.[0] ?? `passed (${result.fileCount} files)`;
      console.log(`Deno ${result.label}: ${summary}`);
      continue;
    }

    failed = true;
    console.error(`\nDeno ${result.label} failed${result.timedOut ? ` after ${shardTimeoutMs / 1000}s` : ` (exit ${result.code}, signal ${result.signal ?? 'none'})`}.`);
    process.stderr.write(result.stdout);
    process.stderr.write(result.stderr);
  }

  if (failed) process.exitCode = 1;
}
