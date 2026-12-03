'use client';
import { API, ApiError, api, post } from '@/lib/api';
import type { Principal, Role } from '@swiftroute/contracts';
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import { Toaster, toast } from 'sonner';
const Context = createContext<any>(null);
export const useSession = () =>
  useContext(Context) as {
    user: Principal | null;
    loading: boolean;
    connected: boolean;
    start: (role?: Role) => Promise<void>;
    switchRole: (role: Role, driverId?: string) => Promise<void>;
    reset: () => Promise<void>;
    logout: () => Promise<void>;
    refresh: () => void;
    busy: boolean;
    login: (data: any) => Promise<void>;
  };
function Session({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const session = useQuery({
    queryKey: ['session'],
    queryFn: () => api('/auth/me'),
    retry: false,
    staleTime: 60000,
  });
  const user = session.data?.user || null;
  useEffect(() => {
    if (!user) return;
    const socket = io(API, { withCredentials: true, reconnection: true });
    socket.on('connect', () => {
      setConnected(true);
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
    });
    socket.on('sync', () => {
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
    });
    socket.on('disconnect', () => setConnected(false));
    return () => {
      socket.disconnect();
      setConnected(false);
    };
  }, [user?.id, queryClient]);
  const action = async (path: string, body: unknown) => {
    setBusy(true);
    try {
      const result = await post(path, body);
      queryClient.clear();
      queryClient.setQueryData(['session'], result);
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  };
  const value = {
    user,
    loading: session.isPending,
    connected,
    busy,
    start: async (role: Role = 'admin') => action('/demo', { role }),
    switchRole: async (role: Role, driverId?: string) => action('/demo/switch', { role, driverId }),
    reset: async () => action('/demo/reset', { confirmation: 'RESET' }),
    logout: async () => {
      await post('/auth/logout');
      queryClient.clear();
      queryClient.setQueryData(['session'], { user: null });
    },
    refresh: () => void queryClient.invalidateQueries({ queryKey: ['session'] }),
    login: async (data: any) => action('/auth/login', data),
  };
  return (
    <Context.Provider value={value}>
      {session.error && !(session.error instanceof ApiError && session.error.status === 401) && (
        <div className="connection-error">
          API unavailable: {(session.error as Error).message}. Start the backend and refresh.
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 10000 } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Session>{children}</Session>
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  );
}
