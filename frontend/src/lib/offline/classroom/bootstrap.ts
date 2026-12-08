import {
  isOfflineBootstrapResponse,
  normalizeOfflineBootstrapResponse,
  type OfflineBootstrapResponse,
} from './types.ts';
import type { OfflineRepository } from './repository.ts';

export type BootstrapInvoker = (
  name: string,
  options?: { method?: 'GET' | 'POST'; body?: Record<string, unknown> },
) => Promise<unknown>;

export async function downloadClassroomPack(
  invoke?: BootstrapInvoker,
): Promise<OfflineBootstrapResponse> {
  const request = invoke ?? (async (name, options) => {
    const { invokeFunction } = await import('../../api/client');
    return invokeFunction<unknown>(name, options);
  });
  const response = await request('offline-bootstrap', { method: 'GET' });
  if (!isOfflineBootstrapResponse(response)) {
    throw new Error('The offline classroom pack is invalid.');
  }
  return normalizeOfflineBootstrapResponse(response);
}

export async function bootstrapRepository(
  repository: OfflineRepository,
  fetchSnapshot: () => Promise<unknown>,
  clock: () => string = () => new Date().toISOString(),
): Promise<OfflineBootstrapResponse> {
  const response = await fetchSnapshot();
  if (!isOfflineBootstrapResponse(response)) {
    throw new Error('The offline classroom pack is invalid.');
  }
  const normalized = normalizeOfflineBootstrapResponse(response);
  const expectedClassIds = normalized.classrooms.flatMap((classroom) =>
    typeof classroom.id === 'string' ? [classroom.id] : [],
  );
  await repository.persistBootstrap(normalized);
  if (expectedClassIds.length > 0) {
    const savedClassIds = new Set((await repository.readCollection('classrooms')).flatMap((classroom) =>
      typeof classroom.id === 'string' ? [classroom.id] : [],
    ));
    const missingCount = expectedClassIds.filter((id) => !savedClassIds.has(id)).length;
    if (missingCount > 0) {
      throw new Error(`The classroom pack saved ${expectedClassIds.length - missingCount} of ${expectedClassIds.length} classrooms.`);
    }
  }
  const savedAt = clock();
  await repository.writeMeta('offlinePack', {
    savedAt,
    classroomCount: expectedClassIds.length,
  });
  await repository.renewOfflineLease(savedAt);
  return normalized;
}
