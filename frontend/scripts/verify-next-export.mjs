import assert from 'node:assert/strict';

import { createNextExportPreview } from './serve-next-export.mjs';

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
  const workerSource = await worker.text();
  assert.match(workerSource, /matchPrecache\("\/index\.html"\)/);
  assert.doesNotMatch(workerSource, /\bprocess(?:\.|\s*\[)/, 'The service worker must not depend on Node.js globals.');
  for (const asset of ['sqlite/index.mjs', 'sqlite/sqlite3-opfs-async-proxy.js', 'sqlite/sqlite3-worker1.mjs', 'sqlite/sqlite3.wasm']) {
    assert.match(workerSource, new RegExp(`"url":"${asset.replaceAll('.', '\\.')}"`), `SQLite runtime asset must be precached: ${asset}`);
    const response = await fetch(`${origin}/${asset}`);
    assert.equal(response.status, 200, `The SQLite runtime asset must be exported: ${asset}`);
    if (asset.endsWith('.mjs') || asset.endsWith('.js')) assert.match(response.headers.get('content-type') ?? '', /javascript/);
    if (asset.endsWith('.wasm')) assert.match(response.headers.get('content-type') ?? '', /application\/wasm/);
    await response.arrayBuffer();
  }

  const shell = await fetch(`${origin}/`);
  const shellHtml = await shell.text();
  const firstScript = shellHtml.match(/src="([^\"]+\.js)"/);
  assert(firstScript, 'The exported application shell must reference its JavaScript bundle.');
  const javascript = await fetch(new URL(firstScript[1], origin));
  assert.equal(javascript.status, 200, 'A JavaScript bundle referenced by the shell must load.');
  assert.match(javascript.headers.get('content-type') ?? '', /javascript/);
  await javascript.arrayBuffer();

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
