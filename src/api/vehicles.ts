import { apiClient } from './client';

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  license_plate: string;
  type: string;
  capacity_kg: number;
  volume_m3: number;
  fuel_type: string;
  fuel_consumption: number;
  status: 'active' | 'repair' | 'inactive';
  driver_id?: string;
  driver_name?: string;
  current_mileage: number;
  next_maintenance_date?: string;
  created_at: string;
  updated_at: string;
}

export const vehiclesApi = {
  getAll: () => apiClient.get<Vehicle[]>('/api/vehicles'),

  getById: (id: string) => apiClient.get<Vehicle>(`/api/vehicles/${id}`),

  create: (data: Partial<Vehicle>) =>
    apiClient.post<Vehicle>('/api/vehicles', data),

  update: (id: string, data: Partial<Vehicle>) =>
    apiClient.put<Vehicle>(`/api/vehicles/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/vehicles/${id}`),

  getAvailable: () =>
    apiClient.get<Array<{
      id: string;
      brand: string;
      model: string;
      license_plate: string;
      type: string;
      capacity_kg: number;
    }>>('/api/vehicles/available/list'),
};
