/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { createContext, useContext, useReducer, useEffect } from 'react';
import type { ReactNode } from 'react';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  status?: string;
  lastSeen?: Date;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGIN_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'CLEAR_ERROR' };

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, loading: true, error: null };
    case 'LOGIN_SUCCESS':
      return { ...state, loading: false, user: action.payload, error: null };
    case 'LOGIN_FAILURE':
      return { ...state, loading: false, error: action.payload };
    case 'LOGOUT':
      return { ...state, user: null };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

interface AuthContextType extends AuthState {
  login: (credentials: { email: string; password: string }) => Promise<void>;
  socialLogin: (provider: string, token: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  register: (user: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

    const verifyToken = async (token: string) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      // Mock verification - replace with actual API call
      const user = await mockVerifyToken(token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error:any) {
      localStorage.removeItem('token');
      dispatch({ type: 'LOGIN_FAILURE', payload: 'Session expired' });
    }
  };
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token on mount
      verifyToken(token);
    }
  }, []);



  const login = async (credentials: { email: string; password: string }) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      // Replace with actual API call
      const { user, token } = await mockLogin(credentials);
      localStorage.setItem('token', token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error: any) {
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message || 'Login failed' });
      throw error;
    }
  };

  const register = async (userInfo: User) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      // Replace with actual API call
      const { user, token } = await mockRegister(userInfo);
      localStorage.setItem('token', token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error: any) {
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message || 'Registration failed' });
      throw error;
    }
  };

  const socialLogin = async (provider: string, token: string) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      // Replace with actual API call
      const { user, authToken } = await mockSocialLogin(provider, token);
      localStorage.setItem('token', authToken);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error: any) {
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message || 'Social login failed' });
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    dispatch({ type: 'LOGOUT' });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        socialLogin,
        logout,
        clearError,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Mock functions - replace with actual API calls
const mockLogin = async (credentials: { email: string; password: string }) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return {
    user: {
      id: '1',
      name: 'John Doe',
      email: credentials.email,
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
      status: 'online',
    },
    token: 'mock-jwt-token',
  };
};

const mockSocialLogin = async (provider: string, token: string) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return {
    user: {
      id: '2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=face',
      status: 'online',
    },
    authToken: 'mock-jwt-token-social',
  };
};

const mockVerifyToken = async (token: string) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    status: 'online',
  };
};

  const mockRegister = async (user: User) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
        status: 'online',
      },
      token: 'mock-jwt-token',
    };
  };