import { Router } from 'express';
import db from '../database/connection.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { generateId } from '../utils/helpers.js';

const router = Router();

export interface Notification {
  id: string;
  user_id?: string;
  type: string;
  title: string;
  message: string;
  read: number;
  data?: string;
  created_at: string;
}

router.get('/', authenticateToken, (req: AuthRequest, res) => {
  const { unread_only } = req.query;

  try {
    let query = `
      SELECT * FROM notifications
      WHERE user_id = ? OR user_id IS NULL
    `;
    const params: any[] = [req.user?.id];

    if (unread_only === 'true') {
      query += ' AND read = 0';
    }

    query += ' ORDER BY created_at DESC';

    const notifications = db.prepare(query).all(...params);
    res.json(notifications);
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/count/unread', authenticateToken, (req: AuthRequest, res) => {
  try {
    const result = db.prepare(`
      SELECT COUNT(*) as count FROM notifications
      WHERE (user_id = ? OR user_id IS NULL) AND read = 0
    `).get(req.user?.id) as { count: number };

    res.json({ count: result.count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export function createNotification(
  type: string,
  title: string,
  message: string,
  userId?: string,
  data?: any
): string {
  const id = generateId('ntf');
  
  db.prepare(`
    INSERT INTO notifications (id, type, title, message, user_id, data)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, type, title, message, userId || null, data ? JSON.stringify(data) : null);

  return id;
}

router.put('/:id/read', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;

  try {
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(id, req.user?.id);
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/read/all', authenticateToken, (req: AuthRequest, res) => {
  try {
    db.prepare('UPDATE notifications SET read = 1 WHERE (user_id = ? OR user_id IS NULL)').run(req.user?.id);
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;

  try {
    db.prepare('DELETE FROM notifications WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(id, req.user?.id);
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req: AuthRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }

  const { type, title, message, user_id, data } = req.body;

  if (!type || !title || !message) {
    res.status(400).json({ error: 'Type, title and message are required' });
    return;
  }

  try {
    const id = createNotification(type, title, message, user_id, data);
    const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id);
    res.status(201).json(notification);
  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
