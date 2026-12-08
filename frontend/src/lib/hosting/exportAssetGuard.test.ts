import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { decideExportAssetRequest } from './exportAssetGuard';

const exportDirectory = path.resolve('test-output');

describe('static export asset routing', () => {
  it('allows extensionless client routes to reach the app shell', () => {
    const isFile = vi.fn();

    expect(decideExportAssetRequest('/teacher/classes/local-42/students?tab=reports', exportDirectory, isFile))
      .toBe('shell');
    expect(isFile).not.toHaveBeenCalled();
  });

  it('serves an existing static asset', () => {
    expect(decideExportAssetRequest('/_next/static/app.js', exportDirectory, () => true)).toBe('asset');
  });

  it('returns missing asset requests as 404 instead of the app shell', () => {
    expect(decideExportAssetRequest('/_next/static/missing.js', exportDirectory, () => false)).toBe('not-found');
  });

  it('rejects malformed URLs and paths that escape the export directory', () => {
    const isFile = vi.fn(() => true);

    expect(decideExportAssetRequest('/%E0%A4%A.js', exportDirectory, isFile)).toBe('bad-request');
    expect(decideExportAssetRequest('/%2e%2e%2f..%2fprivate.js', exportDirectory, isFile)).toBe('not-found');
    expect(isFile).not.toHaveBeenCalled();
  });
});
