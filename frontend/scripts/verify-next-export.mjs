import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { createNextExportPreview } from './serve-next-export.mjs';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const previewServer = await createNextExportPreview({ host: '127.0.0.1', port: 0 });

try {
  const address = previewServer.httpServer.address();
  assert(address && typeof address !== 'string', 'The static preview server did not bind a TCP port.');
  const origin = `http://127.0.0.1:${address.port}`;

  const route = await fetch(`${origin}/teacher/classes/offline-smoke-42/students?tab=reports`);
  assert.equal(route.status, 200, 'An arbitrary classroom path must resolve to the app shell.');
  assert.match(await route.text(), /id="next-app-shell"/);
  assert.equal(route.headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.equal(route.headers.get('cross-origin-embedder-policy'), 'require-corp');

  const worker = await fetch(`${origin}/sw.js`);
  assert.equal(worker.status, 200, 'The service worker must be available at its stable URL.');
  assert.match(await worker.text(), /matchPrecache\("\/index\.html"\)/);

  const shell = await fetch(`${origin}/`);
  const shellHtml = await shell.text();
  const firstScript = shellHtml.match(/src="([^\"]+\.js)"/);
  assert(firstScript, 'The exported application shell must reference its JavaScript bundle.');
  const javascript = await fetch(new URL(firstScript[1], origin));
  assert.equal(javascript.status, 200, 'A JavaScript bundle referenced by the shell must load.');
  assert.match(javascript.headers.get('content-type') ?? '', /javascript/);
  await javascript.arrayBuffer();

  const mediaDirectory = path.join(frontendRoot, 'out', '_next', 'static', 'media');
  const mediaFiles = await readdir(mediaDirectory);
  const sqliteWasm = mediaFiles.find((name) => name.startsWith('sqlite3.') && name.endsWith('.wasm'));
  assert(sqliteWasm, 'The SQLite WASM runtime must be present in the static export.');
  const wasm = await fetch(`${origin}/_next/static/media/${sqliteWasm}`);
  assert.equal(wasm.status, 200, 'The SQLite WASM runtime must be served by the static export.');
  assert.match(wasm.headers.get('content-type') ?? '', /application\/wasm/);
  await wasm.arrayBuffer();

  const missingScript = await fetch(`${origin}/_next/static/missing-chunk.js`);
  assert.equal(missingScript.status, 404, 'Missing chunks must not be served as HTML.');
  assert.doesNotMatch(await missingScript.text(), /next-app-shell/);

  const missingMedia = await fetch(`${origin}/assets/missing-offline-media.mp4`);
  assert.equal(missingMedia.status, 404, 'Missing media files must not be served as HTML.');
  await missingMedia.arrayBuffer();

  const manifest = await fetch(`${origin}/free-play-media-manifest.json`);
  assert.equal(manifest.status, 200, 'The generated Free Play media manifest must be served.');
  assert.match(manifest.headers.get('content-type') ?? '', /application\/json/);
  const mediaManifest = await manifest.json();
  assert(Array.isArray(mediaManifest.entries) && mediaManifest.entries.length > 0);

  console.log('Static export smoke checks passed: shell routes, bundles, worker, headers, and missing-asset responses.');
} finally {
  await new Promise((resolve, reject) => {
    previewServer.httpServer.close((error) => error ? reject(error) : resolve());
  });
}
