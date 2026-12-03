import { describe, expect, it } from 'vitest';

import { supportsPersistentSqliteStorage } from './sqliteCapabilities';

describe('supportsPersistentSqliteStorage', () => {
  it('detects the OPFS database constructor exposed by SQLite WASM', () => {
    expect(supportsPersistentSqliteStorage({ oo1: { OpfsDb: class OpfsDb {} } })).toBe(true);
  });

  it('does not rely on the removed OPFS namespace property', () => {
    expect(supportsPersistentSqliteStorage({ opfs: {}, oo1: {} })).toBe(false);
  });
});
