import { describe, expect, it } from 'vitest';
import { consumeTeacherReturnPath, rememberTeacherReturnPath } from './student-return';

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

describe('teacher return path', () => {
  it('returns once to the teacher workspace that opened the student account', () => {
    const storage = createMemoryStorage();
    rememberTeacherReturnPath('/teacher/classes/class-1/students?tab=progress', storage);

    expect(consumeTeacherReturnPath(storage)).toBe('/teacher/classes/class-1/students?tab=progress');
    expect(consumeTeacherReturnPath(storage)).toBe('/teacher');
  });

  it('falls back to My Classes when the stored path is outside the teacher workspace', () => {
    const storage = createMemoryStorage();
    rememberTeacherReturnPath('https://example.com/teacher', storage);

    expect(consumeTeacherReturnPath(storage)).toBe('/teacher');
  });
});
