export const STORAGE_KEYS = {
  CURRENT_USER: 'zarnica_current_user',
  USERS: 'zarnica_users',
  VEHICLES: 'zarnica_vehicles',
  DRIVERS: 'zarnica_drivers',
  ORDERS: 'zarnica_orders',
  ROUTES: 'zarnica_routes',
  NOTIFICATIONS: 'zarnica_notifications',
  SETTINGS: 'zarnica_settings',
} as const;

export function getStorage<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

export function setStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function removeStorage(key: string): void {
  localStorage.removeItem(key);
}
