/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from 'zustand';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import type { User } from '@/types';
import { authAPI } from '@/service/auth.service';

// Storage key for auth persistence
const AUTH_STORAGE_KEY = 'chat-app-auth';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  // Actions
  login: (credentials: { email: string; password: string }) => Promise<void>;
  socialLogin: (provider: 'google' | 'github' | 'apple') => void;
  register: (userData: {
    email: string;
    password: string;
    name: string;
    phone: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  verifyAuth: () => Promise<void>;
  clearError: () => void;
  setUser: (user: User | null) => void;
}

const authStore = (set: any, get: any) => ({
      // Load initial state from localStorage if available
      ...(typeof window !== 'undefined' && JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || '{}')),
      user: null,
      loading: false,
      error: null,
      isAuthenticated: false,

      login: async (credentials: { email: string; password: string; }) => {
        set({ loading: true, error: null });
        try {
          await authAPI.login(credentials);
          await get().verifyAuth();
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || 'Login failed';
          set({ error: errorMessage, loading: false, isAuthenticated: false });
          throw new Error(errorMessage);
        }
      },

      // OAuth redirect - backend handles HTTP-only cookie
      socialLogin: (provider: any) => {
        set({ loading: true, error: null, user: null, isAuthenticated: false });
        const baseUrl =
          import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
        window.location.href = `${baseUrl}/auth/${provider}`;
      },

      register: async (userData: any) => {
        set({ loading: true, error: null });
        try {
          await authAPI.register(userData);
          await get().verifyAuth();
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message ||
            error.message ||
            'Registration failed';
          set({ error: errorMessage, loading: false, isAuthenticated: false });
          throw new Error(errorMessage);
        }
      },

      logout: async () => {
        set({ loading: true, error: null });
        try {
          await authAPI.logout();
          if (typeof window !== 'undefined') {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
          set({ user: null, isAuthenticated: false, loading: false });
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || 'Logout failed';
          set({ error: errorMessage, loading: false });
          if (typeof window !== 'undefined') {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
          set({ user: null, isAuthenticated: false });
          throw new Error(errorMessage);
        }
      },

      verifyAuth: async () => {
        set({ loading: true, error: null });
        try {
          const response = await authAPI.getProfile();
          const user = response.data;
          const newState = { user, isAuthenticated: true, loading: false, error: null };
          if (typeof window !== 'undefined') {
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newState));
          }
          set(newState);
        } catch (error: any) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
          set({ user: null, isAuthenticated: false, loading: false });
        }
      },

      clearError: () => set({ error: null }),
      setUser: (user: any) => set({ user, isAuthenticated: !!user }),
    });

export const useAuthStore = create<AuthState>()(
  devtools( 
    persist(authStore, {
      name: 'auth-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }),
    { name: 'auth-store' },
  ),
);
