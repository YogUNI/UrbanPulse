import { pool } from '../db/index.js';
import type {
  ClusterRequest,
  ClusterResponse,
  HotspotItem,
  RiskPredictRequest,
  RiskPredictResponse,
  RouteOptimizeRequest,
  RouteItinerary,
  RouteItineraryStep,
  ClassifyReportRequest,
  ClassifyReportResponse,
  HeatmapResponse,
} from './pythonService.js';

const EARTH_RADIUS_KM = 6371.0088;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.asin(Math.sqrt(a));
}

async function fetchActiveDbReports() {
  const res = await pool.query(`
    SELECT
      r.id,
      r.title,
      r.description,
      c.name AS category_name,
      c.priority_weight,
      ST_Y(r.location::geometry) AS latitude,
      ST_X(r.location::geometry) AS longitude,
      r.confirmation_count,
      r.priority_score,
      r.status,
      r.created_at
    FROM reports r
    JOIN categories c ON r.category_id = c.id
    WHERE r.status NOT IN ('rejected', 'resolved')
    ORDER BY r.created_at DESC;
  `);
  return res.rows;
}

function splitCompactZones<T extends { latitude: number | string; longitude: number | string }>(
  reps: T[],
  maxRadiusKm: number,
  minSamples: number
): T[][] {
  if (reps.length < minSamples) return [];
  const maxDistKm = Math.min(0.92, maxRadiusKm);
  let remaining = [...reps];
  const zones: T[][] = [];

  while (remaining.length >= minSamples) {
    const avgLat = remaining.reduce((s, r) => s + Number(r.latitude), 0) / remaining.length;
    const avgLng = remaining.reduce((s, r) => s + Number(r.longitude), 0) / remaining.length;

    let inside = remaining.filter((r) => haversineKm(avgLat, avgLng, Number(r.latitude), Number(r.longitude)) <= maxDistKm);
    let outside = remaining.filter((r) => haversineKm(avgLat, avgLng, Number(r.latitude), Number(r.longitude)) > maxDistKm);

    if (inside.length === 0) {
      const aLat = Number(remaining[0].latitude);
      const aLng = Number(remaining[0].longitude);
      inside = remaining.filter((r) => haversineKm(aLat, aLng, Number(r.latitude), Number(r.longitude)) <= maxDistKm);
      outside = remaining.filter((r) => haversineKm(aLat, aLng, Number(r.latitude), Number(r.longitude)) > maxDistKm);
    }

    if (inside.length >= minSamples) zones.push(inside);
    if (inside.length === 0) break;
    remaining = outside;
  }

  return zones;
}

function computeConvexHull(points: Array<{ lat: number; lng: number }>): [number, number][] {
  if (points.length < 3) return [];
  const pts = points
    .map((p) => ({ x: Number(p.lng), y: Number(p.lat) }))
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<{ x: number; y: number }> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = [...lower, ...upper];
  if (hull.length < 3) return [];
  return [...hull, hull[0]].map((p) => [Number(p.y.toFixed(6)), Number(p.x.toFixed(6))] as [number, number]);
}

function extractAreaName(description: string): string {
  if (!description) return 'Wilayah Sekitar';
  const m = description.match(/\[Lokasi:?\s*([^\]]+)\]/i);
  if (!m) return 'Wilayah Sekitar';
  const parts = m[1].split(',').map((p) => p.trim()).filter(Boolean);
  const kel = parts.find((p) => p.toLowerCase().startsWith('kel.'));
  const kec = parts.find((p) => p.toLowerCase().startsWith('kec.'));
  if (kel && kec) return `${kel}, ${kec}`;
  if (kel || kec) return (kel || kec)!;
  if (parts.length >= 3) return parts[parts.length - 2];
  if (parts.length === 2) return parts[0];
  return parts[0] || 'Wilayah Sekitar';
}

export const SpatialFallback = {
  /** Fallback DBSCAN clustering in TypeScript + writes directly to analytics_results */
  async cluster(payload: ClusterRequest = {}): Promise<ClusterResponse> {
    const epsKm = Math.min(1.0, Math.max(0.1, Number(payload.eps_km ?? 1.0)));
    const minSamples = Math.max(1, Number(payload.min_samples ?? 5));
    const mode = payload.group_by === 'region' ? 'region' : 'spatial';
    const saveToDb = payload.save_to_db ?? true;

    const reports = await fetchActiveDbReports();
    if (reports.length === 0) {
      return {
        algorithm: `DBSCAN Compact 1km (${mode})`,
        params: { eps_km: epsKm, min_samples: minSamples },
        hotspots: [],
        total_analyzed: 0,
        total_clusters: 0,
        message: 'Belum ada laporan aktif untuk dianalisis.',
      };
    }

    const groups = new Map<string, typeof reports>();
    if (mode === 'region') {
      for (const r of reports) {
        const area = extractAreaName(r.description || '');
        const arr = groups.get(area) ?? [];
        arr.push(r);
        groups.set(area, arr);
      }
    } else {
      // Standard DBSCAN over Haversine distance
      const n = reports.length;
      const labels = new Array<number>(n).fill(-2); // -2 = unvisited, -1 = noise
      let clusterId = 0;

      const regionQuery = (idx: number): number[] => {
        const pLat = Number(reports[idx].latitude);
        const pLng = Number(reports[idx].longitude);
        const neighbors: number[] = [];
        for (let j = 0; j < n; j++) {
          if (haversineKm(pLat, pLng, Number(reports[j].latitude), Number(reports[j].longitude)) <= epsKm) {
            neighbors.push(j);
          }
        }
        return neighbors;
      };

      for (let i = 0; i < n; i++) {
        if (labels[i] !== -2) continue;
        const neighbors = regionQuery(i);
        if (neighbors.length < minSamples) {
          labels[i] = -1;
          continue;
        }
        labels[i] = clusterId;
        const queue = [...neighbors];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          if (labels[curr] === -1) labels[curr] = clusterId;
          if (labels[curr] !== -2) continue;
          labels[curr] = clusterId;
          const currNeighbors = regionQuery(curr);
          if (currNeighbors.length >= minSamples) {
            queue.push(...currNeighbors);
          }
        }
        clusterId++;
      }

      labels.forEach((lbl, idx) => {
        if (lbl < 0) return;
        const key = String(lbl);
        const arr = groups.get(key) ?? [];
        arr.push(reports[idx]);
        groups.set(key, arr);
      });
    }

    const hotspots: HotspotItem[] = [];
    let zoneIdx = 0;
    groups.forEach((rawReps, groupKey) => {
      if (rawReps.length < minSamples) return;
      const compactZones = mode === 'spatial' ? splitCompactZones(rawReps, epsKm, minSamples) : [rawReps];
      for (const reps of compactZones) {
        if (reps.length < minSamples) continue;
        const catDist: Record<string, number> = {};
        const areaDist: Record<string, number> = {};
        let sumLat = 0;
        let sumLng = 0;
        let totalConf = 0;
        for (const r of reps) {
          sumLat += Number(r.latitude);
          sumLng += Number(r.longitude);
          totalConf += Number(r.confirmation_count || 0);
          catDist[r.category_name] = (catDist[r.category_name] ?? 0) + 1;
          const aName = extractAreaName(r.description || '');
          areaDist[aName] = (areaDist[aName] ?? 0) + 1;
        }
        const count = reps.length;
        const avgLat = sumLat / count;
        const avgLng = sumLng / count;

        const sortedCategories = Object.fromEntries(
          Object.entries(catDist).sort((a, b) => b[1] - a[1])
        );
        const sortedAreas = Object.fromEntries(
          Object.entries(areaDist).sort((a, b) => b[1] - a[1])
        );
        const dominant = Object.keys(sortedCategories)[0] || 'Umum';
        const areaName = mode === 'region' ? groupKey : (Object.keys(sortedAreas)[0] || 'Wilayah Sekitar');

        let maxDistMeters = 0;
        for (const r of reps) {
          const dMeters = haversineKm(avgLat, avgLng, Number(r.latitude), Number(r.longitude)) * 1000;
          if (dMeters > maxDistMeters) maxDistMeters = dMeters;
        }
        const zoneRadiusM = Math.min(1000, Math.max(350, Math.round(maxDistMeters + 80)));

        const boundaryPolygon = computeConvexHull(
          reps.map((r) => ({ lat: Number(r.latitude), lng: Number(r.longitude) }))
        );

        let urgency = 'Waspada';
        if (count >= 12 || totalConf >= 25) urgency = 'Kritis';
        else if (count >= 8 || totalConf >= 12) urgency = 'Siaga';

        hotspots.push({
          cluster_id: zoneIdx++,
          area_name: areaName,
          area_breakdown: sortedAreas,
          center: {
            lat: Number(avgLat.toFixed(6)),
            lng: Number(avgLng.toFixed(6)),
          },
          radius_km: epsKm,
          zone_radius_m: zoneRadiusM,
          report_count: count,
          total_confirmations: totalConf,
          dominant_category: dominant,
          category_distribution: sortedCategories,
          urgency_level: urgency,
          boundary_polygon: boundaryPolygon,
          report_ids: reps.map((r) => String(r.id)),
        });
      }
    });

    hotspots.sort((a, b) => b.report_count * 2 + b.total_confirmations - (a.report_count * 2 + a.total_confirmations));

    const payloadResult: ClusterResponse = {
      algorithm: `DBSCAN Compact 1km (${mode === 'region' ? 'Per Kelurahan/Kecamatan' : 'PostGIS Local Engine'})`,
      params: { eps_km: epsKm, min_samples: minSamples },
      hotspots,
      total_analyzed: reports.length,
      total_clusters: hotspots.length,
    };

    if (saveToDb) {
      const saved = await pool.query(
        `INSERT INTO analytics_results (region, period_start, period_end, value_json)
         VALUES ($1, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE, $2)
         RETURNING id;`,
        ['DKI Jakarta & Sekitarnya', JSON.stringify(payloadResult)]
      );
      payloadResult.saved_id = String(saved.rows[0]?.id);
    }

    return payloadResult;
  },

  /** Spatial risk prediction fallback */
  async predictRisk(req: RiskPredictRequest): Promise<RiskPredictResponse> {
    const reports = await fetchActiveDbReports();
    const tLat = Number(req.latitude);
    const tLng = Number(req.longitude);
    const weight = Number(req.category_weight ?? 2);
    const conf = Number(req.confirmation_count ?? 0);

    let density500m = 0;
    let density1km = 0;
    for (const r of reports) {
      const d = haversineKm(tLat, tLng, Number(r.latitude), Number(r.longitude));
      if (d <= 0.5) density500m++;
      if (d <= 1.0) density1km++;
    }

    const recurrence = Math.min(4, Math.floor(density500m / 2));
    const raw =
      0.12 +
      Math.min(0.35, density500m * 0.06) +
      Math.min(0.2, density1km * 0.025) +
      Math.min(0.18, weight * 0.036) +
      Math.min(0.14, conf * 0.01);
    const score = Math.max(0.05, Math.min(0.99, Number(raw.toFixed(3))));

    let risk_level = 'Rendah';
    let recommendation = 'Normal: Kondisi terpantau stabil dalam batas toleransi infrastruktur.';
    let color = '#10b981';

    if (score >= 0.8) {
      risk_level = 'Kritis';
      recommendation = 'Intervensi Darurat Segera: Berpotensi melumpuhkan mobilitas atau membahayakan keselamatan publik.';
      color = '#ef4444';
    } else if (score >= 0.6) {
      risk_level = 'Tinggi';
      recommendation = 'Prioritas Tinggi: Penanganan terjadwal dalam 24 jam oleh unit dinas teknis terkait.';
      color = '#f97316';
    } else if (score >= 0.35) {
      risk_level = 'Sedang';
      recommendation = 'Prioritas Menengah: Pantau perkembangan konfirmasi warga dan jadwalkan inspeksi rutin.';
      color = '#f59e0b';
    }

    return {
      target_location: { lat: Number(tLat.toFixed(6)), lng: Number(tLng.toFixed(6)) },
      risk_score: score,
      risk_percentage: Number((score * 100).toFixed(1)),
      risk_level,
      color,
      recommendation,
      metrics: {
        density_radius_500m: density500m,
        density_radius_1km: density1km,
        category_weight: weight,
        confirmation_count: conf,
        recurrence_factor: recurrence,
      },
    };
  },

  /** Nearest-Neighbor TSP route optimization fallback */
  optimizeRoute(req: RouteOptimizeRequest): RouteItinerary {
    const speed = Number(req.avg_speed_kmh ?? 30);
    const workMins = Number(req.work_mins_per_stop ?? 25);

    const nodes = [
      {
        id: 'START',
        title: req.start_location.name || 'Lokasi Petugas',
        lat: Number(req.start_location.lat),
        lng: Number(req.start_location.lng),
        type: 'origin',
      },
      ...req.stops.map((s, idx) => ({
        id: String(s.id ?? idx + 1),
        title: s.title || `Titik Laporan #${idx + 1}`,
        lat: Number(s.lat),
        lng: Number(s.lng),
        type: 'incident',
      })),
    ];

    const unvisited = new Set(nodes.slice(1).map((_, idx) => idx + 1));
    const order = [0];
    let current = 0;

    while (unvisited.size > 0) {
      let bestNode = -1;
      let bestDist = Infinity;
      unvisited.forEach((idx) => {
        const d = haversineKm(nodes[current].lat, nodes[current].lng, nodes[idx].lat, nodes[idx].lng);
        if (d < bestDist) {
          bestDist = d;
          bestNode = idx;
        }
      });
      order.push(bestNode);
      unvisited.delete(bestNode);
      current = bestNode;
    }

    let cumDist = 0;
    let cumMins = 0;
    const itinerary: RouteItineraryStep[] = order.map((nodeIdx, stepNum) => {
      const node = nodes[nodeIdx];
      let legDist = 0;
      if (stepNum > 0) {
        const prev = nodes[order[stepNum - 1]];
        legDist = haversineKm(prev.lat, prev.lng, node.lat, node.lng);
        cumDist += legDist;
        cumMins += (legDist / speed) * 60;
      }
      const eta = Math.round(cumMins);
      if (node.type === 'incident') cumMins += workMins;
      return {
        step: stepNum + 1,
        id: node.id,
        title: node.title,
        location: { lat: Number(node.lat.toFixed(6)), lng: Number(node.lng.toFixed(6)) },
        type: node.type,
        leg_distance_km: Number(legDist.toFixed(2)),
        cumulative_distance_km: Number(cumDist.toFixed(2)),
        eta_minutes_from_start: eta,
      };
    });

    const travelTotal = Math.round((cumDist / speed) * 60);
    const workTotal = req.stops.length * workMins;

    return {
      ordered_itinerary: itinerary,
      total_stops: req.stops.length,
      total_distance_km: Number(cumDist.toFixed(2)),
      total_travel_time_minutes: travelTotal,
      total_work_time_minutes: workTotal,
      total_estimated_duration_minutes: travelTotal + workTotal,
      optimization_algorithm: 'Greedy Nearest Neighbor (Local GIS Fallback)',
    };
  },

  /** Report urgency & spam classification fallback */
  classifyReport(req: ClassifyReportRequest): ClassifyReportResponse {
    const CRITICAL: Record<string, number> = {
      amblas: 0.95, longsor: 0.95, jebol: 0.9, runtuh: 0.9, putus: 0.85,
      kebakaran: 0.95, meledak: 0.95, korban: 0.9, tenggelam: 0.9,
      parah: 0.7, bahaya: 0.75, darurat: 0.85, kecelakaan: 0.85,
      roboh: 0.8, tumbang: 0.8, tersengat: 0.9, listrik: 0.75,
    };
    const INFRA = [
      'jalan', 'lubang', 'aspal', 'banjir', 'genangan', 'lampu', 'padam',
      'gelap', 'sampah', 'menumpuk', 'bau', 'saluran', 'drainase', 'got',
      'trotoar', 'pipa', 'bocor', 'pohon',
    ];

    const desc = req.description ?? '';
    const conf = Number(req.confirmation_count ?? 0);
    const text = `${req.title} ${desc}`.toLowerCase();
    const words = text.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);

    const spamReasons: string[] = [];
    let isSpam = false;
    if (words.length < 2 && desc.trim().length < 8) {
      isSpam = true;
      spamReasons.push('Deskripsi terlalu singkat untuk laporan fasilitas publik.');
    }
    if (/(.)\1{4,}/.test(text)) {
      isSpam = true;
      spamReasons.push('Pola karakter repetitif mencurigakan.');
    }

    const critFound = new Set<string>();
    let maxCrit = 0;
    for (const w of words) {
      if (CRITICAL[w]) {
        critFound.add(w);
        if (CRITICAL[w] > maxCrit) maxCrit = CRITICAL[w];
      }
    }
    const infraFound = Array.from(new Set(words.filter((w) => INFRA.includes(w))));

    const credibility = Number(
      Math.max(
        0.1,
        Math.min(
          0.99,
          0.4 * Math.min(1, words.length / 12) +
            (infraFound.length > 0 ? 0.3 : 0) +
            Math.min(0.3, conf * 0.05) +
            (isSpam ? 0 : 0.3)
        )
      ).toFixed(2)
    );

    let urgency_level = 'Rendah';
    let priority_color = '#10b981';
    let recommended_action = 'Pantauan Rutin: Tunggu konfirmasi tambahan warga sekitar sebelum dispatch.';

    if (maxCrit >= 0.85 || (maxCrit >= 0.7 && conf >= 5)) {
      urgency_level = 'Darurat';
      priority_color = '#ef4444';
      recommended_action = 'Peringatan Merah: Kirim notifikasi prioritas instan ke Command Center & Unit Reaksi Cepat.';
    } else if (maxCrit >= 0.6 || conf >= 3) {
      urgency_level = 'Tinggi';
      priority_color = '#f97316';
      recommended_action = 'Prioritas Tinggi: Verifikasi dalam antrean teratas oleh Admin dalam 6 jam.';
    } else if (infraFound.length >= 2 || conf >= 1) {
      urgency_level = 'Sedang';
      priority_color = '#f59e0b';
      recommended_action = 'Prioritas Standar: Penugasan terjadwal sesuai jadwal wilayah kerja dinas.';
    }

    return {
      title: req.title,
      is_potential_spam: isSpam,
      spam_reasons: spamReasons,
      credibility_score: credibility,
      urgency_level,
      priority_color,
      detected_critical_keywords: Array.from(critFound),
      detected_infra_keywords: infraFound,
      recommended_action,
    };
  },

  /** Spatial heatmap intensity grid fallback */
  async getHeatmap(): Promise<HeatmapResponse> {
    const reports = await fetchActiveDbReports();
    if (reports.length === 0) {
      return { grid_points: [], total_points: 0, algorithm: 'No Active Reports' };
    }

    const pts = reports.map((r) => {
      const pLat = Number(r.latitude);
      const pLng = Number(r.longitude);
      let nearby = 0;
      for (const other of reports) {
        if (haversineKm(pLat, pLng, Number(other.latitude), Number(other.longitude)) <= 1.0) {
          nearby++;
        }
      }
      const intensity = Math.min(
        1,
        Math.max(0.25, 0.25 + nearby * 0.15 + Number(r.confirmation_count || 0) * 0.05)
      );
      return {
        lat: Number(pLat.toFixed(6)),
        lng: Number(pLng.toFixed(6)),
        intensity: Number(intensity.toFixed(3)),
      };
    });

    return {
      grid_points: pts,
      total_points: pts.length,
      algorithm: 'PostGIS Local Density Heatmap (Fallback)',
    };
  },
};
