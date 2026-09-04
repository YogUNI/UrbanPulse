import { Request, Response } from 'express';
import { pool } from '../db/index.js';

export class UserController {
  static async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const { role } = req.query;
      let queryText = 'SELECT id, name, email, role, created_at FROM users';
      const params: any[] = [];

      if (role) {
        queryText += ' WHERE role = $1';
        params.push(String(role));
      }

      queryText += ' ORDER BY created_at DESC';

      const result = await pool.query(queryText, params);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async updateUserRole(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { role } = req.body;

      if (!['citizen', 'admin', 'officer'].includes(role)) {
        res.status(400).json({ success: false, data: null, error: 'Role tidak valid' });
        return;
      }

      const result = await pool.query(
        'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role',
        [role, id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'User tidak ditemukan' });
        return;
      }

      res.json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
