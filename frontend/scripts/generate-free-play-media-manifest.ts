import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import type {
  FreePlayMediaManifest,
  FreePlayMediaManifestEntry,
} from '../src/infrastructure/offline/mediaManifest.ts';
import { FREE_PLAY_MEDIA_EXTENSIONS } from '../src/infrastructure/offline/mediaManifest.ts';

export const SUPPORTED_MEDIA_EXTENSIONS = FREE_PLAY_MEDIA_EXTENSIONS;

export function isSupportedMediaPath(filePath: string): boolean {
  const extension = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  return SUPPORTED_MEDIA_EXTENSIONS.has(extension);
}

function toMediaUrl(filePath: string): string {
  return `/assets/${filePath.replaceAll('\\', '/')}`;
}

function hashFileContents(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

async function createManifestVersion(
  entries: FreePlayMediaManifestEntry[],
  assetsDirectory: string,
): Promise<string> {
  const hash = createHash('sha256');
  for (const entry of entries) {
    hash.update(`${entry.url}:${entry.bytes}:`);
    const relativePath = entry.url.slice('/assets/'.length);
    hash.update(await hashFileContents(join(assetsDirectory, ...relativePath.split('/'))));
    hash.update('\n');
  }
  return hash.digest('hex').slice(0, 16);
}

async function collectFiles(root: string, current: string, entries: FreePlayMediaManifestEntry[]) {
  for (const item of await readdir(current, { withFileTypes: true })) {
    const absolutePath = join(current, item.name);
    if (item.isDirectory()) {
      await collectFiles(root, absolutePath, entries);
      continue;
    }

    if (!item.isFile()) {
      continue;
    }

    const relativePath = relative(root, absolutePath);
    if (!isSupportedMediaPath(relativePath)) {
      continue;
    }

    entries.push({
      url: toMediaUrl(relativePath),
      bytes: (await stat(absolutePath)).size,
    });
  }
}

export async function collectFreePlayMediaManifest(assetsDirectory: string): Promise<FreePlayMediaManifest> {
  const entries: FreePlayMediaManifestEntry[] = [];
  await collectFiles(assetsDirectory, assetsDirectory, entries);
  entries.sort((left, right) => (left.url < right.url ? -1 : left.url > right.url ? 1 : 0));
  const version = await createManifestVersion(entries, assetsDirectory);

  return {
    schemaVersion: 1,
    version,
    totalFiles: entries.length,
    totalBytes: entries.reduce((total, entry) => total + entry.bytes, 0),
    entries,
  };
}
