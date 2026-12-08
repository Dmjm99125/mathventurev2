import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Router as WouterRouter } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';

import { AuthProvider, useAuth } from '@features/auth/provider';
import { LanguageProvider } from '@features/i18n/provider';
import { OfflineClassroomProvider } from '@/lib/offline/classroom/useOfflineClassroom';
import { AppRoutes } from '@app/routes';
import { isTauriRuntime } from '@/lib/offline/sqlite/platform';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AuthenticatedApp() {
  const { teacherUser, hasOnlineTeacherSession } = useAuth();

  return (
    <OfflineClassroomProvider
      teacherId={teacherUser?.id ?? null}
      hasOnlineTeacherSession={hasOnlineTeacherSession}
    >
      <LanguageProvider>
        <WouterRouter
          hook={isTauriRuntime() ? useHashLocation : undefined}
          base={(process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '')}
        >
          <AppRoutes />
        </WouterRouter>
      </LanguageProvider>
    </OfflineClassroomProvider>
  );
}

export function AppProviders() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </QueryClientProvider>
  );
}
