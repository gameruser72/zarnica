import { STORAGE_KEYS, getStorage, setStorage } from './storage';

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'dispatcher' | 'driver';
  email: string;
  avatar?: string;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  type: string;
  capacityKg: number;
  volumeM3: number;
  fuelType: string;
  fuelConsumption: number;
  status: 'active' | 'repair' | 'inactive';
  driverId?: string;
  currentMileage: number;
  nextMaintenanceDate: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  email: string;
  licenseNumber: string;
  licenseCategories: string[];
  licenseExpiry: string;
  status: 'available' | 'on_route' | 'day_off' | 'sick';
  rating: number;
  vehicleId?: string;
  totalTrips: number;
  photo?: string;
}

export type OrderStatus = 'draft' | 'new' | 'in_progress' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  clientName: string;
  clientPhone: string;
  cargoName: string;
  cargoType: string;
  weightKg: number;
  volumeM3: number;
  loadingAddress: string;
  unloadingAddress: string;
  loadingDate: string;
  unloadingDate: string;
  distanceKm: number;
  estimatedTime: string;
  assignedVehicleId?: string;
  assignedDriverId?: string;
  price: number;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  type: 'order' | 'maintenance' | 'document' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const SEED_USERS: User[] = [
  { id: 'usr_001', name: 'Администратор', role: 'admin', email: 'admin@zarnica.ru' },
  { id: 'usr_002', name: 'Петров Сергей', role: 'dispatcher', email: 'petrov@zarnica.ru' },
  { id: 'usr_003', name: 'Иванов Алексей', role: 'driver', email: 'ivanov@zarnica.ru' },
];

const SEED_VEHICLES: Vehicle[] = [
  { id: 'veh_001', brand: 'ГАЗ', model: 'Газель Next', year: 2022, licensePlate: 'А123БВ777', type: 'Фургон', capacityKg: 1500, volumeM3: 12, fuelType: 'Бензин', fuelConsumption: 12.5, status: 'active', driverId: 'drv_001', currentMileage: 45000, nextMaintenanceDate: '2026-02-15' },
  { id: 'veh_002', brand: 'КАМАЗ', model: '5490', year: 2021, licensePlate: 'В456ГД750', type: 'Тягач', capacityKg: 20000, volumeM3: 82, fuelType: 'Дизель', fuelConsumption: 32, status: 'active', driverId: 'drv_002', currentMileage: 120000, nextMaintenanceDate: '2026-03-01' },
  { id: 'veh_003', brand: 'MAN', model: 'TGX 18.510', year: 2023, licensePlate: 'Е789ЖЗ197', type: 'Тягач', capacityKg: 25000, volumeM3: 92, fuelType: 'Дизель', fuelConsumption: 28, status: 'repair', currentMileage: 67000, nextMaintenanceDate: '2026-02-10' },
  { id: 'veh_004', brand: 'Ford', model: 'Transit', year: 2023, licensePlate: 'К012ЛМ799', type: 'Фургон', capacityKg: 1200, volumeM3: 9, fuelType: 'Дизель', fuelConsumption: 9.5, status: 'active', driverId: 'drv_003', currentMileage: 23000, nextMaintenanceDate: '2026-04-20' },
  { id: 'veh_005', brand: 'Volvo', model: 'FH16', year: 2020, licensePlate: 'Н345ОП177', type: 'Тягач', capacityKg: 22000, volumeM3: 86, fuelType: 'Дизель', fuelConsumption: 30, status: 'active', driverId: 'drv_004', currentMileage: 198000, nextMaintenanceDate: '2026-02-28' },
  { id: 'veh_006', brand: 'ГАЗ', model: 'Валдай', year: 2021, licensePlate: 'Р678СТ150', type: 'Бортовой', capacityKg: 3500, volumeM3: 22, fuelType: 'Дизель', fuelConsumption: 15, status: 'inactive', currentMileage: 89000, nextMaintenanceDate: '2026-05-10' },
];

const SEED_DRIVERS: Driver[] = [
  { id: 'drv_001', name: 'Козлов Дмитрий', phone: '+7(915)123-45-67', email: 'kozlov@zarnica.ru', licenseNumber: '77 23 456789', licenseCategories: ['B', 'C'], licenseExpiry: '2027-05-20', status: 'on_route', rating: 4.8, vehicleId: 'veh_001', totalTrips: 234 },
  { id: 'drv_002', name: 'Сидоров Максим', phone: '+7(916)234-56-78', email: 'sidorov@zarnica.ru', licenseNumber: '50 12 345678', licenseCategories: ['B', 'C', 'CE'], licenseExpiry: '2026-11-15', status: 'available', rating: 4.5, vehicleId: 'veh_002', totalTrips: 189 },
  { id: 'drv_003', name: 'Николаев Артём', phone: '+7(917)345-67-89', email: 'nikolaev@zarnica.ru', licenseNumber: '99 34 567890', licenseCategories: ['B', 'C'], licenseExpiry: '2028-03-10', status: 'available', rating: 4.9, vehicleId: 'veh_004', totalTrips: 156 },
  { id: 'drv_004', name: 'Фёдоров Иван', phone: '+7(918)456-78-90', email: 'fedorov@zarnica.ru', licenseNumber: '77 45 678901', licenseCategories: ['B', 'C', 'CE', 'D'], licenseExpiry: '2026-08-25', status: 'on_route', rating: 4.7, vehicleId: 'veh_005', totalTrips: 312 },
  { id: 'drv_005', name: 'Волков Андрей', phone: '+7(919)567-89-01', email: 'volkov@zarnica.ru', licenseNumber: '50 56 789012', licenseCategories: ['B', 'C'], licenseExpiry: '2026-02-28', status: 'day_off', rating: 4.3, totalTrips: 98 },
];

const SEED_ORDERS: Order[] = [
  { id: 'ord_001', orderNumber: 'ЗНТЦ-2026-001', status: 'in_transit', clientName: 'ООО «Ромашка»', clientPhone: '+7(999)123-45-67', cargoName: 'Офисная мебель', cargoType: 'general', weightKg: 500, volumeM3: 8, loadingAddress: 'г. Москва, ул. Ленина, д. 1', unloadingAddress: 'г. Санкт-Петербург, пр. Невский, д. 10', loadingDate: '2026-02-07', unloadingDate: '2026-02-08', distanceKm: 712, estimatedTime: '8ч 30м', assignedVehicleId: 'veh_001', assignedDriverId: 'drv_001', price: 45000, createdAt: '2026-02-06T10:00:00Z', updatedAt: '2026-02-07T08:00:00Z' },
  { id: 'ord_002', orderNumber: 'ЗНТЦ-2026-002', status: 'new', clientName: 'АО «ТехноПарк»', clientPhone: '+7(999)234-56-78', cargoName: 'Электроника', cargoType: 'fragile', weightKg: 200, volumeM3: 3, loadingAddress: 'г. Москва, ул. Киевская, д. 22', unloadingAddress: 'г. Нижний Новгород, ул. Горького, д. 5', loadingDate: '2026-02-09', unloadingDate: '2026-02-10', distanceKm: 420, estimatedTime: '5ч 15м', price: 28000, createdAt: '2026-02-07T09:00:00Z', updatedAt: '2026-02-07T09:00:00Z' },
  { id: 'ord_003', orderNumber: 'ЗНТЦ-2026-003', status: 'in_progress', clientName: 'ИП Смирнов', clientPhone: '+7(999)345-67-89', cargoName: 'Строительные материалы', cargoType: 'heavy', weightKg: 5000, volumeM3: 15, loadingAddress: 'г. Москва, Каширское ш., д. 50', unloadingAddress: 'г. Тула, ул. Советская, д. 3', loadingDate: '2026-02-08', unloadingDate: '2026-02-08', distanceKm: 180, estimatedTime: '2ч 45м', assignedVehicleId: 'veh_005', assignedDriverId: 'drv_004', price: 18000, createdAt: '2026-02-06T14:00:00Z', updatedAt: '2026-02-07T11:00:00Z' },
  { id: 'ord_004', orderNumber: 'ЗНТЦ-2026-004', status: 'completed', clientName: 'ООО «Горизонт»', clientPhone: '+7(999)456-78-90', cargoName: 'Продукты питания', cargoType: 'perishable', weightKg: 800, volumeM3: 6, loadingAddress: 'г. Москва, ул. Лесная, д. 8', unloadingAddress: 'г. Рязань, ул. Первомайская, д. 12', loadingDate: '2026-02-05', unloadingDate: '2026-02-05', distanceKm: 196, estimatedTime: '2ч 50м', assignedVehicleId: 'veh_004', assignedDriverId: 'drv_003', price: 15000, createdAt: '2026-02-04T08:00:00Z', updatedAt: '2026-02-05T16:00:00Z' },
  { id: 'ord_005', orderNumber: 'ЗНТЦ-2026-005', status: 'draft', clientName: 'ЗАО «Спецстрой»', clientPhone: '+7(999)567-89-01', cargoName: 'Металлоконструкции', cargoType: 'heavy', weightKg: 12000, volumeM3: 40, loadingAddress: 'г. Москва, Варшавское ш., д. 100', unloadingAddress: 'г. Воронеж, ул. Кольцовская, д. 25', loadingDate: '2026-02-12', unloadingDate: '2026-02-13', distanceKm: 515, estimatedTime: '6ч 40м', price: 55000, createdAt: '2026-02-07T12:00:00Z', updatedAt: '2026-02-07T12:00:00Z' },
  { id: 'ord_006', orderNumber: 'ЗНТЦ-2026-006', status: 'cancelled', clientName: 'ООО «Вега»', clientPhone: '+7(999)678-90-12', cargoName: 'Текстиль', cargoType: 'general', weightKg: 300, volumeM3: 10, loadingAddress: 'г. Москва, ул. Профсоюзная, д. 33', unloadingAddress: 'г. Казань, ул. Баумана, д. 18', loadingDate: '2026-02-06', unloadingDate: '2026-02-07', distanceKm: 815, estimatedTime: '10ч', price: 52000, createdAt: '2026-02-03T10:00:00Z', updatedAt: '2026-02-05T09:00:00Z' },
  { id: 'ord_007', orderNumber: 'ЗНТЦ-2026-007', status: 'in_transit', clientName: 'ООО «ПромАльянс»', clientPhone: '+7(999)789-01-23', cargoName: 'Оборудование', cargoType: 'fragile', weightKg: 1500, volumeM3: 7, loadingAddress: 'г. Москва, ул. Автозаводская, д. 14', unloadingAddress: 'г. Самара, Московское ш., д. 56', loadingDate: '2026-02-07', unloadingDate: '2026-02-08', distanceKm: 1050, estimatedTime: '13ч', assignedVehicleId: 'veh_005', assignedDriverId: 'drv_004', price: 68000, createdAt: '2026-02-05T15:00:00Z', updatedAt: '2026-02-07T06:00:00Z' },
];

const SEED_NOTIFICATIONS: Notification[] = [
  { id: 'ntf_001', type: 'maintenance', title: 'Плановое ТО', message: 'MAN TGX 18.510 (Е789ЖЗ197) — ТО через 3 дня', read: false, createdAt: '2026-02-07T08:00:00Z' },
  { id: 'ntf_002', type: 'document', title: 'Истекает лицензия', message: 'Водительское удостоверение Волкова А. истекает 28.02.2026', read: false, createdAt: '2026-02-07T07:00:00Z' },
  { id: 'ntf_003', type: 'order', title: 'Новая заявка', message: 'Заявка ЗНТЦ-2026-002 от АО «ТехноПарк» ожидает назначения', read: false, createdAt: '2026-02-07T09:00:00Z' },
  { id: 'ntf_004', type: 'order', title: 'Рейс завершён', message: 'Заявка ЗНТЦ-2026-004 успешно доставлена в Рязань', read: true, createdAt: '2026-02-05T16:00:00Z' },
  { id: 'ntf_005', type: 'system', title: 'Обновление системы', message: 'Система обновлена до версии 1.0', read: true, createdAt: '2026-02-01T10:00:00Z' },
];

export function initializeMockData(): void {
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    setStorage(STORAGE_KEYS.USERS, SEED_USERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.VEHICLES)) {
    setStorage(STORAGE_KEYS.VEHICLES, SEED_VEHICLES);
  }
  if (!localStorage.getItem(STORAGE_KEYS.DRIVERS)) {
    setStorage(STORAGE_KEYS.DRIVERS, SEED_DRIVERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) {
    setStorage(STORAGE_KEYS.ORDERS, SEED_ORDERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
    setStorage(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
  }
}

export function getVehicles(): Vehicle[] {
  return getStorage<Vehicle[]>(STORAGE_KEYS.VEHICLES, []);
}

export function getDrivers(): Driver[] {
  return getStorage<Driver[]>(STORAGE_KEYS.DRIVERS, []);
}

export function getOrders(): Order[] {
  return getStorage<Order[]>(STORAGE_KEYS.ORDERS, []);
}

export function getNotifications(): Notification[] {
  return getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
}

export function getUnreadNotificationCount(): number {
  return getNotifications().filter(n => !n.read).length;
}

export function getOrderStatusLabel(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    draft: 'Черновик',
    new: 'Новая',
    in_progress: 'В работе',
    in_transit: 'В пути',
    delivered: 'Доставлена',
    completed: 'Завершена',
    cancelled: 'Отменена',
  };
  return map[status];
}

export function getVehicleStatusLabel(status: Vehicle['status']): string {
  const map: Record<Vehicle['status'], string> = {
    active: 'Активен',
    repair: 'Ремонт',
    inactive: 'Не активен',
  };
  return map[status];
}

export function getDriverStatusLabel(status: Driver['status']): string {
  const map: Record<Driver['status'], string> = {
    available: 'Свободен',
    on_route: 'В рейсе',
    day_off: 'Выходной',
    sick: 'Больничный',
  };
  return map[status];
}
