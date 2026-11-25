import { Request, Response } from 'express';
import { pool } from '../db/index.js';

const DEFAULT_TESTIMONIALS = [
  {
    name: 'Budi Santoso',
    city: 'Jakarta Barat',
    role: 'Warga Kebon Jeruk',
    report_type: 'Jalan Rusak Berlubang',
    comment:
      'Lubang jalan depan gang yang bahaya banget pas malam hari akhirnya diaspal mulus setelah warga sekitar kompak lapor di UrbanPulse. Keren banget bisa liat bukti foto after-nya!',
    rating: 5,
    resolved_time: '18 Jam',
  },
  {
    name: 'Siti Rahmawati',
    city: 'Bandung',
    role: 'Warga Dago',
    report_type: 'Lampu Penerangan Padam',
    comment:
      'Lampu jalan padam hampir sebulan langsung menyala kembali dalam kurun 24 jam setelah tiket diverifikasi. Notifikasinya sangat jelas dari petugas berangkat sampai selesai.',
    rating: 5,
    resolved_time: '14 Jam',
  },
  {
    name: 'Kevin Wijaya',
    city: 'Surabaya',
    role: 'Warga Gubeng',
    report_type: 'Saluran Air / Drainase',
    comment:
      'Gak perlu kenal orang dinas atau bikin surat berbelit-belit. Cukup jepret foto dari kamera HP, lokasinya otomatis pas dan petugas dinas PU langsung meluncur.',
    rating: 5,
    resolved_time: '22 Jam',
  },
  {
    name: 'Rina Andriani',
    city: 'Medan',
    role: 'Warga Medan Kota',
    report_type: 'Tumpukan Sampah Liar',
    comment:
      'Suka sekali dengan transparansi sistemnya. Kita warga merasa dihargai karena setiap laporan dipantau publik dan gak hilang di tengah jalan.',
    rating: 5,
    resolved_time: '12 Jam',
  },
];

let tableInitialized = false;

async function ensureTestimonialsTable(): Promise<void> {
  if (tableInitialized) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS testimonials (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(120) NOT NULL,
      city VARCHAR(100) NOT NULL,
      role VARCHAR(120) NOT NULL,
      report_type VARCHAR(150) NOT NULL,
      comment TEXT NOT NULL,
      rating INT NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
      resolved_time VARCHAR(60) NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const countRes = await pool.query('SELECT COUNT(*)::int AS total FROM testimonials');
  if ((countRes.rows[0]?.total ?? 0) === 0) {
    for (const item of DEFAULT_TESTIMONIALS) {
      await pool.query(
        `INSERT INTO testimonials (name, city, role, report_type, comment, rating, resolved_time, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
        [item.name, item.city, item.role, item.report_type, item.comment, item.rating, item.resolved_time]
      );
    }
  }
  tableInitialized = true;
}

export class TestimonialController {
  static async getPublic(req: Request, res: Response): Promise<void> {
    try {
      await ensureTestimonialsTable();
      const result = await pool.query(
        'SELECT * FROM testimonials WHERE is_active = true ORDER BY created_at DESC'
      );
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async getAllAdmin(req: Request, res: Response): Promise<void> {
    try {
      await ensureTestimonialsTable();
      const result = await pool.query('SELECT * FROM testimonials ORDER BY created_at DESC');
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      await ensureTestimonialsTable();
      const { name, city, role, report_type, comment, rating, resolved_time, is_active } = req.body;
      if (!name?.trim() || !city?.trim() || !role?.trim() || !report_type?.trim() || !comment?.trim() || !resolved_time?.trim()) {
        res.status(400).json({
          success: false,
          data: null,
          error: 'Semua field Suara Warga wajib diisi',
        });
        return;
      }

      const parsedRating = Math.min(5, Math.max(1, parseInt(rating ?? '5', 10) || 5));
      const activeFlag = is_active !== undefined ? Boolean(is_active) : true;

      const result = await pool.query(
        `INSERT INTO testimonials (name, city, role, report_type, comment, rating, resolved_time, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          name.trim(),
          city.trim(),
          role.trim(),
          report_type.trim(),
          comment.trim(),
          parsedRating,
          resolved_time.trim(),
          activeFlag,
        ]
      );
      res.status(201).json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      await ensureTestimonialsTable();
      const { id } = req.params;
      const { name, city, role, report_type, comment, rating, resolved_time, is_active } = req.body;
      const parsedRating =
        rating !== undefined ? Math.min(5, Math.max(1, parseInt(rating, 10) || 5)) : null;

      const result = await pool.query(
        `UPDATE testimonials
         SET name = COALESCE($1, name),
             city = COALESCE($2, city),
             role = COALESCE($3, role),
             report_type = COALESCE($4, report_type),
             comment = COALESCE($5, comment),
             rating = COALESCE($6, rating),
             resolved_time = COALESCE($7, resolved_time),
             is_active = COALESCE($8, is_active)
         WHERE id = $9
         RETURNING *`,
        [
          name !== undefined ? name.trim() : null,
          city !== undefined ? city.trim() : null,
          role !== undefined ? role.trim() : null,
          report_type !== undefined ? report_type.trim() : null,
          comment !== undefined ? comment.trim() : null,
          parsedRating,
          resolved_time !== undefined ? resolved_time.trim() : null,
          is_active !== undefined ? Boolean(is_active) : null,
          id,
        ]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Suara warga tidak ditemukan' });
        return;
      }

      res.json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async remove(req: Request, res: Response): Promise<void> {
    try {
      await ensureTestimonialsTable();
      const { id } = req.params;
      const result = await pool.query('DELETE FROM testimonials WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Suara warga tidak ditemukan' });
        return;
      }
      res.json({ success: true, data: { id: result.rows[0].id }, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
