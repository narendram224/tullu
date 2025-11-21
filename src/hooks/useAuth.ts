import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

export const useAuth = () => {
  const store = useAuthStore();
  
  // Auto-verify on mount
  useEffect(() => {
    if (!store.user && !store.loading && !store.isAuthenticated) {
      store.verifyAuth();
    }
  }, [store]);

  return store;
};