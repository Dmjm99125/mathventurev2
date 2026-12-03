import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectFreePlayMediaManifest } from './generate-free-play-media-manifest.ts';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const assetsDirectory = path.join(frontendRoot, 'public', 'assets');
const manifestPath = path.join(frontendRoot, 'public', 'free-play-media-manifest.json');
const manifest = await collectFreePlayMediaManifest(assetsDirectory);

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generated Free Play media manifest (${manifest.totalFiles} files).`);
