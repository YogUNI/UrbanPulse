import { Request, Response } from 'express';
import { pool } from '../db/index.js';
import { PythonService } from '../services/pythonService.js';

export class AnalyticsController {
  // ──────────────────────────────────────────────────────────────────────────
  // Existing DB-backed endpoints
  // ──────────────────────────────────────────────────────────────────────────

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

  // ──────────────────────────────────────────────────────────────────────────
  // AI-powered endpoints — proxy to Python FastAPI microservice
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * POST /analytics/ai/cluster
   * Run DBSCAN spatial clustering. Optionally accepts `reports[]` in the body;
   * if omitted, the Python service reads live data from the database.
   * Admin only.
   */
  static async runClustering(req: Request, res: Response): Promise<void> {
    try {
      const { reports } = req.body ?? {};
      const data = await PythonService.cluster(reports);
      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: null,
        error: `Python clustering service unavailable: ${error.message}`,
      });
    }
  }

  /**
   * POST /analytics/ai/predict-risk
   * Predict spatial risk score using the RandomForest model.
   * Body: { latitude, longitude, category_weight?, confirmation_count?, reports? }
   * Admin + Officer.
   */
  static async predictRisk(req: Request, res: Response): Promise<void> {
    try {
      const { latitude, longitude, category_weight, confirmation_count, reports } = req.body ?? {};

      if (latitude === undefined || longitude === undefined) {
        res.status(400).json({
          success: false,
          data: null,
          error: 'latitude and longitude are required',
        });
        return;
      }

      const data = await PythonService.predictRisk({
        latitude: Number(latitude),
        longitude: Number(longitude),
        category_weight: category_weight !== undefined ? Number(category_weight) : undefined,
        confirmation_count: confirmation_count !== undefined ? Number(confirmation_count) : undefined,
        reports,
      });

      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: null,
        error: `Python risk predictor unavailable: ${error.message}`,
      });
    }
  }

  /**
   * POST /analytics/ai/optimize-route
   * Compute optimal officer dispatch route (TSP 2-Opt).
   * Body: { start_location: RouteStop, stops: RouteStop[], avg_speed_kmh?, work_mins_per_stop? }
   * Admin + Officer.
   */
  static async optimizeRoute(req: Request, res: Response): Promise<void> {
    try {
      const { start_location, stops, avg_speed_kmh, work_mins_per_stop } = req.body ?? {};

      if (!start_location || !Array.isArray(stops) || stops.length === 0) {
        res.status(400).json({
          success: false,
          data: null,
          error: 'start_location and a non-empty stops array are required',
        });
        return;
      }

      const data = await PythonService.optimizeRoute({
        start_location,
        stops,
        avg_speed_kmh,
        work_mins_per_stop,
      });

      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: null,
        error: `Python route optimizer unavailable: ${error.message}`,
      });
    }
  }

  /**
   * POST /analytics/ai/classify-report
   * Classify a report's urgency, credibility, and spam likelihood.
   * Body: { title, description?, confirmation_count?, category_name? }
   * Admin + Officer + Citizen.
   */
  static async classifyReport(req: Request, res: Response): Promise<void> {
    try {
      const { title, description, confirmation_count, category_name } = req.body ?? {};

      if (!title) {
        res.status(400).json({
          success: false,
          data: null,
          error: 'title is required',
        });
        return;
      }

      const data = await PythonService.classifyReport({
        title,
        description,
        confirmation_count: confirmation_count !== undefined ? Number(confirmation_count) : undefined,
        category_name,
      });

      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: null,
        error: `Python classifier unavailable: ${error.message}`,
      });
    }
  }

  /**
   * GET /analytics/ai/heatmap
   * Fetch Gaussian KDE spatial heatmap grid.
   * Admin + Officer.
   */
  static async getAIHeatmap(req: Request, res: Response): Promise<void> {
    try {
      const data = await PythonService.getHeatmap();
      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: null,
        error: `Python heatmap service unavailable: ${error.message}`,
      });
    }
  }

  /**
   * GET /analytics/ai/health
   * Check whether the Python FastAPI microservice is running.
   * Admin only.
   */
  static async pythonHealth(req: Request, res: Response): Promise<void> {
    try {
      const data = await PythonService.health();
      res.json({ success: true, data, error: null });
    } catch (error: any) {
      res.status(502).json({
        success: false,
        data: { status: 'unreachable' },
        error: `Python microservice unreachable: ${error.message}`,
      });
    }
  }
}

