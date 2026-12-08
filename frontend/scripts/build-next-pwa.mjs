import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';
import { getManifest, injectManifest } from 'workbox-build';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const workerBuildDirectory = path.join(frontendRoot, '.next', 'pwa');
const workerSource = path.join(workerBuildDirectory, 'sw.js');
const exportedDirectory = path.join(frontendRoot, 'out');

await mkdir(workerBuildDirectory, { recursive: true });
await viteBuild({
  configFile: false,
  root: frontendRoot,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  resolve: {
    alias: {
      '@infrastructure': path.join(frontendRoot, 'src', 'infrastructure'),
    },
  },
  build: {
    emptyOutDir: false,
    minify: false,
    outDir: workerBuildDirectory,
    target: 'es2022',
    lib: {
      entry: path.join(frontendRoot, 'src', 'pwa', 'sw.ts'),
      formats: ['iife'],
      name: 'MathVentureServiceWorker',
      fileName: () => 'sw.js',
    },
  },
});

const manifestOptions = {
  globDirectory: exportedDirectory,
  globPatterns: ['**/*.{html,js,mjs,css,svg,ico,webmanifest,json,wasm}'],
  globIgnores: [
    '**/assets/**/*.{avif,gif,jpeg,jpg,mp3,mp4,ogg,png,wav,webm,webp}',
    '**/*.map',
    'sw.js',
  ],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
};
const manifest = await getManifest(manifestOptions);
const result = await injectManifest({
  ...manifestOptions,
  swSrc: workerSource,
  swDest: path.join(exportedDirectory, 'sw.js'),
});

if (result.warnings.length > 0) {
  throw new Error(`Workbox could not precache all required assets:\n${result.warnings.join('\n')}`);
}

const precachedUrls = new Set(manifest.manifestEntries.map(({ url }) => url.replace(/^\/+/, '')));
const requiredUrls = ['index.html', 'free-play-media-manifest.json', 'favicon.svg'];
for (const url of requiredUrls) {
  if (!precachedUrls.has(url)) throw new Error(`Required offline shell asset was not precached: ${url}`);
}
if (![...precachedUrls].some((url) => /sqlite3.*\.wasm$/i.test(url))) {
  throw new Error('The SQLite WASM runtime is missing from the offline precache.');
}
if ([...precachedUrls].some((url) => /^assets\/.*\.(avif|gif|jpe?g|mp3|mp4|ogg|png|wav|webm|webp)$/i.test(url))) {
  throw new Error('Free Play media must remain in its separately managed cache.');
}

const builtWorker = await readFile(path.join(exportedDirectory, 'sw.js'), 'utf8');
if (builtWorker.includes('self.__WB_MANIFEST')) {
  throw new Error('The service worker precache placeholder was not injected.');
}
if (!builtWorker.includes('matchPrecache("/index.html")')) {
  throw new Error('The service worker does not fall back to the exported app shell.');
}

console.log(`Injected service worker precache (${result.count} files, ${result.size} bytes).`);
