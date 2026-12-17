import { Request, Response } from 'express';
import { pool } from '../db/index.js';
import { ReportService } from '../services/reportService.js';
import { NotificationService } from '../services/notificationService.js';
import { PythonService } from '../services/pythonService.js';
import { SpatialFallback } from '../services/spatialFallback.js';
import { ReportStatus } from '../types/index.js';

let hotspotJobRunning = false;
let hotspotJobQueued = false;

/**
 * Menjalankan ulang kalkulasi Zona Hotspot otomatis secara asinkron dengan aturan tetap:
 * radius maks 1.0 km, minimal 5 laporan aktif (di luar selesai & ditolak).
 */
function triggerAutoHotspotUpdate(): void {
  if (hotspotJobRunning) {
    hotspotJobQueued = true;
    return;
  }
  hotspotJobRunning = true;
  const payload = {
    eps_km: 1.0,
    min_samples: 5,
    group_by: 'spatial' as const,
    save_to_db: true,
  };

  void (async () => {
    try {
      await PythonService.cluster(payload);
    } catch {
      try {
        await SpatialFallback.cluster(payload);
      } catch (err) {
        console.warn('[AutoHotspot] Gagal memperbarui zona hotspot otomatis:', err);
      }
    } finally {
      hotspotJobRunning = false;
      if (hotspotJobQueued) {
        hotspotJobQueued = false;
        triggerAutoHotspotUpdate();
      }
    }
  })();
}

export class ReportController {
  /**
   * POST /reports
   * Create report with 50m Spatial Deduplication
   */
  static async createReport(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const userId = req.user!.id;
      const { title, description, category_id, latitude, longitude, photo_urls } = req.body;

      if (!title || !description || !category_id || latitude === undefined || longitude === undefined) {
        res.status(400).json({
          success: false,
          data: null,
          error: 'Field title, description, category_id, latitude, dan longitude wajib diisi',
        });
        return;
      }

      await client.query('BEGIN');

      // 1. Cek Spatial Deduplikasi 50 meter (PROJECT.md 5.4)
      const duplicateReportId = await ReportService.findDuplicate(category_id, Number(latitude), Number(longitude));

      if (duplicateReportId) {
        // Gabungkan sebagai konfirmasi ke laporan existing
        const existingConf = await client.query(
          'SELECT id FROM confirmations WHERE report_id = $1 AND user_id = $2',
          [duplicateReportId, userId]
        );

        if (existingConf.rows.length === 0) {
          await client.query(
            'INSERT INTO confirmations (report_id, user_id, type) VALUES ($1, $2, $3)',
            [duplicateReportId, userId, 'confirm']
          );

          await client.query(
            'UPDATE reports SET confirmation_count = confirmation_count + 1 WHERE id = $1',
            [duplicateReportId]
          );

          await ReportService.handleConfirmationThreshold(client, duplicateReportId);
        }

        // Tambahkan foto jika ada
        if (Array.isArray(photo_urls) && photo_urls.length > 0) {
          for (const url of photo_urls) {
            await client.query(
              'INSERT INTO report_photos (report_id, url) VALUES ($1, $2)',
              [duplicateReportId, url]
            );
          }
        }

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          data: {
            merged_into_report_id: duplicateReportId,
            message: 'Laporan serupa terdeteksi dalam radius 50m. Laporan Anda digabungkan sebagai konfirmasi tambahan.',
          },
          error: null,
        });
        return;
      }

      // 2. Jika tidak ada duplikat: buat laporan baru (status: pending)
      const insertReportQuery = `
        INSERT INTO reports (
          user_id, category_id, title, description, location, status, confirmation_count, priority_score
        )
        VALUES (
          $1, $2, $3, $4,
          ST_SetSRID(ST_MakePoint($5, $6), 4326),
          'pending', 0, 0.0
        )
        RETURNING id, user_id, category_id, title, description, ST_AsGeoJSON(location)::json AS location, status, confirmation_count, priority_score, created_at;
      `;

      const reportRes = await client.query(insertReportQuery, [
        userId,
        category_id,
        title,
        description,
        Number(longitude),
        Number(latitude),
      ]);

      const newReport = reportRes.rows[0];

      // Catat audit trail pertama
      await ReportService.recordStatusHistory(
        client,
        newReport.id,
        'pending',
        userId,
        'Laporan dibuat oleh warga'
      );

      // Simpan foto jika ada
      if (Array.isArray(photo_urls) && photo_urls.length > 0) {
        for (const url of photo_urls) {
          await client.query(
            'INSERT INTO report_photos (report_id, url) VALUES ($1, $2)',
            [newReport.id, url]
          );
        }
      }

      await client.query('COMMIT');
      triggerAutoHotspotUpdate();

      res.status(201).json({
        success: true,
        data: newReport,
        error: null,
      });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * GET /reports
   */
  static async getReports(req: Request, res: Response): Promise<void> {
    try {
      const { status, category_id, lat, lng, radius, bbox, sort, page = '1', limit = '50' } = req.query;
      const offset = (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10);

      let whereClauses: string[] = [];
      let params: any[] = [];
      let paramIndex = 1;

      if (status) {
        whereClauses.push(`r.status = $${paramIndex++}`);
        params.push(String(status));
      }

      if (category_id) {
        whereClauses.push(`r.category_id = $${paramIndex++}`);
        params.push(String(category_id));
      }

      // Radius spatial filter
      if (lat && lng && radius) {
        whereClauses.push(`
          ST_DWithin(
            r.location::geography,
            ST_SetSRID(ST_MakePoint($${paramIndex++}, $${paramIndex++}), 4326)::geography,
            $${paramIndex++}
          )
        `);
        params.push(Number(lng), Number(lat), Number(radius));
      }

      // Bounding box filter (minLng,minLat,maxLng,maxLat)
      if (bbox && typeof bbox === 'string') {
        const parts = bbox.split(',').map(Number);
        if (parts.length === 4 && !parts.some(isNaN)) {
          whereClauses.push(`
            r.location && ST_MakeEnvelope($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, 4326)
          `);
          params.push(parts[0], parts[1], parts[2], parts[3]);
        }
      }

      // Sorting
      let orderBy = 'r.created_at DESC';
      if (sort === 'priority') {
        orderBy = 'r.priority_score DESC, r.created_at DESC';
      } else if (sort === 'most_confirmed') {
        orderBy = 'r.confirmation_count DESC, r.created_at DESC';
      }

      const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      const queryText = `
        SELECT 
          r.id,
          r.user_id,
          r.category_id,
          r.assigned_officer_id,
          r.title,
          r.description,
          ST_AsGeoJSON(r.location)::json AS location,
          r.status,
          r.confirmation_count,
          r.priority_score,
          r.created_at,
          r.verified_at,
          r.resolved_at,
          c.name AS category_name,
          c.priority_weight AS category_weight,
          u.name AS reporter_name,
          o.name AS officer_name,
          COALESCE(
            (SELECT json_agg(rp.url ORDER BY rp.uploaded_at ASC) FROM report_photos rp WHERE rp.report_id = r.id), '[]'::json
          ) AS photo_urls
        FROM reports r
        JOIN categories c ON r.category_id = c.id
        JOIN users u ON r.user_id = u.id
        LEFT JOIN users o ON r.assigned_officer_id = o.id
        ${whereSQL}
        ORDER BY ${orderBy}
        LIMIT $${paramIndex++} OFFSET $${paramIndex++};
      `;

      params.push(parseInt(limit as string, 10), offset);

      const result = await pool.query(queryText, params);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * GET /reports/:id
   */
  static async getReportById(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const queryText = `
        SELECT 
          r.id,
          r.user_id,
          r.category_id,
          r.assigned_officer_id,
          r.title,
          r.description,
          ST_AsGeoJSON(r.location)::json AS location,
          r.status,
          r.confirmation_count,
          r.priority_score,
          r.created_at,
          r.verified_at,
          r.resolved_at,
          c.name AS category_name,
          c.priority_weight AS category_weight,
          u.name AS reporter_name,
          o.name AS officer_name,
          COALESCE(
            (SELECT json_agg(rp.url ORDER BY rp.uploaded_at ASC) FROM report_photos rp WHERE rp.report_id = r.id), '[]'::json
          ) AS photo_urls
        FROM reports r
        JOIN categories c ON r.category_id = c.id
        JOIN users u ON r.user_id = u.id
        LEFT JOIN users o ON r.assigned_officer_id = o.id
        WHERE r.id = $1;
      `;
      const result = await pool.query(queryText, [id]);
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }
      res.json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * GET /reports/mine (Citizen's own reports)
   */
  static async getMyReports(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const queryText = `
        SELECT 
          r.id,
          r.user_id,
          r.category_id,
          r.assigned_officer_id,
          r.title,
          r.description,
          ST_AsGeoJSON(r.location)::json AS location,
          r.status,
          r.confirmation_count,
          r.priority_score,
          r.created_at,
          r.verified_at,
          r.resolved_at,
          c.name AS category_name,
          o.name AS officer_name,
          COALESCE(
            (SELECT json_agg(rp.url ORDER BY rp.uploaded_at ASC) FROM report_photos rp WHERE rp.report_id = r.id), '[]'::json
          ) AS photo_urls
        FROM reports r
        JOIN categories c ON r.category_id = c.id
        LEFT JOIN users o ON r.assigned_officer_id = o.id
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC;
      `;
      const result = await pool.query(queryText, [userId]);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * GET /reports/assigned (Officer's assigned tasks)
   */
  static async getAssignedReports(req: Request, res: Response): Promise<void> {
    try {
      const officerId = req.user!.id;
      const queryText = `
        SELECT 
          r.id,
          r.user_id,
          r.category_id,
          r.assigned_officer_id,
          r.title,
          r.description,
          ST_AsGeoJSON(r.location)::json AS location,
          r.status,
          r.confirmation_count,
          r.priority_score,
          r.created_at,
          r.verified_at,
          r.resolved_at,
          c.name AS category_name,
          u.name AS reporter_name,
          COALESCE(
            (SELECT json_agg(rp.url ORDER BY rp.uploaded_at ASC) FROM report_photos rp WHERE rp.report_id = r.id), '[]'::json
          ) AS photo_urls
        FROM reports r
        JOIN categories c ON r.category_id = c.id
        JOIN users u ON r.user_id = u.id
        WHERE r.assigned_officer_id = $1
        ORDER BY r.priority_score DESC, r.created_at DESC;
      `;
      const result = await pool.query(queryText, [officerId]);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * PATCH /reports/:id (Citizen edit pending report)
   */
  static async updateReport(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const userId = req.user!.id;
      const { title, description } = req.body;

      const reportRes = await pool.query('SELECT user_id, status FROM reports WHERE id = $1', [id]);
      if (reportRes.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const report = reportRes.rows[0];
      if (report.user_id !== userId) {
        res.status(403).json({ success: false, data: null, error: 'Akses ditolak: Hanya pemilik yang dapat mengedit laporan ini' });
        return;
      }

      if (report.status !== 'pending') {
        res.status(400).json({ success: false, data: null, error: 'Hanya laporan dengan status pending yang dapat diedit' });
        return;
      }

      const updateRes = await pool.query(
        `UPDATE reports 
         SET title = COALESCE($1, title), description = COALESCE($2, description)
         WHERE id = $3 RETURNING *;`,
        [title, description, id]
      );

      res.json({ success: true, data: updateRes.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * DELETE /reports/:id (Citizen delete pending report)
   */
  static async deleteReport(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const userId = req.user!.id;

      const reportRes = await pool.query('SELECT user_id, status FROM reports WHERE id = $1', [id]);
      if (reportRes.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const report = reportRes.rows[0];
      if (report.user_id !== userId) {
        res.status(403).json({ success: false, data: null, error: 'Akses ditolak: Hanya pemilik yang dapat menghapus laporan ini' });
        return;
      }

      if (report.status !== 'pending') {
        res.status(400).json({ success: false, data: null, error: 'Hanya laporan berstatus pending yang dapat dihapus' });
        return;
      }

      await pool.query('DELETE FROM reports WHERE id = $1', [id]);
      triggerAutoHotspotUpdate();
      res.json({ success: true, data: { message: 'Laporan berhasil dihapus' }, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * POST /reports/:id/confirm
   */
  static async confirmReport(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const userId = req.user!.id;

      await client.query('BEGIN');

      const existing = await client.query(
        'SELECT id, type FROM confirmations WHERE report_id = $1 AND user_id = $2',
        [id, userId]
      );

      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        res.status(400).json({ success: false, data: null, error: 'Anda sudah pernah memberikan suara untuk laporan ini' });
        return;
      }

      await client.query(
        'INSERT INTO confirmations (report_id, user_id, type) VALUES ($1, $2, $3)',
        [id, userId, 'confirm']
      );

      await client.query(
        'UPDATE reports SET confirmation_count = confirmation_count + 1 WHERE id = $1',
        [id]
      );

      await ReportService.handleConfirmationThreshold(client, id);

      await client.query('COMMIT');
      res.json({ success: true, data: { message: 'Konfirmasi laporan berhasil ditambahkan' }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * POST /reports/:id/deny
   */
  static async denyReport(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const userId = req.user!.id;

      const existing = await pool.query(
        'SELECT id, type FROM confirmations WHERE report_id = $1 AND user_id = $2',
        [id, userId]
      );

      if (existing.rows.length > 0) {
        res.status(400).json({ success: false, data: null, error: 'Anda sudah pernah memberikan suara untuk laporan ini' });
        return;
      }

      await pool.query(
        'INSERT INTO confirmations (report_id, user_id, type) VALUES ($1, $2, $3)',
        [id, userId, 'deny']
      );

      res.json({ success: true, data: { message: 'Laporan ditandai tidak valid' }, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  /**
   * PATCH /reports/:id/verify (Admin approval)
   */
  static async verifyReport(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const adminId = req.user!.id;
      const { priority_score, assigned_officer_id } = req.body;

      await client.query('BEGIN');

      const reportRes = await client.query('SELECT status, user_id, title FROM reports WHERE id = $1 FOR UPDATE', [id]);
      if (reportRes.rows.length === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const currentStatus: ReportStatus = reportRes.rows[0].status;
      const reporterId = reportRes.rows[0].user_id;
      const reportTitle = reportRes.rows[0].title;

      if (currentStatus !== 'pending' && currentStatus !== 'under_review') {
        await client.query('ROLLBACK');
        res.status(409).json({
          success: false,
          data: null,
          error: `Transisi tidak valid: tidak dapat memverifikasi laporan dengan status '${currentStatus}'`,
        });
        return;
      }

      await client.query(
        `UPDATE reports 
         SET status = 'verified',
             verified_at = CURRENT_TIMESTAMP,
             priority_score = COALESCE($1, priority_score),
             assigned_officer_id = COALESCE($2, assigned_officer_id)
         WHERE id = $3`,
        [priority_score, assigned_officer_id, id]
      );

      await ReportService.recordStatusHistory(
        client,
        id,
        'verified',
        adminId,
        `Laporan disetujui (verified) oleh Admin. Officer: ${assigned_officer_id || 'Belum ditugaskan'}`
      );

      await client.query('COMMIT');

      // 🔔 Trigger in-app notifications
      NotificationService.send({
        userId: reporterId,
        reportId: id,
        title: 'Laporan Anda Terverifikasi! ✅',
        message: `Laporan "${reportTitle}" telah diverifikasi oleh tim Admin dan dijadwalkan untuk penanganan.`,
        type: 'status_change',
      });

      if (assigned_officer_id) {
        NotificationService.send({
          userId: assigned_officer_id,
          reportId: id,
          title: 'Tugas Lapangan Baru Ditugaskan 👷‍♂️',
          message: `Anda ditugaskan menangani laporan: "${reportTitle}". Silakan cek portal tugas Anda.`,
          type: 'assignment',
        });
      }
      res.json({ success: true, data: { message: 'Laporan berhasil diverifikasi' }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * PATCH /reports/:id/reject (Admin rejection)
   */
  static async rejectReport(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const adminId = req.user!.id;
      const { reason } = req.body;

      if (!reason) {
        res.status(400).json({ success: false, data: null, error: 'Alasan penolakan (reason) wajib diisi' });
        return;
      }

      await client.query('BEGIN');

      const reportRes = await client.query('SELECT status, user_id, title FROM reports WHERE id = $1 FOR UPDATE', [id]);
      if (reportRes.rows.length === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const currentStatus: ReportStatus = reportRes.rows[0].status;
      const reporterId = reportRes.rows[0].user_id;
      const reportTitle = reportRes.rows[0].title;

      if (currentStatus !== 'pending' && currentStatus !== 'under_review') {
        await client.query('ROLLBACK');
        res.status(409).json({
          success: false,
          data: null,
          error: `Transisi tidak valid: tidak dapat menolak laporan dengan status '${currentStatus}'`,
        });
        return;
      }

      await client.query(`UPDATE reports SET status = 'rejected' WHERE id = $1`, [id]);

      await ReportService.recordStatusHistory(client, id, 'rejected', adminId, `Ditolak Admin: ${reason}`);

      await client.query('COMMIT');
      triggerAutoHotspotUpdate();

      // 🔔 Trigger in-app notification
      NotificationService.send({
        userId: reporterId,
        reportId: id,
        title: 'Status Laporan: Ditolak ⚠️',
        message: `Laporan "${reportTitle}" tidak dapat diproses dengan alasan: "${reason}".`,
        type: 'warning',
      });
      res.json({ success: true, data: { message: 'Laporan telah ditolak (rejected)' }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * PATCH /reports/:id/override-verify (Admin emergency override)
   */
  static async emergencyOverrideVerify(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const adminId = req.user!.id;
      const { priority_score, assigned_officer_id, notes } = req.body;

      await client.query('BEGIN');

      const reportRes = await client.query('SELECT status FROM reports WHERE id = $1 FOR UPDATE', [id]);
      if (reportRes.rows.length === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const currentStatus: ReportStatus = reportRes.rows[0].status;
      if (currentStatus === 'resolved' || currentStatus === 'rejected') {
        await client.query('ROLLBACK');
        res.status(409).json({
          success: false,
          data: null,
          error: `Tidak dapat melakukan override pada laporan berstatus final '${currentStatus}'`,
        });
        return;
      }

      await client.query(
        `UPDATE reports 
         SET status = 'verified',
             verified_at = CURRENT_TIMESTAMP,
             priority_score = COALESCE($1, priority_score),
             assigned_officer_id = COALESCE($2, assigned_officer_id)
         WHERE id = $3`,
        [priority_score, assigned_officer_id, id]
      );

      await ReportService.recordStatusHistory(
        client,
        id,
        'verified',
        adminId,
        `EMERGENCY OVERRIDE oleh Admin. Catatan: ${notes || 'Bypass validasi komunitas untuk kasus darurat'}`
      );

      await client.query('COMMIT');
      res.json({ success: true, data: { message: 'Laporan darurat berhasil diverifikasi langsung' }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * PATCH /reports/:id/assign (Admin assign officer)
   */
  static async assignOfficer(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const adminId = req.user!.id;
      const { officer_id } = req.body;

      if (!officer_id) {
        res.status(400).json({ success: false, data: null, error: 'officer_id wajib disertakan' });
        return;
      }

      await client.query('BEGIN');

      const officerCheck = await client.query("SELECT id, name, role FROM users WHERE id = $1", [officer_id]);
      if (officerCheck.rows.length === 0 || officerCheck.rows[0].role !== 'officer') {
        await client.query('ROLLBACK');
        res.status(400).json({ success: false, data: null, error: 'User tujuan bukan merupakan petugas lapangan (officer)' });
        return;
      }

      await client.query('UPDATE reports SET assigned_officer_id = $1 WHERE id = $2', [officer_id, id]);

      await ReportService.recordStatusHistory(
        client,
        id,
        'verified',
        adminId,
        `Ditugaskan kepada petugas: ${officerCheck.rows[0].name}`
      );

      await client.query('COMMIT');
      res.json({ success: true, data: { message: `Tugas berhasil diberikan kepada ${officerCheck.rows[0].name}` }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * PATCH /reports/:id/status (Officer status workflow)
   */
  static async updateOfficerStatus(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();
    try {
      const id = String(req.params.id);
      const officerId = req.user!.id;
      const { status: targetStatus, notes, photo_urls } = req.body;

      await client.query('BEGIN');

      const reportRes = await client.query(
        'SELECT status, assigned_officer_id, user_id, title FROM reports WHERE id = $1 FOR UPDATE',
        [id]
      );

      if (reportRes.rows.length === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ success: false, data: null, error: 'Laporan tidak ditemukan' });
        return;
      }

      const report = reportRes.rows[0];
      const reporterId = report.user_id;
      const reportTitle = report.title;

      if (report.assigned_officer_id !== officerId) {
        await client.query('ROLLBACK');
        res.status(403).json({
          success: false,
          data: null,
          error: 'Akses ditolak: Anda hanya dapat memperbarui laporan yang di-assign kepada Anda',
        });
        return;
      }

      const currentStatus: ReportStatus = report.status;

      if (currentStatus === 'verified' && targetStatus === 'in_progress') {
        // Valid
      } else if (currentStatus === 'in_progress' && targetStatus === 'resolved') {
        if (!notes || !photo_urls || !Array.isArray(photo_urls) || photo_urls.length === 0) {
          await client.query('ROLLBACK');
          res.status(400).json({
            success: false,
            data: null,
            error: 'Penyelesaian tugas (resolved) wajib menyertakan catatan (notes) dan minimal 1 foto bukti penyelesaian',
          });
          return;
        }
      } else {
        await client.query('ROLLBACK');
        res.status(409).json({
          success: false,
          data: null,
          error: `Transisi status tidak valid dari '${currentStatus}' ke '${targetStatus}'`,
        });
        return;
      }

      const resolvedAtClause = targetStatus === 'resolved' ? ', resolved_at = CURRENT_TIMESTAMP' : '';
      await client.query(
        `UPDATE reports SET status = $1 ${resolvedAtClause} WHERE id = $2`,
        [targetStatus, id]
      );

      if (targetStatus === 'resolved' && Array.isArray(photo_urls)) {
        for (const url of photo_urls) {
          await client.query('INSERT INTO report_photos (report_id, url) VALUES ($1, $2)', [id, url]);
        }
      }

      await ReportService.recordStatusHistory(client, id, targetStatus, officerId, notes || null);

      await client.query('COMMIT');
      if (targetStatus === 'resolved') {
        triggerAutoHotspotUpdate();
      }

      // 🔔 Trigger in-app notifications
      if (targetStatus === 'in_progress') {
        NotificationService.send({
          userId: reporterId,
          reportId: id,
          title: 'Petugas Sedang Bekerja 🛠️',
          message: `Petugas lapangan telah mulai menangani laporan Anda: "${reportTitle}".`,
          type: 'status_change',
        });
      } else if (targetStatus === 'resolved') {
        NotificationService.send({
          userId: reporterId,
          reportId: id,
          title: 'Masalah Berhasil Diselesaikan! 🎉',
          message: `Laporan Anda "${reportTitle}" telah selesai diperbaiki oleh petugas lapangan. Terima kasih atas partisipasi Anda!`,
          type: 'success',
        });
      }
      res.json({ success: true, data: { message: `Status berhasil diubah menjadi ${targetStatus}` }, error: null });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ success: false, data: null, error: error.message });
    } finally {
      client.release();
    }
  }

  /**
   * GET /reports/:id/history
   */
  static async getReportHistory(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const queryText = `
        SELECT 
          h.id,
          h.report_id,
          h.status,
          h.changed_by,
          h.changed_at,
          h.notes,
          u.name AS changer_name
        FROM report_status_history h
        LEFT JOIN users u ON h.changed_by = u.id
        WHERE h.report_id = $1
        ORDER BY h.changed_at ASC;
      `;
      const result = await pool.query(queryText, [id]);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
