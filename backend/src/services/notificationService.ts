import { pool } from '../db/index.js';

export interface CreateNotificationParams {
  userId: string;
  reportId?: string | null;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'status_change' | 'assignment';
}

export class NotificationService {
  /**
   * Kirim notifikasi ke user tertentu
   */
  static async send(params: CreateNotificationParams): Promise<void> {
    try {
      const query = `
        INSERT INTO notifications (user_id, report_id, title, message, type)
        VALUES ($1, $2, $3, $4, $5);
      `;
      await pool.query(query, [
        params.userId,
        params.reportId || null,
        params.title,
        params.message,
        params.type || 'info',
      ]);
    } catch (error) {
      console.error('Failed to create in-app notification:', error);
    }
  }

  /**
   * Kirim notifikasi ke semua pengguna dengan role tertentu (misal admin)
   */
  static async sendToRole(role: 'admin' | 'officer', params: Omit<CreateNotificationParams, 'userId'>): Promise<void> {
    try {
      const usersRes = await pool.query('SELECT id FROM users WHERE role = $1', [role]);
      for (const row of usersRes.rows) {
        await this.send({
          ...params,
          userId: row.id,
        });
      }
    } catch (error) {
      console.error(`Failed to send notification to role ${role}:`, error);
    }
  }
}
