import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireAdmin, (req, res) => {
  try {
    const users = db.prepare(`
      SELECT id, email, name, role, avatar, phone, is_active, created_at
      FROM users
      ORDER BY created_at DESC
    `).all();
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;

  if (req.user?.role !== 'admin' && req.user?.id !== id) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  try {
    const user = db.prepare(`
      SELECT id, email, name, role, avatar, phone, is_active, created_at
      FROM users WHERE id = ?
    `).get(id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { name, phone, avatar, role, is_active } = req.body;

  if (req.user?.role !== 'admin' && req.user?.id !== id) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  if (req.user?.role !== 'admin' && (role || is_active !== undefined)) {
    res.status(403).json({ error: 'Only admin can change role or status' });
    return;
  }

  try {
    const updates: string[] = [];
    const values: any[] = [];

    if (name) {
      updates.push('name = ?');
      values.push(name);
    }
    if (phone) {
      updates.push('phone = ?');
      values.push(phone);
    }
    if (avatar) {
      updates.push('avatar = ?');
      values.push(avatar);
    }
    if (req.user?.role === 'admin') {
      if (role) {
        updates.push('role = ?');
        values.push(role);
      }
      if (is_active !== undefined) {
        updates.push('is_active = ?');
        values.push(is_active ? 1 : 0);
      }
    }

    if (updates.length === 0) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const updated = db.prepare(`
      SELECT id, email, name, role, avatar, phone, is_active
      FROM users WHERE id = ?
    `).get(id);

    res.json(updated);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;

  try {
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
