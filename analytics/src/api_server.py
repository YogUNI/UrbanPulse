from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

from clustering import compute_clusters
from risk_predictor import risk_predictor
from route_optimizer import optimize_officer_route
from report_classifier import classify_report
from heatmap import generate_spatial_heatmap

app = FastAPI(
    title="UrbanPulse Geospatial AI & Machine Learning Engine",
    version="2.0.0",
    description="Microservice for Spatial Clustering, Risk Prediction, TSP Routing, and Report Analysis."
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Pydantic Request Models ────────────────────────────────────────────────
class ClusterRequest(BaseModel):
    eps_km: Optional[float] = Field(default=1.0, ge=0.1, le=1.0, description="DBSCAN neighborhood radius in kilometers (max 1.0 km)")
    min_samples: Optional[int] = Field(default=5, ge=1, description="Minimum active reports required to form a hotspot zone (default 5)")
    group_by: Optional[str] = Field(default="spatial", description="Clustering mode: 'spatial' (1km DBSCAN) or 'region' (per Kelurahan/Kecamatan)")
    save_to_db: Optional[bool] = Field(default=True, description="Whether to persist results in analytics_results table")

class RiskPredictRequest(BaseModel):
    latitude: float
    longitude: float
    category_weight: Optional[int] = 2
    confirmation_count: Optional[int] = 0

class StopModel(BaseModel):
    id: Optional[str] = None
    title: Optional[str] = None
    lat: float
    lng: float
    category: Optional[str] = "Umum"

class RouteOptimizeRequest(BaseModel):
    start_location: Dict[str, Any] = Field(
        default={"lat": -6.2088, "lng": 106.8456, "name": "Pusat Komando Dinas"}
    )
    stops: List[StopModel]
    avg_speed_kmh: Optional[float] = 30.0
    work_mins_per_stop: Optional[int] = 25

class ClassifyReportRequest(BaseModel):
    title: str
    description: str
    confirmation_count: Optional[int] = 0
    category_name: Optional[str] = "Umum"

# ─── Endpoints ───────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "service": "UrbanPulse Geospatial AI & Analytics Microservice",
        "version": "2.0.0",
        "models_ready": ["DBSCAN", "RandomForestRiskPredictor", "TSPRouteOptimizer", "ReportClassifier", "GaussianKDE"]
    }

@app.post("/api/v1/cluster")
def run_cluster_endpoint(req: ClusterRequest):
    try:
        results = compute_clusters(
            eps_km=req.eps_km,
            min_samples=req.min_samples,
            group_by=req.group_by or "spatial",
            save=req.save_to_db
        )
        return {"success": True, "data": results, "error": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/predict-risk")
def predict_risk_endpoint(req: RiskPredictRequest):
    try:
        prediction = risk_predictor.predict_risk(
            target_lat=req.latitude,
            target_lng=req.longitude,
            category_weight=req.category_weight,
            confirmation_count=req.confirmation_count
        )
        return {"success": True, "data": prediction, "error": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/optimize-route")
def optimize_route_endpoint(req: RouteOptimizeRequest):
    try:
        stops_dicts = [s.model_dump() for s in req.stops]
        optimized = optimize_officer_route(
            start_location=req.start_location,
            stops=stops_dicts,
            avg_speed_kmh=req.avg_speed_kmh,
            work_mins_per_stop=req.work_mins_per_stop
        )
        return {"success": True, "data": optimized, "error": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/classify-report")
def classify_report_endpoint(req: ClassifyReportRequest):
    try:
        analysis = classify_report(
            title=req.title,
            description=req.description,
            confirmation_count=req.confirmation_count,
            category_name=req.category_name
        )
        return {"success": True, "data": analysis, "error": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/heatmap")
def get_heatmap_endpoint(resolution: int = 25):
    try:
        heatmap_data = generate_spatial_heatmap(grid_resolution=resolution)
        return {"success": True, "data": heatmap_data, "error": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    from config import API_HOST, API_PORT
    uvicorn.run("api_server:app", host=API_HOST, port=API_PORT, reload=True)
