import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireDispatcher } from '../middleware/auth.js';
import { generateId } from '../utils/helpers.js';

const router = Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const drivers = db.prepare(`
      SELECT d.*, v.id as vehicle_id, v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      ORDER BY d.created_at DESC
    `).all();
    res.json(drivers);
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', authenticateToken, (req: AuthRequest, res) => {
  const userId = req.user?.id;
  
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const driver = db.prepare(`
      SELECT d.*, v.id as vehicle_id, v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.user_id = ?
    `).get(userId);

    if (!driver) {
      res.status(404).json({ error: 'Driver profile not found' });
      return;
    }

    res.json(driver);
  } catch (error) {
    console.error('Get current driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const driver = db.prepare(`
      SELECT d.*, v.id as vehicle_id, v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.id = ?
    `).get(id);

    if (!driver) {
      res.status(404).json({ error: 'Driver not found' });
      return;
    }

    res.json(driver);
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const {
    name, phone, email, license_number, license_categories,
    license_expiry, status, vehicle_id, rating, photo
  } = req.body;

  if (!name || !phone || !license_number || !license_expiry) {
    res.status(400).json({ error: 'Required fields missing' });
    return;
  }

  try {
    const existing = db.prepare('SELECT id FROM drivers WHERE license_number = ?').get(license_number);
    if (existing) {
      res.status(409).json({ error: 'Driver with this license number already exists' });
      return;
    }

    const id = generateId('drv');

    db.prepare(`
      INSERT INTO drivers (
        id, name, phone, email, license_number, license_categories,
        license_expiry, status, rating, photo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, name, phone, email || null, license_number,
      Array.isArray(license_categories) ? license_categories.join(',') : license_categories,
      license_expiry, status || 'available',
      rating || 5.0, photo || null
    );

    if (vehicle_id) {
      db.prepare('UPDATE vehicles SET driver_id = ? WHERE id = ?').run(id, vehicle_id);
    }

    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(id);
    res.status(201).json(driver);
  } catch (error) {
    console.error('Create driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const existing = db.prepare('SELECT id FROM drivers WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Driver not found' });
      return;
    }

    const allowedFields = [
      'name', 'phone', 'email', 'license_number', 'license_categories',
      'license_expiry', 'status', 'rating', 'photo', 'total_trips'
    ];

    const setClauses: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        if (key === 'license_categories' && Array.isArray(value)) {
          setClauses.push(`${key} = ?`);
          values.push(value.join(','));
        } else {
          setClauses.push(`${key} = ?`);
          values.push(value);
        }
      }
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare('BEGIN').run();

    try {
      db.prepare(`UPDATE drivers SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

      if (updates.vehicle_id !== undefined) {
        db.prepare('UPDATE vehicles SET driver_id = NULL WHERE driver_id = ?').run(id);
        
        if (updates.vehicle_id && updates.vehicle_id !== '') {
          db.prepare('UPDATE vehicles SET driver_id = ? WHERE id = ?').run(id, updates.vehicle_id);
        }
      }

      db.prepare('COMMIT').run();
    } catch (error) {
      db.prepare('ROLLBACK').run();
      throw error;
    }

    const driver = db.prepare(`
      SELECT d.*, v.id as vehicle_id, v.brand as vehicle_brand, v.model as vehicle_model, v.license_plate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.id = ?
    `).get(id);

    res.json(driver);
  } catch (error) {
    console.error('Update driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireDispatcher, (req, res) => {
  const { id } = req.params;

  try {
    db.prepare('UPDATE vehicles SET driver_id = NULL WHERE driver_id = ?').run(id);
    
    const result = db.prepare('DELETE FROM drivers WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'Driver not found' });
      return;
    }

    res.json({ message: 'Driver deleted successfully' });
  } catch (error) {
    console.error('Delete driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/available/list', authenticateToken, (req, res) => {
  try {
    const drivers = db.prepare(`
      SELECT id, name, phone, license_categories, rating
      FROM drivers
      WHERE status = 'available'
      ORDER BY name
    `).all();
    res.json(drivers);
  } catch (error) {
    console.error('Get available drivers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
