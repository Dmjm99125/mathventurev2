type SqliteOpfsCapabilities = {
  oo1?: { OpfsDb?: unknown };
};

export function supportsPersistentSqliteStorage(sqlite3: SqliteOpfsCapabilities): boolean {
  return typeof sqlite3.oo1?.OpfsDb === 'function';
}
