import { apiClient } from './client';

export interface Settings {
  id: string;
  company_name: string;
  company_address?: string;
  company_phone?: string;
  company_email?: string;
  default_currency: string;
  distance_unit: string;
  weight_unit: string;
  maintenance_reminder_days: number;
  license_expiry_reminder_days: number;
  updated_at: string;
}

export interface DashboardStats {
  orders: {
    total_orders: number;
    active_orders: number;
    completed_orders: number;
    total_revenue: number;
  };
  vehicles: {
    total_vehicles: number;
    active_vehicles: number;
    in_repair: number;
  };
  drivers: {
    total_drivers: number;
    available_drivers: number;
    on_route_drivers: number;
  };
  alerts: Array<{
    id: string;
    brand?: string;
    model?: string;
    license_plate?: string;
    name?: string;
    license_number?: string;
    license_expiry?: string;
    next_maintenance_date?: string;
    alert_type: string;
    alert_title: string;
  }>;
}

export const settingsApi = {
  get: () => apiClient.get<Settings>('/api/settings'),

  update: (data: Partial<Settings>) =>
    apiClient.put<Settings>('/api/settings', data),

  getDashboardStats: () =>
    apiClient.get<DashboardStats>('/api/settings/stats/dashboard'),
};
