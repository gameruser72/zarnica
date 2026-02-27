import db from './connection.js';

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin', 'dispatcher', 'driver')) DEFAULT 'dispatcher',
      avatar TEXT,
      phone TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      license_plate TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL,
      capacity_kg INTEGER NOT NULL,
      volume_m3 REAL NOT NULL,
      fuel_type TEXT NOT NULL,
      fuel_consumption REAL NOT NULL,
      status TEXT CHECK(status IN ('active', 'repair', 'inactive')) DEFAULT 'active',
      driver_id TEXT,
      current_mileage INTEGER DEFAULT 0,
      next_maintenance_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS drivers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      license_number TEXT UNIQUE NOT NULL,
      license_categories TEXT NOT NULL,
      license_expiry TEXT NOT NULL,
      status TEXT CHECK(status IN ('available', 'on_route', 'day_off', 'sick')) DEFAULT 'available',
      rating REAL DEFAULT 5.0,
      total_trips INTEGER DEFAULT 0,
      photo TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      status TEXT CHECK(status IN ('draft', 'new', 'in_progress', 'in_transit', 'delivered', 'completed', 'cancelled')) DEFAULT 'draft',
      client_name TEXT NOT NULL,
      client_phone TEXT NOT NULL,
      cargo_name TEXT NOT NULL,
      cargo_type TEXT CHECK(cargo_type IN ('general', 'fragile', 'heavy', 'perishable')) DEFAULT 'general',
      weight_kg INTEGER NOT NULL,
      volume_m3 REAL NOT NULL,
      loading_address TEXT NOT NULL,
      unloading_address TEXT NOT NULL,
      loading_date TEXT NOT NULL,
      unloading_date TEXT,
      distance_km INTEGER,
      estimated_time TEXT,
      assigned_vehicle_id TEXT,
      assigned_driver_id TEXT,
      price INTEGER NOT NULL,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
      FOREIGN KEY (assigned_driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS routes (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      driver_id TEXT,
      vehicle_id TEXT,
      start_latitude REAL,
      start_longitude REAL,
      end_latitude REAL,
      end_longitude REAL,
      current_latitude REAL,
      current_longitude REAL,
      status TEXT CHECK(status IN ('planned', 'active', 'paused', 'completed', 'cancelled')) DEFAULT 'planned',
      started_at DATETIME,
      completed_at DATETIME,
      actual_distance_km INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      type TEXT CHECK(type IN ('order', 'maintenance', 'document', 'system')) DEFAULT 'system',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER DEFAULT 0,
      data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS warehouse_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL,
      order_id TEXT,
      status TEXT CHECK(status IN ('pending', 'received', 'shipped', 'delivered')) DEFAULT 'pending',
      location TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY DEFAULT 'default',
      company_name TEXT DEFAULT 'ООО «НТЦ Зарница»',
      company_address TEXT,
      company_phone TEXT,
      company_email TEXT,
      default_currency TEXT DEFAULT 'RUB',
      distance_unit TEXT DEFAULT 'km',
      weight_unit TEXT DEFAULT 'kg',
      maintenance_reminder_days INTEGER DEFAULT 7,
      license_expiry_reminder_days INTEGER DEFAULT 30,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS order_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      status_from TEXT,
      status_to TEXT NOT NULL,
      changed_by TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  console.log('Database initialized successfully');
}

export function seedDatabase(): void {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count > 0) {
    console.log('Database already seeded');
    return;
  }

  db.pragma('foreign_keys = OFF');

  const bcryptHash = '$2a$10$YourHashHere'; 

  const adminPasswordHash = '$2b$10$vI8aWBnW3fID.ZQ4/zo1G.q1lRps.9cGLcZEiGDMVr5yUP1KUOYTa'; 
  const users = [
    { id: 'usr_001', email: 'admin@zarnica.ru', password: adminPasswordHash, name: 'Администратор', role: 'admin' },
    { id: 'usr_002', email: 'petrov@zarnica.ru', password: adminPasswordHash, name: 'Петров Сергей', role: 'dispatcher' },
    { id: 'usr_003', email: 'ivanov@zarnica.ru', password: adminPasswordHash, name: 'Иванов Алексей', role: 'driver' },
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)
  `);

  for (const user of users) {
    insertUser.run(user.id, user.email, user.password, user.name, user.role);
  }

  const vehicles = [
    { id: 'veh_001', brand: 'ГАЗ', model: 'Газель Next', year: 2022, license_plate: 'А123БВ777', type: 'Фургон', capacity_kg: 1500, volume_m3: 12, fuel_type: 'Бензин', fuel_consumption: 12.5, status: 'active', driver_id: 'drv_001', current_mileage: 45000, next_maintenance_date: '2026-02-15' },
    { id: 'veh_002', brand: 'КАМАЗ', model: '5490', year: 2021, license_plate: 'В456ГД750', type: 'Тягач', capacity_kg: 20000, volume_m3: 82, fuel_type: 'Дизель', fuel_consumption: 32, status: 'active', driver_id: 'drv_002', current_mileage: 120000, next_maintenance_date: '2026-03-01' },
    { id: 'veh_003', brand: 'MAN', model: 'TGX 18.510', year: 2023, license_plate: 'Е789ЖЗ197', type: 'Тягач', capacity_kg: 25000, volume_m3: 92, fuel_type: 'Дизель', fuel_consumption: 28, status: 'repair', current_mileage: 67000, next_maintenance_date: '2026-02-10' },
    { id: 'veh_004', brand: 'Ford', model: 'Transit', year: 2023, license_plate: 'К012ЛМ799', type: 'Фургон', capacity_kg: 1200, volume_m3: 9, fuel_type: 'Дизель', fuel_consumption: 9.5, status: 'active', driver_id: 'drv_003', current_mileage: 23000, next_maintenance_date: '2026-04-20' },
    { id: 'veh_005', brand: 'Volvo', model: 'FH16', year: 2020, license_plate: 'Н345ОП177', type: 'Тягач', capacity_kg: 22000, volume_m3: 86, fuel_type: 'Дизель', fuel_consumption: 30, status: 'active', driver_id: 'drv_004', current_mileage: 198000, next_maintenance_date: '2026-02-28' },
    { id: 'veh_006', brand: 'ГАЗ', model: 'Валдай', year: 2021, license_plate: 'Р678СТ150', type: 'Бортовой', capacity_kg: 3500, volume_m3: 22, fuel_type: 'Дизель', fuel_consumption: 15, status: 'inactive', current_mileage: 89000, next_maintenance_date: '2026-05-10' },
  ];

  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (id, brand, model, year, license_plate, type, capacity_kg, volume_m3, fuel_type, fuel_consumption, status, driver_id, current_mileage, next_maintenance_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const v of vehicles) {
    insertVehicle.run(v.id, v.brand, v.model, v.year, v.license_plate, v.type, v.capacity_kg, v.volume_m3, v.fuel_type, v.fuel_consumption, v.status, v.driver_id, v.current_mileage, v.next_maintenance_date);
  }

  const drivers = [
    { id: 'drv_001', name: 'Козлов Дмитрий', phone: '+7(915)123-45-67', email: 'kozlov@zarnica.ru', license_number: '77 23 456789', license_categories: 'B,C', license_expiry: '2027-05-20', status: 'on_route', rating: 4.8, total_trips: 234 },
    { id: 'drv_002', name: 'Сидоров Максим', phone: '+7(916)234-56-78', email: 'sidorov@zarnica.ru', license_number: '50 12 345678', license_categories: 'B,C,CE', license_expiry: '2026-11-15', status: 'available', rating: 4.5, total_trips: 189 },
    { id: 'drv_003', name: 'Николаев Артём', phone: '+7(917)345-67-89', email: 'nikolaev@zarnica.ru', license_number: '99 34 567890', license_categories: 'B,C', license_expiry: '2028-03-10', status: 'available', rating: 4.9, total_trips: 156 },
    { id: 'drv_004', name: 'Фёдоров Иван', phone: '+7(918)456-78-90', email: 'fedorov@zarnica.ru', license_number: '77 45 678901', license_categories: 'B,C,CE,D', license_expiry: '2026-08-25', status: 'on_route', rating: 4.7, total_trips: 312 },
    { id: 'drv_005', name: 'Волков Андрей', phone: '+7(919)567-89-01', email: 'volkov@zarnica.ru', license_number: '50 56 789012', license_categories: 'B,C', license_expiry: '2026-02-28', status: 'day_off', rating: 4.3, total_trips: 98 },
  ];

  const insertDriver = db.prepare(`
    INSERT INTO drivers (id, name, phone, email, license_number, license_categories, license_expiry, status, rating, total_trips)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const d of drivers) {
    insertDriver.run(d.id, d.name, d.phone, d.email, d.license_number, d.license_categories, d.license_expiry, d.status, d.rating, d.total_trips);
  }

  const orders = [
    { id: 'ord_001', order_number: 'ЗНТЦ-2026-001', status: 'in_transit', client_name: 'ООО «Ромашка»', client_phone: '+7(999)123-45-67', cargo_name: 'Офисная мебель', cargo_type: 'general', weight_kg: 500, volume_m3: 8, loading_address: 'г. Москва, ул. Ленина, д. 1', unloading_address: 'г. Санкт-Петербург, пр. Невский, д. 10', loading_date: '2026-02-07', unloading_date: '2026-02-08', distance_km: 712, estimated_time: '8ч 30м', assigned_vehicle_id: 'veh_001', assigned_driver_id: 'drv_001', price: 45000 },
    { id: 'ord_002', order_number: 'ЗНТЦ-2026-002', status: 'new', client_name: 'АО «ТехноПарк»', client_phone: '+7(999)234-56-78', cargo_name: 'Электроника', cargo_type: 'fragile', weight_kg: 200, volume_m3: 3, loading_address: 'г. Москва, ул. Киевская, д. 22', unloading_address: 'г. Нижний Новгород, ул. Горького, д. 5', loading_date: '2026-02-09', unloading_date: '2026-02-10', distance_km: 420, estimated_time: '5ч 15м', price: 28000 },
    { id: 'ord_003', order_number: 'ЗНТЦ-2026-003', status: 'in_progress', client_name: 'ИП Смирнов', client_phone: '+7(999)345-67-89', cargo_name: 'Строительные материалы', cargo_type: 'heavy', weight_kg: 5000, volume_m3: 15, loading_address: 'г. Москва, Каширское ш., д. 50', unloading_address: 'г. Тула, ул. Советская, д. 3', loading_date: '2026-02-08', unloading_date: '2026-02-08', distance_km: 180, estimated_time: '2ч 45м', assigned_vehicle_id: 'veh_005', assigned_driver_id: 'drv_004', price: 18000 },
    { id: 'ord_004', order_number: 'ЗНТЦ-2026-004', status: 'completed', client_name: 'ООО «Горизонт»', client_phone: '+7(999)456-78-90', cargo_name: 'Продукты питания', cargo_type: 'perishable', weight_kg: 800, volume_m3: 6, loading_address: 'г. Москва, ул. Лесная, д. 8', unloading_address: 'г. Рязань, ул. Первомайская, д. 12', loading_date: '2026-02-05', unloading_date: '2026-02-05', distance_km: 196, estimated_time: '2ч 50м', assigned_vehicle_id: 'veh_004', assigned_driver_id: 'drv_003', price: 15000 },
    { id: 'ord_005', order_number: 'ЗНТЦ-2026-005', status: 'draft', client_name: 'ЗАО «Спецстрой»', client_phone: '+7(999)567-89-01', cargo_name: 'Металлоконструкции', cargo_type: 'heavy', weight_kg: 12000, volume_m3: 40, loading_address: 'г. Москва, Варшавское ш., д. 100', unloading_address: 'г. Воронеж, ул. Кольцовская, д. 25', loading_date: '2026-02-12', unloading_date: '2026-02-13', distance_km: 515, estimated_time: '6ч 40м', price: 55000 },
    { id: 'ord_006', order_number: 'ЗНТЦ-2026-006', status: 'cancelled', client_name: 'ООО «Вега»', client_phone: '+7(999)678-90-12', cargo_name: 'Текстиль', cargo_type: 'general', weight_kg: 300, volume_m3: 10, loading_address: 'г. Москва, ул. Профсоюзная, д. 33', unloading_address: 'г. Казань, ул. Баумана, д. 18', loading_date: '2026-02-06', unloading_date: '2026-02-07', distance_km: 815, estimated_time: '10ч', price: 52000 },
    { id: 'ord_007', order_number: 'ЗНТЦ-2026-007', status: 'in_transit', client_name: 'ООО «ПромАльянс»', client_phone: '+7(999)789-01-23', cargo_name: 'Оборудование', cargo_type: 'fragile', weight_kg: 1500, volume_m3: 7, loading_address: 'г. Москва, ул. Автозаводская, д. 14', unloading_address: 'г. Самара, Московское ш., д. 56', loading_date: '2026-02-07', unloading_date: '2026-02-08', distance_km: 1050, estimated_time: '13ч', assigned_vehicle_id: 'veh_005', assigned_driver_id: 'drv_004', price: 68000 },
  ];

  const insertOrder = db.prepare(`
    INSERT INTO orders (id, order_number, status, client_name, client_phone, cargo_name, cargo_type, weight_kg, volume_m3, loading_address, unloading_address, loading_date, unloading_date, distance_km, estimated_time, assigned_vehicle_id, assigned_driver_id, price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const o of orders) {
    insertOrder.run(o.id, o.order_number, o.status, o.client_name, o.client_phone, o.cargo_name, o.cargo_type, o.weight_kg, o.volume_m3, o.loading_address, o.unloading_address, o.loading_date, o.unloading_date, o.distance_km, o.estimated_time, o.assigned_vehicle_id, o.assigned_driver_id, o.price);
  }

  const notifications = [
    { id: 'ntf_001', type: 'maintenance', title: 'Плановое ТО', message: 'MAN TGX 18.510 (Е789ЖЗ197) — ТО через 3 дня', read: 0 },
    { id: 'ntf_002', type: 'document', title: 'Истекает лицензия', message: 'Водительское удостоверение Волкова А. истекает 28.02.2026', read: 0 },
    { id: 'ntf_003', type: 'order', title: 'Новая заявка', message: 'Заявка ЗНТЦ-2026-002 от АО «ТехноПарк» ожидает назначения', read: 0 },
    { id: 'ntf_004', type: 'order', title: 'Рейс завершён', message: 'Заявка ЗНТЦ-2026-004 успешно доставлена в Рязань', read: 1 },
    { id: 'ntf_005', type: 'system', title: 'Обновление системы', message: 'Система обновлена до версии 1.0', read: 1 },
  ];

  const insertNotification = db.prepare(`
    INSERT INTO notifications (id, type, title, message, read)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const n of notifications) {
    insertNotification.run(n.id, n.type, n.title, n.message, n.read);
  }

  const warehouseItems = [
    { id: 'wh_001', name: 'Офисная мебель', quantity: 15, unit: 'мест', order_id: 'ЗНТЦ-2026-001', status: 'received' },
    { id: 'wh_002', name: 'Электроника', quantity: 8, unit: 'коробок', order_id: 'ЗНТЦ-2026-002', status: 'pending' },
    { id: 'wh_003', name: 'Строительные материалы', quantity: 50, unit: 'мешков', order_id: 'ЗНТЦ-2026-003', status: 'shipped' },
    { id: 'wh_004', name: 'Металлоконструкции', quantity: 12, unit: 'паллет', order_id: 'ЗНТЦ-2026-005', status: 'pending' },
  ];

  const insertWarehouse = db.prepare(`
    INSERT INTO warehouse_items (id, name, quantity, unit, order_id, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const w of warehouseItems) {
    insertWarehouse.run(w.id, w.name, w.quantity, w.unit, w.order_id, w.status);
  }

  db.prepare(`
    INSERT INTO settings (id, company_name, company_phone, company_email)
    VALUES ('default', 'ООО «НТЦ Зарница»', '+7(495)123-45-67', 'info@zarnica.ru')
  `).run();

  db.pragma('foreign_keys = ON');

  console.log('Database seeded successfully');
}

export default { initializeDatabase, seedDatabase };
