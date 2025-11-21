/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from "./api";

export const authAPI = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),
    
  socialLogin: (provider: string) =>
   window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/${provider}`,
    
  register: (userData: any) => api.post('/auth/register', userData),
  
  getProfile: () => api.get('/auth/me'),
  
  logout: () => api.post('/auth/logout'),
};