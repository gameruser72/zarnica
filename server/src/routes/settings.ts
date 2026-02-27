import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    let settings = db.prepare('SELECT * FROM settings WHERE id = ?').get('default');
    
    if (!settings) {
      db.prepare(`
        INSERT INTO settings (id, company_name, company_phone, company_email)
        VALUES ('default', 'ООО «НТЦ Зарница»', '+7(495)123-45-67', 'info@zarnica.ru')
      `).run();
      settings = db.prepare('SELECT * FROM settings WHERE id = ?').get('default');
    }

    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const {
    company_name, company_address, company_phone, company_email,
    default_currency, distance_unit, weight_unit,
    maintenance_reminder_days, license_expiry_reminder_days
  } = req.body;

  try {
    const allowedFields = [
      'company_name', 'company_address', 'company_phone', 'company_email',
      'default_currency', 'distance_unit', 'weight_unit',
      'maintenance_reminder_days', 'license_expiry_reminder_days'
    ];

    const setClauses: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(req.body)) {
      if (allowedFields.includes(key) && value !== undefined) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push('default');

    db.prepare(`UPDATE settings SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

    const settings = db.prepare('SELECT * FROM settings WHERE id = ?').get('default');
    res.json(settings);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats/dashboard', authenticateToken, (req, res) => {
  try {
    const orderStats = db.prepare(`
      SELECT 
        COUNT(*) as total_orders,
        SUM(CASE WHEN status IN ('new', 'in_progress', 'in_transit') THEN 1 ELSE 0 END) as active_orders,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_orders,
        SUM(CASE WHEN status != 'cancelled' THEN price ELSE 0 END) as total_revenue
      FROM orders
    `).get();

    const vehicleStats = db.prepare(`
      SELECT 
        COUNT(*) as total_vehicles,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_vehicles,
        SUM(CASE WHEN status = 'repair' THEN 1 ELSE 0 END) as in_repair
      FROM vehicles
    `).get();

    const driverStats = db.prepare(`
      SELECT 
        COUNT(*) as total_drivers,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available_drivers,
        SUM(CASE WHEN status = 'on_route' THEN 1 ELSE 0 END) as on_route_drivers
      FROM drivers
    `).get();

    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const maintenanceAlerts = db.prepare(`
      SELECT v.id, v.brand, v.model, v.license_plate, v.next_maintenance_date,
        'maintenance' as alert_type,
        'Требуется ТО' as alert_title
      FROM vehicles v
      WHERE v.next_maintenance_date <= ? AND v.status != 'inactive'
    `).all(thirtyDaysFromNow);

    const licenseAlerts = db.prepare(`
      SELECT d.id, d.name, d.license_number, d.license_expiry,
        'document' as alert_type,
        'Истекает лицензия' as alert_title
      FROM drivers d
      WHERE d.license_expiry <= ?
    `).all(thirtyDaysFromNow);

    res.json({
      orders: orderStats,
      vehicles: vehicleStats,
      drivers: driverStats,
      alerts: [...maintenanceAlerts, ...licenseAlerts]
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
