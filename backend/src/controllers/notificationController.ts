import { Request, Response } from 'express';
import { pool } from '../db/index.js';

export class NotificationController {
  /**
   * GET /api/v1/notifications
   * Mendapatkan daftar notifikasi untuk user yang sedang login
   */
  static async getMyNotifications(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.id;
    if (!userId) {
      res.status(401).json({ success: false, data: null, error: 'Unauthorized' });
      return;
    }

    try {
      const query = `
        SELECT id, report_id, title, message, type, is_read, created_at
        FROM notifications
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 50;
      `;
      const result = await pool.query(query, [userId]);

      const countQuery = `
        SELECT COUNT(*)::int AS unread_count
        FROM notifications
        WHERE user_id = $1 AND is_read = FALSE;
      `;
      const countRes = await pool.query(countQuery, [userId]);

      res.status(200).json({
        success: true,
        data: {
          notifications: result.rows,
          unread_count: countRes.rows[0]?.unread_count || 0,
        },
        error: null,
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ success: false, data: null, error: 'Internal server error' });
    }
  }

  /**
   * PATCH /api/v1/notifications/:id/read
   * Menandai satu notifikasi telah dibaca
   */
  static async markAsRead(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.id;
    const { id } = req.params;

    try {
      await pool.query(
        'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
        [id, userId]
      );

      res.status(200).json({ success: true, data: { message: 'Marked as read' }, error: null });
    } catch (error) {
      console.error('Error marking notification read:', error);
      res.status(500).json({ success: false, data: null, error: 'Internal server error' });
    }
  }

  /**
   * PATCH /api/v1/notifications/read-all
   * Menandai seluruh notifikasi user telah dibaca
   */
  static async markAllAsRead(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.id;

    try {
      await pool.query(
        'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
        [userId]
      );

      res.status(200).json({ success: true, data: { message: 'All marked as read' }, error: null });
    } catch (error) {
      console.error('Error marking all notifications read:', error);
      res.status(500).json({ success: false, data: null, error: 'Internal server error' });
    }
  }
}
