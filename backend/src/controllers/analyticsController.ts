import { Request, Response } from 'express';
import { pool } from '../db/index.js';
import { PythonService } from '../services/pythonService.js';
import { SpatialFallback } from '../services/spatialFallback.js';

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
   * Run DBSCAN spatial clustering via Python FastAPI, with automatic local PostGIS fallback.
   * Admin only.
   */
  static async runClustering(req: Request, res: Response): Promise<void> {
    const { eps_km, min_samples, group_by, save_to_db } = req.body ?? {};
    const payload = {
      eps_km: Math.min(1.0, Math.max(0.1, eps_km !== undefined ? Number(eps_km) : 1.0)),
      min_samples: Math.max(1, min_samples !== undefined ? Number(min_samples) : 5),
      group_by: (group_by === 'region' ? 'region' : 'spatial') as 'spatial' | 'region',
      save_to_db: save_to_db !== undefined ? Boolean(save_to_db) : true,
    };

    try {
      const data = await PythonService.cluster(payload);
      res.json({ success: true, data: { ...data, engine: 'python_ai' }, error: null });
    } catch {
      try {
        const fallbackData = await SpatialFallback.cluster(payload);
        res.json({ success: true, data: { ...fallbackData, engine: 'postgis_fallback' }, error: null });
      } catch (err: any) {
        res.status(500).json({ success: false, data: null, error: err.message });
      }
    }
  }

  /**
   * POST /analytics/ai/predict-risk
   * Predict spatial risk score using RandomForest model (Python AI + PostGIS fallback).
   * Admin + Officer.
   */
  static async predictRisk(req: Request, res: Response): Promise<void> {
    const { latitude, longitude, category_weight, confirmation_count } = req.body ?? {};

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({
        success: false,
        data: null,
        error: 'latitude and longitude are required',
      });
      return;
    }

    const payload = {
      latitude: Number(latitude),
      longitude: Number(longitude),
      category_weight: category_weight !== undefined ? Number(category_weight) : 2,
      confirmation_count: confirmation_count !== undefined ? Number(confirmation_count) : 0,
    };

    try {
      const data = await PythonService.predictRisk(payload);
      res.json({ success: true, data: { ...data, engine: 'python_ai' }, error: null });
    } catch {
      try {
        const fallbackData = await SpatialFallback.predictRisk(payload);
        res.json({ success: true, data: { ...fallbackData, engine: 'postgis_fallback' }, error: null });
      } catch (err: any) {
        res.status(500).json({ success: false, data: null, error: err.message });
      }
    }
  }

  /**
   * POST /analytics/ai/optimize-route
   * Compute optimal officer dispatch route (TSP 2-Opt via Python AI + local fallback).
   * Admin + Officer.
   */
  static async optimizeRoute(req: Request, res: Response): Promise<void> {
    const { start_location, stops, avg_speed_kmh, work_mins_per_stop } = req.body ?? {};

    if (!start_location || !Array.isArray(stops) || stops.length === 0) {
      res.status(400).json({
        success: false,
        data: null,
        error: 'start_location and a non-empty stops array are required',
      });
      return;
    }

    const payload = {
      start_location,
      stops,
      avg_speed_kmh: avg_speed_kmh !== undefined ? Number(avg_speed_kmh) : 30,
      work_mins_per_stop: work_mins_per_stop !== undefined ? Number(work_mins_per_stop) : 25,
    };

    try {
      const data = await PythonService.optimizeRoute(payload);
      res.json({ success: true, data: { ...data, engine: 'python_ai' }, error: null });
    } catch {
      try {
        const fallbackData = SpatialFallback.optimizeRoute(payload);
        res.json({ success: true, data: { ...fallbackData, engine: 'postgis_fallback' }, error: null });
      } catch (err: any) {
        res.status(500).json({ success: false, data: null, error: err.message });
      }
    }
  }

  /**
   * POST /analytics/ai/classify-report
   * Classify a report's urgency, credibility, and spam likelihood.
   * Admin + Officer + Citizen.
   */
  static async classifyReport(req: Request, res: Response): Promise<void> {
    const { title, description, confirmation_count, category_name } = req.body ?? {};

    if (!title) {
      res.status(400).json({
        success: false,
        data: null,
        error: 'title is required',
      });
      return;
    }

    const payload = {
      title,
      description: description ?? '',
      confirmation_count: confirmation_count !== undefined ? Number(confirmation_count) : 0,
      category_name: category_name ?? 'Umum',
    };

    try {
      const data = await PythonService.classifyReport(payload);
      res.json({ success: true, data: { ...data, engine: 'python_ai' }, error: null });
    } catch {
      try {
        const fallbackData = SpatialFallback.classifyReport(payload);
        res.json({ success: true, data: { ...fallbackData, engine: 'postgis_fallback' }, error: null });
      } catch (err: any) {
        res.status(500).json({ success: false, data: null, error: err.message });
      }
    }
  }

  /**
   * GET /analytics/ai/heatmap
   * Fetch Gaussian KDE spatial heatmap grid.
   * Admin + Officer.
   */
  static async getAIHeatmap(req: Request, res: Response): Promise<void> {
    const resolution = req.query.resolution ? Number(req.query.resolution) : 25;
    try {
      const data = await PythonService.getHeatmap(resolution);
      res.json({ success: true, data: { ...data, engine: 'python_ai' }, error: null });
    } catch {
      try {
        const fallbackData = await SpatialFallback.getHeatmap();
        res.json({ success: true, data: { ...fallbackData, engine: 'postgis_fallback' }, error: null });
      } catch (err: any) {
        res.status(500).json({ success: false, data: null, error: err.message });
      }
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
      res.json({
        success: true,
        data: { status: 'fallback_only', message: error.message },
        error: null,
      });
    }
  }
}

