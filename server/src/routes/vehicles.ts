import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireDispatcher } from '../middleware/auth.js';
import { generateId } from '../utils/helpers.js';

const router = Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const vehicles = db.prepare(`
      SELECT v.*, d.name as driver_name
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      ORDER BY v.created_at DESC
    `).all();
    res.json(vehicles);
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const vehicle = db.prepare(`
      SELECT v.*, d.name as driver_name
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      WHERE v.id = ?
    `).get(id);

    if (!vehicle) {
      res.status(404).json({ error: 'Vehicle not found' });
      return;
    }

    res.json(vehicle);
  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const {
    brand, model, year, license_plate, type,
    capacity_kg, volume_m3, fuel_type, fuel_consumption,
    status, driver_id, current_mileage, next_maintenance_date
  } = req.body;

  if (!brand || !model || !year || !license_plate || !type) {
    res.status(400).json({ error: 'Required fields missing' });
    return;
  }

  try {
    const existing = db.prepare('SELECT id FROM vehicles WHERE license_plate = ?').get(license_plate);
    if (existing) {
      res.status(409).json({ error: 'Vehicle with this license plate already exists' });
      return;
    }

    const id = generateId('veh');

    db.prepare(`
      INSERT INTO vehicles (
        id, brand, model, year, license_plate, type, capacity_kg, volume_m3,
        fuel_type, fuel_consumption, status, driver_id, current_mileage, next_maintenance_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, brand, model, year, license_plate, type,
      capacity_kg || 0, volume_m3 || 0, fuel_type || 'Дизель',
      fuel_consumption || 0, status || 'active', driver_id || null,
      current_mileage || 0, next_maintenance_date || null
    );

    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
    res.status(201).json(vehicle);
  } catch (error) {
    console.error('Create vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, requireDispatcher, (req: AuthRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const existing = db.prepare('SELECT id FROM vehicles WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Vehicle not found' });
      return;
    }

    const allowedFields = [
      'brand', 'model', 'year', 'license_plate', 'type',
      'capacity_kg', 'volume_m3', 'fuel_type', 'fuel_consumption',
      'status', 'driver_id', 'current_mileage', 'next_maintenance_date'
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

    db.prepare('BEGIN').run();

    try {
      db.prepare(`UPDATE vehicles SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

      if (updates.driver_id && updates.driver_id !== '') {
        db.prepare("UPDATE drivers SET status = 'on_route', vehicle_id = ? WHERE id = ?").run(id, updates.driver_id);
      }

      db.prepare('COMMIT').run();
    } catch (error) {
      db.prepare('ROLLBACK').run();
      throw error;
    }

    const vehicle = db.prepare(`
      SELECT v.*, d.name as driver_name
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      WHERE v.id = ?
    `).get(id);

    res.json(vehicle);
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireDispatcher, (req, res) => {
  const { id } = req.params;

  try {
    const result = db.prepare('DELETE FROM vehicles WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'Vehicle not found' });
      return;
    }

    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/available/list', authenticateToken, (req, res) => {
  try {
    const vehicles = db.prepare(`
      SELECT id, brand, model, license_plate, type, capacity_kg
      FROM vehicles
      WHERE status = 'active'
      ORDER BY brand, model
    `).all();
    res.json(vehicles);
  } catch (error) {
    console.error('Get available vehicles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
