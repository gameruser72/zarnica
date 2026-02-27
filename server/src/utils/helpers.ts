import { v4 as uuidv4 } from 'uuid';

export function generateId(prefix: string): string {
  return `${prefix}_${uuidv4().split('-')[0]}${Date.now().toString(36)}`;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 900 + 100);
  return `ЗНТЦ-${year}-${random}`;
}

export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c);
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

export function getStatusLabel(status: string, type: 'order' | 'vehicle' | 'driver'): string {
  const labels = {
    order: {
      draft: 'Черновик',
      new: 'Новая',
      in_progress: 'В работе',
      in_transit: 'В пути',
      delivered: 'Доставлена',
      completed: 'Завершена',
      cancelled: 'Отменена'
    },
    vehicle: {
      active: 'Активен',
      repair: 'Ремонт',
      inactive: 'Не активен'
    },
    driver: {
      available: 'Свободен',
      on_route: 'В рейсе',
      day_off: 'Выходной',
      sick: 'Больничный'
    }
  };

  return labels[type][status as keyof typeof labels[typeof type]] || status;
}
