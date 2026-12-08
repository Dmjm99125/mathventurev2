import type { UserProfile } from './profile';
import { restoreOfflineSession } from './auth';

export async function resolveOfflineReadUser(user: UserProfile | null): Promise<UserProfile | null> {
  if (user) return user;

  try {
    return await restoreOfflineSession({ online: false });
  } catch (error) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw error;
    return null;
  }
}
