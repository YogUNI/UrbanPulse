import math
import re
import numpy as np
from sklearn.cluster import DBSCAN
from shapely.geometry import MultiPoint
from config import EARTH_RADIUS_KM, DEFAULT_DBSCAN_EPS_KM, DEFAULT_MIN_SAMPLES
from db import fetch_active_reports, save_analytics_result


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2.0) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lng / 2.0) ** 2
    )
    return EARTH_RADIUS_KM * 2.0 * math.asin(math.sqrt(a))


def _extract_area_name(description: str) -> str:
    """Extracts Kelurahan / Kecamatan cleanly from '[Lokasi: ...]'."""
    if not description:
        return "Wilayah Sekitar"
    m = re.search(r"\[Lokasi:?\s*([^\]]+)\]", description, flags=re.IGNORECASE)
    if not m:
        return "Wilayah Sekitar"
    parts = [p.strip() for p in m.group(1).split(",") if p.strip()]
    kel = next((p for p in parts if p.lower().startswith("kel.")), None)
    kec = next((p for p in parts if p.lower().startswith("kec.")), None)
    if kel and kec:
        return f"{kel}, {kec}"
    if kel or kec:
        return kel or kec
    if len(parts) >= 3:
        return parts[-2]
    if len(parts) == 2:
        return parts[0]
    return parts[0] if parts else "Wilayah Sekitar"


def _split_compact_zones(reps: list, max_radius_km: float, min_samples: int) -> list:
    """
    Ensures every cluster stays strictly within max_radius_km (<= 0.92 km from centroid)
    so DBSCAN chaining never stretches a zone beyond 1 km and its polygon always fits inside the circle.
    """
    if len(reps) < min_samples:
        return []

    max_dist_km = min(0.92, max_radius_km)
    remaining = list(reps)
    zones = []

    while len(remaining) >= min_samples:
        avg_lat = sum(float(r["latitude"]) for r in remaining) / len(remaining)
        avg_lng = sum(float(r["longitude"]) for r in remaining) / len(remaining)

        inside = [
            r for r in remaining
            if _haversine_km(avg_lat, avg_lng, float(r["latitude"]), float(r["longitude"])) <= max_dist_km
        ]
        outside = [
            r for r in remaining
            if _haversine_km(avg_lat, avg_lng, float(r["latitude"]), float(r["longitude"])) > max_dist_km
        ]

        if not inside:
            anchor = remaining[0]
            a_lat, a_lng = float(anchor["latitude"]), float(anchor["longitude"])
            inside = [r for r in remaining if _haversine_km(a_lat, a_lng, float(r["latitude"]), float(r["longitude"])) <= max_dist_km]
            outside = [r for r in remaining if _haversine_km(a_lat, a_lng, float(r["latitude"]), float(r["longitude"])) > max_dist_km]

        if len(inside) >= min_samples:
            zones.append(inside)
        remaining = outside

        if len(inside) == 0:
            break

    return zones


def compute_clusters(
    reports=None,
    eps_km=DEFAULT_DBSCAN_EPS_KM,
    min_samples=DEFAULT_MIN_SAMPLES,
    group_by: str = "spatial",
    save: bool = True,
):
    """
    Executes spatial clustering on active (unresolved, non-rejected) report points.
    Supports:
      - 'spatial': Compact <= 1.0 km DBSCAN zones with Kelurahan/Kecamatan labeling.
      - 'region': Grouped directly per Kelurahan/Kecamatan (still bounded <= 1 km).
    """
    eps_km = min(1.0, max(0.1, float(eps_km or DEFAULT_DBSCAN_EPS_KM)))
    min_samples = max(1, int(min_samples or DEFAULT_MIN_SAMPLES))
    mode = "region" if group_by == "region" else "spatial"

    if reports is None:
        reports = fetch_active_reports()

    if not reports or len(reports) == 0:
        return {
            "algorithm": f"DBSCAN Compact 1km ({mode})",
            "params": {"eps_km": eps_km, "min_samples": min_samples, "group_by": mode},
            "hotspots": [],
            "total_analyzed": 0,
            "total_clusters": 0,
            "message": "Tidak ada laporan aktif untuk dianalisis.",
        }

    clusters_map = {}
    if mode == "region":
        for rep in reports:
            area = _extract_area_name(rep.get("description", ""))
            clusters_map.setdefault(area, []).append(rep)
    else:
        coords = np.array([[float(rep["latitude"]), float(rep["longitude"])] for rep in reports])
        epsilon = eps_km / EARTH_RADIUS_KM
        coords_rad = np.radians(coords)

        db = DBSCAN(eps=epsilon, min_samples=min_samples, metric="haversine")
        labels = db.fit_predict(coords_rad)

        for idx, label in enumerate(labels):
            c_id = int(label)
            if c_id == -1:
                continue
            clusters_map.setdefault(c_id, []).append(reports[idx])

    hotspot_list = []
    zone_idx = 0
    for key, raw_reps in clusters_map.items():
        if len(raw_reps) < min_samples:
            continue
        compact_zones = _split_compact_zones(raw_reps, eps_km, min_samples) if mode == "spatial" else [raw_reps]
        for reps in compact_zones:
            if len(reps) < min_samples:
                continue
            lats = [float(r["latitude"]) for r in reps]
            lngs = [float(r["longitude"]) for r in reps]

            avg_lat = sum(lats) / len(reps)
            avg_lng = sum(lngs) / len(reps)

            cat_counts = {}
            area_counts = {}
            for r in reps:
                c_name = r["category_name"]
                cat_counts[c_name] = cat_counts.get(c_name, 0) + 1
                a_name = _extract_area_name(r.get("description", ""))
                area_counts[a_name] = area_counts.get(a_name, 0) + 1

            sorted_categories = dict(sorted(cat_counts.items(), key=lambda x: x[1], reverse=True))
            sorted_areas = dict(sorted(area_counts.items(), key=lambda x: x[1], reverse=True))
            dominant_cat = next(iter(sorted_categories.keys()), "Umum")
            area_name = str(key) if mode == "region" else next(iter(sorted_areas.keys()), "Wilayah Sekitar")

            total_conf = sum(int(r.get("confirmation_count", 0)) for r in reps)
            max_dist_m = max(
                (_haversine_km(avg_lat, avg_lng, float(r["latitude"]), float(r["longitude"])) * 1000.0 for r in reps),
                default=0.0,
            )
            zone_radius_m = min(1000, max(350, int(round(max_dist_m + 80))))

            hull_coords = []
            if len(reps) >= 3:
                try:
                    points = MultiPoint([(lng, lat) for lng, lat in zip(lngs, lats)])
                    hull = points.convex_hull
                    if hull.geom_type == "Polygon":
                        hull_coords = [[round(coord[1], 6), round(coord[0], 6)] for coord in hull.exterior.coords]
                except Exception:
                    hull_coords = []

            report_count = len(reps)
            urgency = "Waspada"
            if report_count >= 12 or total_conf >= 25:
                urgency = "Kritis"
            elif report_count >= 8 or total_conf >= 12:
                urgency = "Siaga"

            hotspot_list.append({
                "cluster_id": zone_idx,
                "area_name": area_name,
                "area_breakdown": sorted_areas,
                "center": {"lat": round(avg_lat, 6), "lng": round(avg_lng, 6)},
                "radius_km": eps_km,
                "zone_radius_m": zone_radius_m,
                "report_count": report_count,
                "total_confirmations": total_conf,
                "dominant_category": dominant_cat,
                "category_distribution": sorted_categories,
                "urgency_level": urgency,
                "boundary_polygon": hull_coords,
                "report_ids": [str(r["id"]) for r in reps],
            })
            zone_idx += 1

    hotspot_list.sort(key=lambda x: (x["report_count"] * 2 + x["total_confirmations"]), reverse=True)

    result_payload = {
        "algorithm": f"DBSCAN Compact 1km ({'Per Kelurahan/Kecamatan' if mode == 'region' else 'Spasial Radius'})",
        "params": {"eps_km": eps_km, "min_samples": min_samples, "group_by": mode},
        "hotspots": hotspot_list,
        "total_analyzed": len(reports),
        "total_clusters": len(hotspot_list),
    }

    if save:
        try:
            db_res = save_analytics_result("DKI Jakarta & Sekitarnya", result_payload)
            result_payload["saved_id"] = str(db_res["id"])
            result_payload["computed_at"] = str(db_res["computed_at"])
        except Exception as e:
            result_payload["save_error"] = str(e)

    return result_payload
