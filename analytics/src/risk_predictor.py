import numpy as np
from sklearn.ensemble import RandomForestRegressor
from config import EARTH_RADIUS_KM
from db import fetch_active_reports

def haversine_distance_km(lat1, lon1, lat2, lon2):
    """Calculate the great-circle distance between two geographic points in kilometers."""
    dlat = np.radians(lat2 - lat1)
    dlon = np.radians(lon2 - lon1)
    a = (np.sin(dlat / 2.0) ** 2 +
         np.cos(np.radians(lat1)) * np.cos(np.radians(lat2)) * np.sin(dlon / 2.0) ** 2)
    c = 2.0 * np.arcsin(np.sqrt(a))
    return EARTH_RADIUS_KM * c

class SpatialRiskPredictor:
    """
    Supervised Machine Learning Model (Random Forest) predicting 
    spatial infrastructure failure risk and criticality score (0.0 to 1.0).
    """

    def __init__(self):
        self.model = RandomForestRegressor(
            n_estimators=60,
            max_depth=6,
            random_state=42
        )
        self._is_trained = False
        self._warmup_model()

    def _warmup_model(self):
        """
        Train the model on domain-calibrated urban infrastructure baseline scenarios:
        Features: [density_500m, density_1km, category_weight, confirmation_count, recurrence_factor]
        Target: Risk score (0.0 - 1.0)
        """
        X_train = np.array([
            [0, 0, 1, 0, 0],       # isolated minor issue
            [1, 1, 1, 1, 0],       # minor verified
            [2, 3, 2, 2, 1],       # moderate cluster
            [4, 6, 2, 5, 1],       # growing cluster
            [5, 10, 3, 8, 2],      # serious hotspot (e.g. road damage)
            [8, 15, 3, 14, 2],     # high critical (e.g. main road hole)
            [12, 25, 3, 30, 3],    # severe recurring flooding
            [0, 2, 2, 0, 0],       # medium category isolated
            [3, 5, 1, 8, 1],       # community active low priority
            [10, 20, 2, 15, 3],    # recurring medium
            [15, 35, 3, 50, 4],    # emergency infrastructure breach
        ], dtype=float)

        y_train = np.array([
            0.10, 0.22, 0.38, 0.52, 0.68, 0.81, 0.94, 0.28, 0.45, 0.72, 0.98
        ], dtype=float)

        self.model.fit(X_train, y_train)
        self._is_trained = True

    def predict_risk(self, target_lat: float, target_lng: float, category_weight: int = 2, confirmation_count: int = 0, reports=None):
        """
        Predicts infrastructure criticality risk score for a target coordinate.
        """
        if reports is None:
            reports = fetch_active_reports()

        density_500m = 0
        density_1km = 0
        nearby_categories = []

        if reports and len(reports) > 0:
            for rep in reports:
                lat = float(rep["latitude"])
                lng = float(rep["longitude"])
                dist = haversine_distance_km(target_lat, target_lng, lat, lng)
                if dist <= 0.5:
                    density_500m += 1
                if dist <= 1.0:
                    density_1km += 1
                    nearby_categories.append(rep["category_name"])

        # Estimate recurrence factor based on count of similar nearby reports
        recurrence_factor = min(4, density_500m // 2)

        features = np.array([[
            float(density_500m),
            float(density_1km),
            float(category_weight),
            float(confirmation_count),
            float(recurrence_factor)
        ]])

        predicted_score = float(self.model.predict(features)[0])
        clamped_score = max(0.05, min(0.99, predicted_score))

        # Risk Classification
        if clamped_score >= 0.80:
            level = "Kritis"
            recommendation = "Intervensi Darurat Segera: Berpotensi melumpuhkan mobilitas atau membahayakan keselamatan publik."
            color = "#ef4444"
        elif clamped_score >= 0.60:
            level = "Tinggi"
            recommendation = "Prioritas Tinggi: Penanganan terjadwal dalam 24 jam oleh unit dinas teknis terkait."
            color = "#f97316"
        elif clamped_score >= 0.35:
            level = "Sedang"
            recommendation = "Prioritas Menengah: Pantau perkembangan konfirmasi warga dan jadwalkan inspeksi rutin."
            color = "#f59e0b"
        else:
            level = "Rendah"
            recommendation = "Normal: Kondisi terpantau stabil dalam batas toleransi infrastruktur."
            color = "#10b981"

        return {
            "target_location": {"lat": round(target_lat, 6), "lng": round(target_lng, 6)},
            "risk_score": round(clamped_score, 3),
            "risk_percentage": round(clamped_score * 100, 1),
            "risk_level": level,
            "color": color,
            "recommendation": recommendation,
            "metrics": {
                "density_radius_500m": density_500m,
                "density_radius_1km": density_1km,
                "category_weight": category_weight,
                "confirmation_count": confirmation_count,
                "recurrence_factor": recurrence_factor
            }
        }

# Global Singleton Instance
risk_predictor = SpatialRiskPredictor()
