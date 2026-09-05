import numpy as np
from scipy.stats import gaussian_kde
from db import fetch_active_reports

def generate_spatial_heatmap(reports=None, grid_resolution=25):
    """
    Computes Gaussian Kernel Density Estimation (KDE) surface 
    across geographical reports to generate a smooth intensity heatmap.
    """
    if reports is None:
        reports = fetch_active_reports()

    if not reports or len(reports) < 2:
        # Fallback if insufficient reports
        pts = []
        if reports and len(reports) == 1:
            r = reports[0]
            pts.append({
                "lat": float(r["latitude"]),
                "lng": float(r["longitude"]),
                "intensity": 1.0
            })
        return {
            "grid_points": pts,
            "total_points": len(pts),
            "algorithm": "Single Point Fallback (KDE requires >= 2 points)"
        }

    lats = np.array([float(r["latitude"]) for r in reports])
    lngs = np.array([float(r["longitude"]) for r in reports])

    # Add small jitter if points are identical to prevent singular matrix in KDE
    if np.all(lats == lats[0]) and np.all(lngs == lngs[0]):
        lats += np.random.normal(0, 0.0001, size=len(lats))
        lngs += np.random.normal(0, 0.0001, size=len(lngs))

    values = np.vstack([lats, lngs])
    try:
        kde = gaussian_kde(values, bw_method='scott')
    except Exception:
        # If singular covariance, return raw points with normalized confirmation weights
        pts = [
            {"lat": round(lat, 6), "lng": round(lng, 6), "intensity": 0.8}
            for lat, lng in zip(lats, lngs)
        ]
        return {
            "grid_points": pts,
            "total_points": len(pts),
            "algorithm": "Direct Point Normalization (Covariance Fallback)"
        }

    lat_min, lat_max = lats.min() - 0.015, lats.max() + 0.015
    lng_min, lng_max = lngs.min() - 0.015, lngs.max() + 0.015

    lat_grid = np.linspace(lat_min, lat_max, grid_resolution)
    lng_grid = np.linspace(lng_min, lng_max, grid_resolution)
    lat_mesh, lng_mesh = np.meshgrid(lat_grid, lng_grid)

    grid_coords = np.vstack([lat_mesh.ravel(), lng_mesh.ravel()])
    densities = kde(grid_coords)

    # Normalize densities to 0.0 - 1.0
    d_max = densities.max()
    norm_densities = (densities / d_max) if d_max > 0 else densities

    # Filter out very low noise points (< 0.1) to keep payload light for 120 FPS frontend rendering
    grid_points = []
    for lat, lng, d in zip(grid_coords[0], grid_coords[1], norm_densities):
        if d >= 0.12:
            grid_points.append({
                "lat": round(float(lat), 6),
                "lng": round(float(lng), 6),
                "intensity": round(float(d), 3)
            })

    return {
        "grid_points": grid_points,
        "total_points": len(grid_points),
        "bounds": {
            "lat_min": round(float(lat_min), 6),
            "lat_max": round(float(lat_max), 6),
            "lng_min": round(float(lng_min), 6),
            "lng_max": round(float(lng_max), 6)
        },
        "algorithm": "Gaussian Kernel Density Estimation (KDE)"
    }
