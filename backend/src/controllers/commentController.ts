import { Request, Response } from 'express';
import { pool } from '../db/index.js';
import { NotificationService } from '../services/notificationService.js';

export class CommentController {
  /**
   * GET /api/v1/reports/:id/comments
   * Mendapatkan daftar komentar/diskusi warga untuk laporan tertentu
   */
  static async getCommentsByReport(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const query = `
        SELECT 
          c.id,
          c.report_id,
          c.user_id,
          c.message,
          c.created_at,
          u.name AS user_name,
          u.role AS user_role
        FROM report_comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.report_id = $1
        ORDER BY c.created_at ASC;
      `;

      const result = await pool.query(query, [id]);

      res.status(200).json({
        success: true,
        data: result.rows,
        error: null,
      });
    } catch (error) {
      console.error('Error fetching report comments:', error);
      res.status(500).json({ success: false, data: null, error: 'Internal server error' });
    }
  }

  /**
   * POST /api/v1/reports/:id/comments
   * Menambahkan komentar / update situasi lapangan baru
   */
  static async addComment(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user?.id;
    const { id: reportId } = req.params;
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({
        success: false,
        data: null,
        error: 'Pesan komentar tidak boleh kosong',
      });
      return;
    }

    try {
      // 1. Cek apakah laporan ada & ambil data pelapor
      const reportRes = await pool.query(
        'SELECT id, user_id, title FROM reports WHERE id = $1',
        [reportId]
      );

      if (reportRes.rows.length === 0) {
        res.status(404).json({
          success: false,
          data: null,
          error: 'Laporan tidak ditemukan',
        });
        return;
      }

      const report = reportRes.rows[0];

      // 2. Insert komentar
      const insertQuery = `
        INSERT INTO report_comments (report_id, user_id, message)
        VALUES ($1, $2, $3)
        RETURNING id, report_id, user_id, message, created_at;
      `;

      const commentRes = await pool.query(insertQuery, [reportId, userId, message.trim()]);
      const newComment = commentRes.rows[0];

      // Ambil user info pembuat komentar
      const userRes = await pool.query('SELECT name, role FROM users WHERE id = $1', [userId]);
      const commenter = userRes.rows[0];

      // 3. Notifikasi ke pembuat laporan jika yang komentar bukan pelapor sendiri
      if (report.user_id !== userId) {
        NotificationService.send({
          userId: report.user_id,
          reportId: report.id,
          title: 'Komentar Baru di Laporan Anda 💬',
          message: `${commenter?.name || 'Warga'} berkomentar di "${report.title}": "${message.trim().slice(0, 70)}${message.trim().length > 70 ? '...' : ''}"`,
          type: 'info',
        });
      }

      res.status(201).json({
        success: true,
        data: {
          ...newComment,
          user_name: commenter?.name || 'Warga',
          user_role: commenter?.role || 'citizen',
        },
        error: null,
      });
    } catch (error) {
      console.error('Error adding comment:', error);
      res.status(500).json({ success: false, data: null, error: 'Internal server error' });
    }
  }
}
