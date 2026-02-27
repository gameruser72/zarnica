import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireDispatcher } from '../middleware/auth.js';
import { generateId } from '../utils/helpers.js';

const router = Router();

export interface Route {
  id: string;
  order_id: string;
  driver_id?: string;
  vehicle_id?: string;
  start_latitude?: number;
  start_longitude?: number;
  end_latitude?: number;
  end_longitude?: number;
  current_latitude?: number;
  current_longitude?: number;
  status: string;
  started_at?: string;
  completed_at?: string;
  actual_distance_km?: number;
  created_at: string;
  updated_at: string;
}

router.get('/', authenticateToken, (req, res) => {
  const { status } = req.query;

  try {
    let query = `
      SELECT r.*, 
        o.order_number, o.client_name, o.loading_address, o.unloading_address,
        d.name as driver_name,
        v.brand as vehicle_brand, v.model as vehicle_model
      FROM routes r
      JOIN orders o ON r.order_id = o.id
      LEFT JOIN drivers d ON r.driver_id = d.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
    `;
    const params: any[] = [];

    if (status) {
      query += ' WHERE r.status = ?';
      params.push(status);
    }

    query += ' ORDER BY r.created_at DESC';

    const routes = db.prepare(query).all(...params);
    res.json(routes);
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/active/list', authenticateToken, (req, res) => {
  try {
    const routes = db.prepare(`
      SELECT r.*, 
        o.order_number, o.client_name, o.loading_address, o.unloading_address,
        o.distance_km as planned_distance,
        d.name as driver_name, d.phone as driver_phone,
        v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM routes r
      JOIN orders o ON r.order_id = o.id
      LEFT JOIN drivers d ON r.driver_id = d.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.status IN ('planned', 'active', 'paused')
      ORDER BY r.created_at DESC
    `).all() as Route[];

    const ordersWithoutRoutes = db.prepare(`
      SELECT 
        o.id as order_id,
        o.order_number,
        o.client_name,
        o.loading_address,
        o.unloading_address,
        o.distance_km as planned_distance,
        d.name as driver_name,
        d.phone as driver_phone,
        v.brand as vehicle_brand,
        v.model as vehicle_model,
        v.license_plate,
        CASE 
          WHEN o.status = 'in_progress' THEN 'planned'
          WHEN o.status = 'in_transit' THEN 'active'
          ELSE 'planned'
        END as status,
        o.assigned_driver_id as driver_id,
        o.assigned_vehicle_id as vehicle_id
      FROM orders o
      LEFT JOIN drivers d ON o.assigned_driver_id = d.id
      LEFT JOIN vehicles v ON o.assigned_vehicle_id = v.id
      LEFT JOIN routes r ON r.order_id = o.id
      WHERE o.status IN ('in_progress', 'in_transit')
        AND r.id IS NULL
      ORDER BY o.updated_at DESC
    `).all();

    const combined = [...routes, ...ordersWithoutRoutes];
    res.json(combined);
  } catch (error) {
    console.error('Get active routes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const route = db.prepare(`
      SELECT r.*, 
        o.order_number, o.client_name, o.loading_address, o.unloading_address,
        o.cargo_name, o.weight_kg,
        d.name as driver_name, d.phone as driver_phone,
        v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM routes r
      JOIN orders o ON r.order_id = o.id
      LEFT JOIN drivers d ON r.driver_id = d.id
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      WHERE r.id = ?
    `).get(id);

    if (!route) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }

    res.json(route);
  } catch (error) {
    console.error('Get route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const {
    order_id, driver_id, vehicle_id,
    start_latitude, start_longitude, end_latitude, end_longitude
  } = req.body;

  if (!order_id) {
    res.status(400).json({ error: 'Order ID is required' });
    return;
  }

  try {
    const existing = db.prepare('SELECT id FROM routes WHERE order_id = ? AND status != ?').get(order_id, 'completed');
    if (existing) {
      res.status(409).json({ error: 'Active route already exists for this order' });
      return;
    }

    const id = generateId('rte');

    db.prepare(`
      INSERT INTO routes (
        id, order_id, driver_id, vehicle_id,
        start_latitude, start_longitude, end_latitude, end_longitude,
        current_latitude, current_longitude, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, order_id, driver_id || null, vehicle_id || null,
      start_latitude || null, start_longitude || null,
      end_latitude || null, end_longitude || null,
      start_latitude || null, start_longitude || null,
      'planned'
    );

    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(id);
    res.status(201).json(route);
  } catch (error) {
    console.error('Create route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/start', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;

  try {
    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(id) as Route | undefined;
    if (!route) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }

    db.prepare(`
      UPDATE routes SET status = 'active', started_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);

    db.prepare("UPDATE orders SET status = 'in_transit', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(route.order_id);

    if (route.driver_id) {
      db.prepare("UPDATE drivers SET status = 'on_route' WHERE id = ?").run(route.driver_id);
    }

    const updated = db.prepare('SELECT * FROM routes WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Start route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/location', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { latitude, longitude } = req.body;

  if (latitude === undefined || longitude === undefined) {
    res.status(400).json({ error: 'Latitude and longitude are required' });
    return;
  }

  try {
    db.prepare(`
      UPDATE routes SET current_latitude = ?, current_longitude = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(latitude, longitude, id);

    res.json({ message: 'Location updated' });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/complete', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { actual_distance_km } = req.body;

  try {
    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(id) as Route | undefined;
    if (!route) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }

    db.prepare(`
      UPDATE routes SET 
        status = 'completed', 
        completed_at = CURRENT_TIMESTAMP,
        actual_distance_km = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(actual_distance_km || 0, id);

    db.prepare("UPDATE orders SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(route.order_id);

    if (route.driver_id) {
      db.prepare("UPDATE drivers SET status = 'available', total_trips = total_trips + 1 WHERE id = ?").run(route.driver_id);
    }

    const updated = db.prepare('SELECT * FROM routes WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Complete route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireDispatcher, (req, res) => {
  const { id } = req.params;

  try {
    const result = db.prepare('DELETE FROM routes WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }

    res.json({ message: 'Route deleted successfully' });
  } catch (error) {
    console.error('Delete route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
