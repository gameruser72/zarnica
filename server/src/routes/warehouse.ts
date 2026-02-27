import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireDispatcher } from '../middleware/auth.js';
import { generateId } from '../utils/helpers.js';

const router = Router();

router.get('/', authenticateToken, (req, res) => {
  const { status, order_id } = req.query;

  try {
    let query = `
      SELECT w.*, o.client_name, o.order_number
      FROM warehouse_items w
      LEFT JOIN orders o ON w.order_id = o.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ' AND w.status = ?';
      params.push(status);
    }

    if (order_id) {
      query += ' AND w.order_id = ?';
      params.push(order_id);
    }

    query += ' ORDER BY w.created_at DESC';

    const items = db.prepare(query).all(...params);
    res.json(items);
  } catch (error) {
    console.error('Get warehouse items error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats/overview', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total_items,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
        SUM(CASE WHEN status = 'received' THEN 1 ELSE 0 END) as received_count,
        SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) as shipped_count,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_count
      FROM warehouse_items
    `).get();

    res.json(stats);
  } catch (error) {
    console.error('Get warehouse stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const item = db.prepare(`
      SELECT w.*, o.client_name, o.order_number
      FROM warehouse_items w
      LEFT JOIN orders o ON w.order_id = o.id
      WHERE w.id = ?
    `).get(id);

    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    res.json(item);
  } catch (error) {
    console.error('Get warehouse item error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { name, quantity, unit, order_id, location, notes } = req.body;

  if (!name || quantity === undefined || !unit) {
    res.status(400).json({ error: 'Name, quantity and unit are required' });
    return;
  }

  try {
    const id = generateId('wh');

    db.prepare(`
      INSERT INTO warehouse_items (id, name, quantity, unit, order_id, location, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, quantity, unit, order_id || null, location || null, notes || null);

    const item = db.prepare('SELECT * FROM warehouse_items WHERE id = ?').get(id);
    res.status(201).json(item);
  } catch (error) {
    console.error('Create warehouse item error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const existing = db.prepare('SELECT id FROM warehouse_items WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    const allowedFields = ['name', 'quantity', 'unit', 'status', 'location', 'notes'];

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

    db.prepare(`UPDATE warehouse_items SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

    const item = db.prepare('SELECT * FROM warehouse_items WHERE id = ?').get(id);
    res.json(item);
  } catch (error) {
    console.error('Update warehouse item error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireDispatcher, (req, res) => {
  const { id } = req.params;

  try {
    const result = db.prepare('DELETE FROM warehouse_items WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('Delete warehouse item error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
