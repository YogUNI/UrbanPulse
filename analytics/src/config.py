import os

# Database Connection (Supabase PostgreSQL / PostGIS)
DATABASE_URL = os.environ.get(
    "DATABASE_URL", 
    "postgresql://postgres:UrbanPulse_%40htuSCjOK_988@db.pflwyrickprreawwftmr.supabase.co:5432/postgres"
)

# Spatial Parameters
EARTH_RADIUS_KM = 6371.0088
DEFAULT_DBSCAN_EPS_KM = 1.0  # 1 km clustering radius
DEFAULT_MIN_SAMPLES = 1

# Service Parameters
API_HOST = os.environ.get("ANALYTICS_HOST", "0.0.0.0")
API_PORT = int(os.environ.get("ANALYTICS_PORT", 8000))
