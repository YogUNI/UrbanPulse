import { Request, Response } from 'express';
import { pool } from '../db/index.js';

export class AnalyticsController {
  static async getSummary(req: Request, res: Response): Promise<void> {
    try {
      // Total counts per status
      const statusCountsRes = await pool.query(`
        SELECT status, COUNT(*)::int AS count
        FROM reports
        GROUP BY status;
      `);

      // Total counts per category
      const categoryCountsRes = await pool.query(`
        SELECT c.name AS category_name, COUNT(r.id)::int AS count
        FROM categories c
        LEFT JOIN reports r ON c.id = r.category_id
        GROUP BY c.id, c.name
        ORDER BY count DESC;
      `);

      // Total resolved this month
      const resolvedThisMonthRes = await pool.query(`
        SELECT COUNT(*)::int AS count
        FROM reports
        WHERE status = 'resolved'
          AND resolved_at >= DATE_TRUNC('month', CURRENT_DATE);
      `);

      // Total reports
      const totalRes = await pool.query('SELECT COUNT(*)::int AS count FROM reports');

      res.json({
        success: true,
        data: {
          total_reports: totalRes.rows[0].count,
          resolved_this_month: resolvedThisMonthRes.rows[0].count,
          by_status: statusCountsRes.rows,
          by_category: categoryCountsRes.rows,
        },
        error: null,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async getHotspots(req: Request, res: Response): Promise<void> {
    try {
      // Baca hasil clustering spasial dari analytics_results atau spatial aggregation
      const result = await pool.query(`
        SELECT id, category_id, region, period_start, period_end, value_json, computed_at
        FROM analytics_results
        ORDER BY computed_at DESC
        LIMIT 10;
      `);

      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
