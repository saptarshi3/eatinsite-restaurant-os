import { QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/features/qr-ordering/api/client';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '../store/sessionStore';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 25_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (isApiError(error)) {
          if (error.model.status >= 400 && error.model.status < 500) {
            return false;
          }
        }
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

wsManager.setQueryClient(queryClient);

// Clear the guest cache synchronously at the identity boundary, including pending requests.
useSessionStore.subscribe((current,previous)=>{
  if(current.sessionId!==previous.sessionId || current.tableId!==previous.tableId || current.token!==previous.token){
    void queryClient.cancelQueries();
    queryClient.clear();
    wsManager.disconnect();
  }
});
