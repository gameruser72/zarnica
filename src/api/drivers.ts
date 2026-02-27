import { apiClient } from './client';

export interface Driver {
  id: string;
  user_id?: string;
  name: string;
  phone: string;
  email?: string;
  license_number: string;
  license_categories: string;
  license_expiry: string;
  status: 'available' | 'on_route' | 'day_off' | 'sick';
  rating: number;
  vehicle_id?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  license_plate?: string;
  total_trips: number;
  photo?: string;
  created_at: string;
  updated_at: string;
}

export const driversApi = {
  getAll: () => apiClient.get<Driver[]>('/api/drivers'),

  getById: (id: string) => apiClient.get<Driver>(`/api/drivers/${id}`),

  create: (data: Partial<Driver>) =>
    apiClient.post<Driver>('/api/drivers', data),

  update: (id: string, data: Partial<Driver>) =>
    apiClient.put<Driver>(`/api/drivers/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/drivers/${id}`),

  getAvailable: () =>
    apiClient.get<Array<{
      id: string;
      name: string;
      phone: string;
      license_categories: string;
      rating: number;
    }>>('/api/drivers/available/list'),

  getCurrentDriver: () =>
    apiClient.get<Driver>('/api/drivers/me'),
};
