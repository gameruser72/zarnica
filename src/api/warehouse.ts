import { apiClient } from './client';

export interface WarehouseItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  order_id?: string;
  order_number?: string;
  client_name?: string;
  status: 'pending' | 'received' | 'shipped' | 'delivered';
  location?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface WarehouseStats {
  total_items: number;
  pending_count: number;
  received_count: number;
  shipped_count: number;
  delivered_count: number;
}

export const warehouseApi = {
  getAll: (params?: { status?: string; order_id?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.order_id) queryParams.append('order_id', params.order_id);
    return apiClient.get<WarehouseItem[]>(`/api/warehouse?${queryParams.toString()}`);
  },

  getStats: () => apiClient.get<WarehouseStats>('/api/warehouse/stats/overview'),

  getById: (id: string) => apiClient.get<WarehouseItem>(`/api/warehouse/${id}`),

  create: (data: Partial<WarehouseItem>) =>
    apiClient.post<WarehouseItem>('/api/warehouse', data),

  update: (id: string, data: Partial<WarehouseItem>) =>
    apiClient.put<WarehouseItem>(`/api/warehouse/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/warehouse/${id}`),
};
