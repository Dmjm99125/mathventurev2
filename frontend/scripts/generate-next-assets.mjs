import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectFreePlayMediaManifest } from './generate-free-play-media-manifest.ts';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const assetsDirectory = path.join(frontendRoot, 'public', 'assets');
const manifestPath = path.join(frontendRoot, 'public', 'free-play-media-manifest.json');
const sqlitePackageDirectory = path.join(frontendRoot, 'node_modules', '@sqlite.org', 'sqlite-wasm', 'dist');
const sqlitePublicDirectory = path.join(frontendRoot, 'public', 'sqlite');
const manifest = await collectFreePlayMediaManifest(assetsDirectory);

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
await mkdir(sqlitePublicDirectory, { recursive: true });
for (const filename of ['index.mjs', 'sqlite3-opfs-async-proxy.js', 'sqlite3-worker1.mjs', 'sqlite3.wasm']) {
  await copyFile(path.join(sqlitePackageDirectory, filename), path.join(sqlitePublicDirectory, filename));
}
console.log(`Generated Free Play media manifest (${manifest.totalFiles} files).`);
