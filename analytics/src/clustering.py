import numpy as np
from sklearn.cluster import DBSCAN
from shapely.geometry import MultiPoint
from config import EARTH_RADIUS_KM, DEFAULT_DBSCAN_EPS_KM, DEFAULT_MIN_SAMPLES
from db import fetch_active_reports, save_analytics_result

def compute_clusters(reports=None, eps_km=DEFAULT_DBSCAN_EPS_KM, min_samples=DEFAULT_MIN_SAMPLES, save=True):
    """
    Executes DBSCAN spatial clustering on geographic report points.
    
    Parameters:
        reports: List of dicts with 'latitude', 'longitude', 'category_name', etc.
        eps_km: Neighborhood radius in kilometers (default 1.0 km).
        min_samples: Minimum points to form a core cluster (default 1).
        save: If True, writes the result into analytics_results in Postgres.
        
    Returns:
        dict: Standardized analytics payload with hotspot clusters and metadata.
    """
    if reports is None:
        reports = fetch_active_reports()

    if not reports or len(reports) == 0:
        return {
            "algorithm": "DBSCAN (Haversine metric)",
            "hotspots": [],
            "total_analyzed": 0,
            "message": "No reports available for clustering."
        }

    # Extract coordinates as (lat, lng)
    coords = np.array([[float(rep["latitude"]), float(rep["longitude"])] for rep in reports])

    # Convert eps from km to radians for Haversine metric
    epsilon = eps_km / EARTH_RADIUS_KM
    coords_rad = np.radians(coords)

    db = DBSCAN(eps=epsilon, min_samples=min_samples, metric='haversine')
    labels = db.fit_predict(coords_rad)

    clusters_map = {}
    for idx, label in enumerate(labels):
        rep = reports[idx]
        c_id = int(label)
        if c_id not in clusters_map:
            clusters_map[c_id] = {
                "cluster_id": c_id,
                "reports": [],
                "categories": {},
            }
        clusters_map[c_id]["reports"].append(rep)
        cat_name = rep["category_name"]
        clusters_map[c_id]["categories"][cat_name] = (
            clusters_map[c_id]["categories"].get(cat_name, 0) + 1
        )

    hotspot_list = []
    for c_id, c_data in clusters_map.items():
        if c_id == -1:
            # -1 represents noise points in DBSCAN if min_samples > 1
            continue
            
        reps = c_data["reports"]
        lats = [float(r["latitude"]) for r in reps]
        lngs = [float(r["longitude"]) for r in reps]
        
        avg_lat = sum(lats) / len(reps)
        avg_lng = sum(lngs) / len(reps)
        dominant_cat = max(c_data["categories"], key=c_data["categories"].get)
        total_conf = sum(int(r.get("confirmation_count", 0)) for r in reps)

        # Calculate polygon bounds (Convex Hull) if >= 3 points, else circle boundary
        hull_coords = []
        if len(reps) >= 3:
            try:
                points = MultiPoint([(lng, lat) for lng, lat in zip(lngs, lats)])
                hull = points.convex_hull
                if hull.geom_type == 'Polygon':
                    hull_coords = [[round(coord[1], 6), round(coord[0], 6)] for coord in hull.exterior.coords]
            except Exception:
                hull_coords = []

        # Urgency classification
        report_count = len(reps)
        urgency = "Normal"
        if report_count >= 10 or total_conf >= 25:
            urgency = "Kritis"
        elif report_count >= 5 or total_conf >= 10:
            urgency = "Siaga"
        elif report_count >= 2:
            urgency = "Waspada"

        hotspot_list.append({
            "cluster_id": c_id,
            "center": {"lat": round(avg_lat, 6), "lng": round(avg_lng, 6)},
            "radius_km": eps_km,
            "report_count": report_count,
            "total_confirmations": total_conf,
            "dominant_category": dominant_cat,
            "category_distribution": c_data["categories"],
            "urgency_level": urgency,
            "boundary_polygon": hull_coords,
            "report_ids": [str(r["id"]) for r in reps]
        })

    # Sort hotspots by severity (report count & confirmations)
    hotspot_list.sort(key=lambda x: (x["report_count"] * 2 + x["total_confirmations"]), reverse=True)

    result_payload = {
        "algorithm": "DBSCAN (Haversine metric)",
        "params": {"eps_km": eps_km, "min_samples": min_samples},
        "hotspots": hotspot_list,
        "total_analyzed": len(reports),
        "total_clusters": len(hotspot_list)
    }

    if save:
        try:
            db_res = save_analytics_result("DKI Jakarta & Sekitarnya", result_payload)
            result_payload["saved_id"] = str(db_res["id"])
            result_payload["computed_at"] = str(db_res["computed_at"])
        except Exception as e:
            result_payload["save_error"] = str(e)

    return result_payload
