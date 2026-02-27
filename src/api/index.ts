export { apiClient } from './client';
export { authApi, type LoginCredentials, type AuthResponse } from './auth';
export { vehiclesApi, type Vehicle } from './vehicles';
export { driversApi, type Driver } from './drivers';
export { ordersApi, type Order, type OrderStatus, type OrderStats, type OrderHistoryItem } from './orders';
export { routesApi, type Route } from './routes';
export { notificationsApi, type Notification } from './notifications';
export { warehouseApi, type WarehouseItem, type WarehouseStats } from './warehouse';
export { settingsApi, type Settings, type DashboardStats } from './settings';

import { apiClient } from './client';
import type { AuthResponse } from './auth';

export const usersApi = {
  getAll: () => apiClient.get<AuthResponse['user'][]>('/api/users'),
  getById: (id: string) => apiClient.get<AuthResponse['user']>(`/api/users/${id}`),
  update: (id: string, data: Partial<AuthResponse['user']>) => 
    apiClient.put<AuthResponse['user']>(`/api/users/${id}`, data),
  delete: (id: string) => apiClient.delete<{ message: string }>(`/api/users/${id}`),
};
