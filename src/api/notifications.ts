import { apiClient } from './client';

export interface Notification {
  id: string;
  user_id?: string;
  type: 'order' | 'maintenance' | 'document' | 'system';
  title: string;
  message: string;
  read: number;
  data?: string;
  created_at: string;
}

export const notificationsApi = {
  getAll: (params?: { unread_only?: boolean }) => {
    const queryParams = new URLSearchParams();
    if (params?.unread_only) queryParams.append('unread_only', 'true');
    return apiClient.get<Notification[]>(`/api/notifications?${queryParams.toString()}`);
  },

  getUnreadCount: () =>
    apiClient.get<{ count: number }>('/api/notifications/count/unread'),

  markAsRead: (id: string) =>
    apiClient.put<{ message: string }>(`/api/notifications/${id}/read`, {}),

  markAllAsRead: () =>
    apiClient.put<{ message: string }>('/api/notifications/read/all', {}),

  delete: (id: string) =>
    apiClient.delete<{ message: string }>(`/api/notifications/${id}`),
};
