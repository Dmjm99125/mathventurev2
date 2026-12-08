const TEACHER_RETURN_PATH_KEY = 'mathventure.teacherReturnPath';
type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function browserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isTeacherPath(path: string | null): path is string {
  return path !== null
    && /^\/teacher(?:\/|[?#]|$)/.test(path)
    && !path.startsWith('//')
    && !path.includes('\\');
}

export function rememberTeacherReturnPath(path: string, storage: KeyValueStorage | null = browserStorage()): void {
  if (!storage) return;
  try {
    if (isTeacherPath(path)) storage.setItem(TEACHER_RETURN_PATH_KEY, path);
    else storage.removeItem(TEACHER_RETURN_PATH_KEY);
  } catch {
    // Navigation should still work when browser storage is unavailable.
  }
}

export function consumeTeacherReturnPath(storage: KeyValueStorage | null = browserStorage()): string {
  if (!storage) return '/teacher';
  try {
    const path = storage.getItem(TEACHER_RETURN_PATH_KEY);
    storage.removeItem(TEACHER_RETURN_PATH_KEY);
    return isTeacherPath(path) ? path : '/teacher';
  } catch {
    return '/teacher';
  }
}
