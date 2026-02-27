import { apiClient } from './client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'dispatcher' | 'driver';
    avatar?: string;
    phone?: string;
  };
}

export const authApi = {
  login: (credentials: LoginCredentials) =>
    apiClient.post<AuthResponse>('/api/auth/login', credentials),

  register: (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    phone?: string;
  }) => apiClient.post<AuthResponse['user']>('/api/auth/register', data),

  getMe: () => apiClient.get<AuthResponse['user']>('/api/auth/me'),

  updatePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.put<{ message: string }>('/api/auth/password', data),
};
