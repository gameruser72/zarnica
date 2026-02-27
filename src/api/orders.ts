import { apiClient } from './client';

export type OrderStatus = 'draft' | 'new' | 'in_progress' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  order_number: string;
  status: OrderStatus;
  client_name: string;
  client_phone: string;
  cargo_name: string;
  cargo_type: 'general' | 'fragile' | 'heavy' | 'perishable';
  weight_kg: number;
  volume_m3: number;
  loading_address: string;
  unloading_address: string;
  loading_date: string;
  unloading_date?: string;
  distance_km: number;
  estimated_time: string;
  assigned_vehicle_id?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  license_plate?: string;
  assigned_driver_id?: string;
  driver_name?: string;
  price: number;
  created_by?: string;
  created_at: string;
  updated_at: string;
  history?: OrderHistoryItem[];
}

export interface OrderHistoryItem {
  id: number;
  order_id: string;
  status_from?: string;
  status_to: string;
  changed_by?: string;
  changed_by_name?: string;
  notes?: string;
  created_at: string;
}

export interface OrderStats {
  total: number;
  new_count: number;
  in_progress_count: number;
  in_transit_count: number;
  completed_count: number;
  cancelled_count: number;
  total_revenue: number;
}

export const ordersApi = {
  getAll: (params?: { status?: string; limit?: number; offset?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());
    return apiClient.get<Order[]>(`/api/orders?${queryParams.toString()}`);
  },

  getStats: () => apiClient.get<OrderStats>('/api/orders/stats/overview'),

  getById: (id: string) => apiClient.get<Order>(`/api/orders/${id}`),

  create: (data: Partial<Order>) =>
    apiClient.post<Order>('/api/orders', data),

  update: (id: string, data: Partial<Order>) =>
    apiClient.put<Order>(`/api/orders/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/orders/${id}`),
};
