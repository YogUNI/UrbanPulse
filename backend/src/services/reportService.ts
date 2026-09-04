import { pool } from '../db/index.js';
import { ReportStatus } from '../types/index.js';
import { config } from '../config/index.js';

export class ReportService {
  /**
   * Cek duplikasi laporan dalam radius 50 meter (PROJECT.md 5.4)
   * Kategori sama & status belum final ('resolved', 'rejected')
   */
  static async findDuplicate(categoryId: string, latitude: number, longitude: number): Promise<string | null> {
    const radiusMeters = config.gis.duplicateRadiusMeters;
    const queryText = `
      SELECT id FROM reports
      WHERE category_id = $1
        AND status NOT IN ('resolved', 'rejected')
        AND ST_DWithin(
          location::geography,
          ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
          $4
        )
      LIMIT 1;
    `;
    // Perhatikan urutan ST_MakePoint: $2 adalah longitude, $3 adalah latitude
    const res = await pool.query(queryText, [categoryId, longitude, latitude, radiusMeters]);
    if (res.rows.length > 0) {
      return res.rows[0].id;
    }
    return null;
  }

  /**
   * Rekam audit trail perubahan status ke report_status_history
   */
  static async recordStatusHistory(
    client: any,
    reportId: string,
    status: ReportStatus,
    changedBy: string | null,
    notes: string | null
  ) {
    const queryText = `
      INSERT INTO report_status_history (report_id, status, changed_by, notes)
      VALUES ($1, $2, $3, $4);
    `;
    await client.query(queryText, [reportId, status, changedBy, notes]);
  }

  /**
   * Logika Threshold Konfirmasi (PROJECT.md 5.5)
   * Dijalankan setiap ada konfirmasi warga.
   * Jika pending dan konfirmasi >= threshold, otomatis naik ke under_review.
   * PENTING: Jangan pernah auto-verified!
   */
  static async handleConfirmationThreshold(client: any, reportId: string) {
    const threshold = config.gis.confirmationThreshold;

    const reportRes = await client.query(
      `SELECT confirmation_count, status FROM reports WHERE id = $1 FOR UPDATE;`,
      [reportId]
    );

    if (reportRes.rows.length === 0) return;

    const { confirmation_count, status } = reportRes.rows[0];

    if (status === 'pending' && confirmation_count >= threshold) {
      await client.query(
        `UPDATE reports SET status = 'under_review' WHERE id = $1;`,
        [reportId]
      );

      await this.recordStatusHistory(
        client,
        reportId,
        'under_review',
        null, // System trigger
        `Threshold konfirmasi (${threshold} suara) tercapai secara otomatis.`
      );
    }
  }

  /**
   * Hitung Priority Score dinamis (PROJECT.md 5.6)
   */
  static calculatePriorityScore(confirmationCount: number, daysOld: number, categoryWeight: number): number {
    const w1 = 1.5; // bobot konfirmasi
    const w2 = 0.5; // bobot usia hari
    const w3 = 2.0; // bobot kategori masalah
    return (w1 * confirmationCount) + (w2 * daysOld) + (w3 * categoryWeight);
  }
}
