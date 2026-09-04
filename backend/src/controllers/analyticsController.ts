import { Request, Response } from 'express';
import { pool } from '../db/index.js';

export class AnalyticsController {
  static async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const statusCountsRes = await pool.query(`
        SELECT status, COUNT(*)::int AS count
        FROM reports
        GROUP BY status;
      `);

      const categoryCountsRes = await pool.query(`
        SELECT c.name AS category_name, COUNT(r.id)::int AS count
        FROM categories c
        LEFT JOIN reports r ON c.id = r.category_id
        GROUP BY c.id, c.name
        ORDER BY count DESC;
      `);

      const resolvedThisMonthRes = await pool.query(`
        SELECT COUNT(*)::int AS count
        FROM reports
        WHERE status = 'resolved'
          AND resolved_at >= DATE_TRUNC('month', CURRENT_DATE);
      `);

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

  static async getTrends(req: Request, res: Response): Promise<void> {
    try {
      const { category_id } = req.query;
      let queryText = `
        SELECT 
          TO_CHAR(created_at, 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM reports
      `;
      const params: any[] = [];
      if (category_id) {
        queryText += ' WHERE category_id = $1';
        params.push(category_id);
      }
      queryText += `
        GROUP BY TO_CHAR(created_at, 'YYYY-MM')
        ORDER BY month ASC
        LIMIT 12;
      `;
      const result = await pool.query(queryText, params);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async getHotspots(req: Request, res: Response): Promise<void> {
    try {
      const result = await pool.query(`
        SELECT id, region, period_start, period_end, value_json, computed_at
        FROM analytics_results
        ORDER BY computed_at DESC
        LIMIT 5;
      `);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async getRegions(req: Request, res: Response): Promise<void> {
    try {
      const result = await pool.query(`
        SELECT 
          COALESCE(c.name, 'Umum') AS dominant_category,
          COUNT(r.id)::int AS total_reports,
          ROUND(AVG(EXTRACT(EPOCH FROM (r.resolved_at - r.verified_at))/3600)::numeric, 1) AS avg_hours_resolved
        FROM reports r
        JOIN categories c ON r.category_id = c.id
        GROUP BY c.name
        ORDER BY total_reports DESC;
      `);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
