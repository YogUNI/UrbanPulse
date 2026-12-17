import os

# Database Connection (Local PostgreSQL / PostGIS via Docker)
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5433/urbanpulse_db",
)

# Spatial Parameters
EARTH_RADIUS_KM = 6371.0088
DEFAULT_DBSCAN_EPS_KM = 1.0  # 1 km clustering radius
DEFAULT_MIN_SAMPLES = 1

# Service Parameters
API_HOST = os.environ.get("ANALYTICS_HOST", "0.0.0.0")
API_PORT = int(os.environ.get("ANALYTICS_PORT", 8000))
