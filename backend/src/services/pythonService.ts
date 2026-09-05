/**
 * pythonService.ts
 * HTTP client for communicating with the Python FastAPI analytics microservice
 * running on http://localhost:8000
 */

const PYTHON_API_BASE = process.env.PYTHON_API_URL || 'http://localhost:8000';
const TIMEOUT_MS = 30_000;

// ──────────────────────────────────────────────────────────────────────────────
// Types mirroring FastAPI Pydantic models
// ──────────────────────────────────────────────────────────────────────────────

export interface ReportInput {
  id: number;
  latitude: number;
  longitude: number;
  category_name: string;
  status: string;
  confirmation_count?: number;
  created_at?: string;
}

export interface ClusterResult {
  cluster_id: number;
  center_lat: number;
  center_lng: number;
  report_count: number;
  urgency: string;
  convex_hull?: number[][];
}

export interface ClusterResponse {
  hotspots: ClusterResult[];
  noise_count: number;
  total_reports: number;
  computed_at: string;
}

export interface RiskPredictRequest {
  latitude: number;
  longitude: number;
  category_weight?: number;
  confirmation_count?: number;
  reports?: ReportInput[];
}

export interface RiskPredictResponse {
  risk_score: number;
  risk_level: string;
  recommendation: string;
}

export interface RouteStop {
  id: string;
  latitude: number;
  longitude: number;
  label?: string;
}

export interface RouteOptimizeRequest {
  start_location: RouteStop;
  stops: RouteStop[];
  avg_speed_kmh?: number;
  work_mins_per_stop?: number;
}

export interface RouteItinerary {
  order: string[];
  legs: {
    from: string;
    to: string;
    distance_km: number;
    eta_minutes: number;
  }[];
  total_distance_km: number;
  total_time_minutes: number;
}

export interface ClassifyReportRequest {
  title: string;
  description?: string;
  confirmation_count?: number;
  category_name?: string;
}

export interface ClassifyReportResponse {
  urgency_level: string;
  credibility_score: number;
  is_spam: boolean;
  reasoning: string;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

// ──────────────────────────────────────────────────────────────────────────────
// Internal fetch helper with timeout
// ──────────────────────────────────────────────────────────────────────────────

async function pyFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${PYTHON_API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Python API ${path} → HTTP ${res.status}: ${body}`);
    }

    return (await res.json()) as T;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error(`Python API ${path} timed out after ${TIMEOUT_MS}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Public API
// ──────────────────────────────────────────────────────────────────────────────

export const PythonService = {
  /** Check liveness of the FastAPI microservice */
  async health(): Promise<{ status: string; version: string }> {
    return pyFetch('/health');
  },

  /**
   * Run DBSCAN spatial clustering on the given reports.
   * If `reports` is omitted, the Python service reads from the database.
   */
  async cluster(reports?: ReportInput[]): Promise<ClusterResponse> {
    const body = reports ? { reports } : {};
    return pyFetch('/api/v1/cluster', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  /**
   * Predict the risk score for a geographic coordinate.
   */
  async predictRisk(payload: RiskPredictRequest): Promise<RiskPredictResponse> {
    return pyFetch('/api/v1/predict-risk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Compute the optimal officer dispatch route (Nearest-Neighbour + 2-Opt TSP).
   */
  async optimizeRoute(payload: RouteOptimizeRequest): Promise<RouteItinerary> {
    return pyFetch('/api/v1/optimize-route', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Classify a citizen report for urgency, credibility, and spam detection.
   */
  async classifyReport(payload: ClassifyReportRequest): Promise<ClassifyReportResponse> {
    return pyFetch('/api/v1/classify-report', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Fetch the Gaussian KDE spatial heatmap grid.
   * If `reports` is omitted, the Python service reads from the database.
   */
  async getHeatmap(reports?: ReportInput[]): Promise<HeatmapPoint[]> {
    const params = reports
      ? `?reports=${encodeURIComponent(JSON.stringify(reports))}`
      : '';
    return pyFetch(`/api/v1/heatmap${params}`);
  },
};
