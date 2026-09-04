import { Request, Response } from 'express';
import { pool } from '../db/index.js';

export class CategoryController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const result = await pool.query('SELECT * FROM categories ORDER BY priority_weight DESC, name ASC');
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      const { name, priority_weight } = req.body;
      if (!name) {
        res.status(400).json({ success: false, data: null, error: 'Nama kategori wajib diisi' });
        return;
      }
      const weight = parseInt(priority_weight || '1', 10);
      const result = await pool.query(
        'INSERT INTO categories (name, priority_weight) VALUES ($1, $2) RETURNING *',
        [name, weight]
      );
      res.status(201).json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, priority_weight } = req.body;
      const result = await pool.query(
        `UPDATE categories 
         SET name = COALESCE($1, name), priority_weight = COALESCE($2, priority_weight) 
         WHERE id = $3 RETURNING *`,
        [name, priority_weight, id]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Kategori tidak ditemukan' });
        return;
      }
      res.json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
