import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireDispatcher } from '../middleware/auth.js';
import { generateId, generateOrderNumber } from '../utils/helpers.js';

const router = Router();

export interface Order {
  id: string;
  order_number: string;
  status: string;
  client_name: string;
  client_phone: string;
  cargo_name: string;
  cargo_type: string;
  weight_kg: number;
  volume_m3: number;
  loading_address: string;
  unloading_address: string;
  loading_date: string;
  unloading_date?: string;
  distance_km: number;
  estimated_time: string;
  assigned_vehicle_id?: string;
  assigned_driver_id?: string;
  price: number;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

router.get('/', authenticateToken, (req, res) => {
  const { status, limit = '100', offset = '0' } = req.query;

  try {
    let query = `
      SELECT o.*, 
        v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate,
        d.name as driver_name
      FROM orders o
      LEFT JOIN vehicles v ON o.assigned_vehicle_id = v.id
      LEFT JOIN drivers d ON o.assigned_driver_id = d.id
    `;
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' WHERE o.status = ?';
      params.push(status);
    }

    query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit as string), parseInt(offset as string));

    const orders = db.prepare(query).all(...params);
    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats/overview', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
        SUM(CASE WHEN status = 'in_transit' THEN 1 ELSE 0 END) as in_transit_count,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
        SUM(CASE WHEN status != 'cancelled' THEN price ELSE 0 END) as total_revenue
      FROM orders
    `).get();

    res.json(stats);
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const order = db.prepare(`
      SELECT o.*, 
        v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate,
        d.name as driver_name, d.phone as driver_phone
      FROM orders o
      LEFT JOIN vehicles v ON o.assigned_vehicle_id = v.id
      LEFT JOIN drivers d ON o.assigned_driver_id = d.id
      WHERE o.id = ?
    `).get(id);

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const history = db.prepare(`
      SELECT oh.*, u.name as changed_by_name
      FROM order_history oh
      LEFT JOIN users u ON oh.changed_by = u.id
      WHERE oh.order_id = ?
      ORDER BY oh.created_at DESC
    `).all(id);

    res.json({ ...order, history });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const {
    client_name, client_phone, cargo_name, cargo_type,
    weight_kg, volume_m3, loading_address, unloading_address,
    loading_date, unloading_date, distance_km, estimated_time,
    assigned_vehicle_id, assigned_driver_id, price
  } = req.body;

  if (!client_name || !cargo_name || !loading_address || !unloading_address || !loading_date) {
    res.status(400).json({ error: 'Required fields missing' });
    return;
  }

  try {
    const id = generateId('ord');
    const orderNumber = generateOrderNumber();

    db.prepare(`
      INSERT INTO orders (
        id, order_number, status, client_name, client_phone, cargo_name, cargo_type,
        weight_kg, volume_m3, loading_address, unloading_address, loading_date,
        unloading_date, distance_km, estimated_time, assigned_vehicle_id,
        assigned_driver_id, price, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, orderNumber, 'new', client_name, client_phone || '', cargo_name,
      cargo_type || 'general', weight_kg || 0, volume_m3 || 0,
      loading_address, unloading_address, loading_date, unloading_date || null,
      distance_km || 0, estimated_time || '', assigned_vehicle_id || null,
      assigned_driver_id || null, price || 0, req.user?.id
    );

    if (assigned_driver_id) {
      db.prepare("UPDATE drivers SET status = 'on_route' WHERE id = ?").run(assigned_driver_id);
    }

    db.prepare(`
      INSERT INTO order_history (order_id, status_to, changed_by, notes)
      VALUES (?, ?, ?, ?)
    `).run(id, 'new', req.user?.id, 'Order created');

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const existing = db.prepare('SELECT status FROM orders WHERE id = ?').get(id) as { status: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const allowedFields = [
      'client_name', 'client_phone', 'cargo_name', 'cargo_type',
      'weight_kg', 'volume_m3', 'loading_address', 'unloading_address',
      'loading_date', 'unloading_date', 'distance_km', 'estimated_time',
      'assigned_vehicle_id', 'assigned_driver_id', 'price', 'status'
    ];

    const setClauses: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE orders SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

    if (updates.status && updates.status !== existing.status) {
      db.prepare(`
        INSERT INTO order_history (order_id, status_from, status_to, changed_by, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, existing.status, updates.status, req.user?.id, 'Status updated');

      const updatedOrder = db.prepare('SELECT assigned_driver_id FROM orders WHERE id = ?').get(id) as { assigned_driver_id?: string } | undefined;
      if (updatedOrder?.assigned_driver_id) {
        if (updates.status === 'completed' || updates.status === 'cancelled') {
          db.prepare("UPDATE drivers SET status = 'available' WHERE id = ?").run(updatedOrder.assigned_driver_id);
        } else if (updates.status === 'in_transit') {
          db.prepare("UPDATE drivers SET status = 'on_route' WHERE id = ?").run(updatedOrder.assigned_driver_id);
        }
      }
    }

    const order = db.prepare(`
      SELECT o.*, 
        v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate,
        d.name as driver_name
      FROM orders o
      LEFT JOIN vehicles v ON o.assigned_vehicle_id = v.id
      LEFT JOIN drivers d ON o.assigned_driver_id = d.id
      WHERE o.id = ?
    `).get(id);

    res.json(order);
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireDispatcher, (req, res) => {
  const { id } = req.params;

  try {
    const order = db.prepare('SELECT assigned_driver_id FROM orders WHERE id = ?').get(id) as { assigned_driver_id?: string } | undefined;
    
    const result = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order?.assigned_driver_id) {
      db.prepare("UPDATE drivers SET status = 'available' WHERE id = ?").run(order.assigned_driver_id);
    }

    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Delete order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
