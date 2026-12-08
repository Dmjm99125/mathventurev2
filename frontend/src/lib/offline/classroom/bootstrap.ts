import {
  isOfflineBootstrapResponse,
  normalizeOfflineBootstrapResponse,
  type NormalizedOfflineBootstrapResponse,
  type OfflineBootstrapResponse,
} from './types.ts';
import type { OfflineRepository } from './repository.ts';

export type BootstrapInvoker = (
  name: string,
  options?: { method?: 'GET' | 'POST'; body?: Record<string, unknown> },
) => Promise<unknown>;

export function classroomPackNeedsSignIn(error: unknown): boolean {
  return error instanceof Error && error.message === 'Unauthorized';
}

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
): Promise<NormalizedOfflineBootstrapResponse> {
  const response = await fetchSnapshot();
  if (!isOfflineBootstrapResponse(response)) {
    throw new Error('The offline classroom pack is invalid.');
  }
  const normalized = normalizeOfflineBootstrapResponse(response);
  if (normalized.classrooms.length === 0) {
    throw new Error('The classroom pack contains no classroom records.');
  }
  const expectedClassIds = normalized.classrooms.flatMap((classroom) =>
    typeof classroom.id === 'string' ? [classroom.id] : [],
  );
  if (expectedClassIds.length !== normalized.classrooms.length) {
    throw new Error('The classroom pack contains a classroom without an ID.');
  }
  await repository.persistBootstrap(normalized);
  const savedClassIds = new Set((await repository.readCollection('classrooms')).flatMap((classroom) =>
    typeof classroom.id === 'string' ? [classroom.id] : [],
  ));
  const missingClassrooms = expectedClassIds.filter((id) => !savedClassIds.has(id));
  if (missingClassrooms.length > 0) {
    throw new Error(`The classroom pack saved ${expectedClassIds.length - missingClassrooms.length} of ${expectedClassIds.length} classrooms.`);
  }
  const savedAt = clock();
  await repository.writeMeta('offlinePack', {
    savedAt,
    classroomCount: expectedClassIds.length,
  });
  await repository.renewOfflineLease(savedAt);
  return normalized;
}
