import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './providers/AuthProvider';
import { ChatProvider } from './context/ChatContext';
import { CallProvider } from './context/CallContext';
import { Toaster } from '@/components/ui/sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import LoginPage from './page/LoginPage';
import MainLayout from './layouts/MainLayout';
import ChatPage from './page/ChatPage';
import { useAuth } from '@/hooks/useAuth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <Skeleton className="w-full h-screen" />;
  }

  return user && isAuthenticated ? children : <Navigate to="/login" />;
}

const queryClient = new QueryClient(
  {
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }
);

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>

      <AuthProvider>
        <ChatProvider>
          <CallProvider>
            <Router>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/"
                  element={
                    <AuthGuard>
                      <MainLayout>
                        <ChatPage />
                      </MainLayout>
                    </AuthGuard>
                  }
                />
              </Routes>
            </Router>
            <Toaster />
          </CallProvider>
        </ChatProvider>
      </AuthProvider>
      </QueryClientProvider>

    </ErrorBoundary>
  );
}

export default App;