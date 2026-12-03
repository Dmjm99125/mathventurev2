import path from 'node:path';
import { statSync } from 'node:fs';

export type ExportAssetDecision = 'asset' | 'bad-request' | 'not-found' | 'shell';

function isRegularFile(filePath: string): boolean {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function decideExportAssetRequest(
  requestTarget: string,
  exportDirectory: string,
  fileExists: (filePath: string) => boolean = isRegularFile,
): ExportAssetDecision {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(requestTarget, 'http://localhost').pathname);
  } catch {
    return 'bad-request';
  }

  if (!path.extname(pathname)) return 'shell';

  const filePath = path.resolve(exportDirectory, `.${pathname}`);
  const relativePath = path.relative(exportDirectory, filePath);
  if (
    !relativePath
    || relativePath === '..'
    || relativePath.startsWith(`..${path.sep}`)
    || path.isAbsolute(relativePath)
  ) {
    return 'not-found';
  }

  return fileExists(filePath) ? 'asset' : 'not-found';
}
