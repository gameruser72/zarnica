import { apiClient } from './client';

export interface Route {
  id: string;
  order_id: string;
  order_number?: string;
  client_name?: string;
  loading_address?: string;
  unloading_address?: string;
  cargo_name?: string;
  weight_kg?: number;
  driver_id?: string;
  driver_name?: string;
  driver_phone?: string;
  vehicle_id?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  license_plate?: string;
  vehicle_info?: string;
  start_latitude?: number;
  start_longitude?: number;
  end_latitude?: number;
  end_longitude?: number;
  current_latitude?: number;
  current_longitude?: number;
  status: 'planned' | 'active' | 'paused' | 'completed' | 'cancelled';
  started_at?: string;
  start_time?: string;
  completed_at?: string;
  actual_distance_km?: number;
  created_at: string;
  updated_at: string;
}

export const routesApi = {
  getAll: (params?: { status?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    return apiClient.get<Route[]>(`/api/routes?${queryParams.toString()}`);
  },

  getActive: () => apiClient.get<Route[]>('/api/routes/active/list'),

  getById: (id: string) => apiClient.get<Route>(`/api/routes/${id}`),

  create: (data: Partial<Route>) =>
    apiClient.post<Route>('/api/routes', data),

  start: (id: string) =>
    apiClient.post<Route>(`/api/routes/${id}/start`, {}),

  updateLocation: (id: string, data: { latitude: number; longitude: number }) =>
    apiClient.put<{ message: string }>(`/api/routes/${id}/location`, data),

  complete: (id: string, data?: { actual_distance_km?: number }) =>
    apiClient.post<Route>(`/api/routes/${id}/complete`, data || {}),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/routes/${id}`),
};
