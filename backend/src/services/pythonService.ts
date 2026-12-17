/**
 * pythonService.ts
 * HTTP client for communicating with the Python FastAPI analytics microservice
 * running on http://localhost:8000
 */

const PYTHON_API_BASE = process.env.PYTHON_API_URL || 'http://localhost:8000';
const TIMEOUT_MS = 15_000;

// ──────────────────────────────────────────────────────────────────────────────
// Types mirroring FastAPI Pydantic models & responses
// ──────────────────────────────────────────────────────────────────────────────

export interface ClusterRequest {
  eps_km?: number;
  min_samples?: number;
  group_by?: 'spatial' | 'region';
  save_to_db?: boolean;
}

export interface HotspotItem {
  cluster_id: number;
  area_name?: string;
  area_breakdown?: Record<string, number>;
  center: { lat: number; lng: number };
  radius_km: number;
  zone_radius_m?: number;
  report_count: number;
  total_confirmations: number;
  dominant_category: string;
  category_distribution: Record<string, number>;
  urgency_level: string;
  boundary_polygon: [number, number][];
  report_ids: string[];
}

export interface ClusterResponse {
  algorithm: string;
  params?: { eps_km: number; min_samples: number };
  hotspots: HotspotItem[];
  total_analyzed: number;
  total_clusters?: number;
  saved_id?: string;
  message?: string;
}

export interface RiskPredictRequest {
  latitude: number;
  longitude: number;
  category_weight?: number;
  confirmation_count?: number;
}

export interface RiskPredictResponse {
  target_location: { lat: number; lng: number };
  risk_score: number;
  risk_percentage: number;
  risk_level: string;
  color: string;
  recommendation: string;
  metrics: {
    density_radius_500m: number;
    density_radius_1km: number;
    category_weight: number;
    confirmation_count: number;
    recurrence_factor: number;
  };
}

export interface RouteStop {
  id?: string;
  title?: string;
  lat: number;
  lng: number;
  category?: string;
}

export interface RouteOptimizeRequest {
  start_location: { lat: number; lng: number; name?: string };
  stops: RouteStop[];
  avg_speed_kmh?: number;
  work_mins_per_stop?: number;
}

export interface RouteItineraryStep {
  step: number;
  id: string;
  title: string;
  location: { lat: number; lng: number };
  type: string;
  leg_distance_km: number;
  cumulative_distance_km: number;
  eta_minutes_from_start: number;
}

export interface RouteItinerary {
  ordered_itinerary: RouteItineraryStep[];
  total_stops: number;
  total_distance_km: number;
  total_travel_time_minutes: number;
  total_work_time_minutes: number;
  total_estimated_duration_minutes: number;
  optimization_algorithm: string;
  message?: string;
}

export interface ClassifyReportRequest {
  title: string;
  description?: string;
  confirmation_count?: number;
  category_name?: string;
}

export interface ClassifyReportResponse {
  title: string;
  is_potential_spam: boolean;
  spam_reasons: string[];
  credibility_score: number;
  urgency_level: string;
  priority_color: string;
  detected_critical_keywords: string[];
  detected_infra_keywords: string[];
  recommended_action: string;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

export interface HeatmapResponse {
  grid_points: HeatmapPoint[];
  total_points: number;
  bounds?: {
    lat_min: number;
    lat_max: number;
    lng_min: number;
    lng_max: number;
  };
  algorithm: string;
}

// ──────────────────────────────────────────────────────────────────────────────
// Internal fetch helper with timeout & FastAPI envelope unwrapping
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

    const json = (await res.json()) as any;
    // FastAPI wraps responses as { success, data, error } — unwrap cleanly
    if (json && typeof json === 'object' && 'success' in json && 'data' in json) {
      if (!json.success && json.error) {
        throw new Error(json.error);
      }
      return json.data as T;
    }
    return json as T;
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
  async health(): Promise<{ status: string; version: string; models_ready?: string[] }> {
    return pyFetch('/health');
  },

  /** Run DBSCAN spatial clustering on live database reports */
  async cluster(payload: ClusterRequest = {}): Promise<ClusterResponse> {
    return pyFetch('/api/v1/cluster', {
      method: 'POST',
      body: JSON.stringify({
        eps_km: Math.min(1.0, Math.max(0.1, payload.eps_km ?? 1.0)),
        min_samples: Math.max(1, payload.min_samples ?? 5),
        group_by: payload.group_by ?? 'spatial',
        save_to_db: payload.save_to_db ?? true,
      }),
    });
  },

  /** Predict the risk score for a geographic coordinate */
  async predictRisk(payload: RiskPredictRequest): Promise<RiskPredictResponse> {
    return pyFetch('/api/v1/predict-risk', {
      method: 'POST',
      body: JSON.stringify({
        latitude: payload.latitude,
        longitude: payload.longitude,
        category_weight: payload.category_weight ?? 2,
        confirmation_count: payload.confirmation_count ?? 0,
      }),
    });
  },

  /** Compute optimal officer dispatch route (Nearest-Neighbour + 2-Opt TSP) */
  async optimizeRoute(payload: RouteOptimizeRequest): Promise<RouteItinerary> {
    return pyFetch('/api/v1/optimize-route', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /** Classify a citizen report for urgency, credibility, and spam detection */
  async classifyReport(payload: ClassifyReportRequest): Promise<ClassifyReportResponse> {
    return pyFetch('/api/v1/classify-report', {
      method: 'POST',
      body: JSON.stringify({
        title: payload.title,
        description: payload.description ?? '',
        confirmation_count: payload.confirmation_count ?? 0,
        category_name: payload.category_name ?? 'Umum',
      }),
    });
  },

  /** Fetch the Gaussian KDE spatial heatmap grid */
  async getHeatmap(resolution = 25): Promise<HeatmapResponse> {
    return pyFetch(`/api/v1/heatmap?resolution=${encodeURIComponent(String(resolution))}`);
  },
};
