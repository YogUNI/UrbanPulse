import os
import json
import numpy as np
from sklearn.cluster import DBSCAN
import psycopg2
from psycopg2.extras import RealDictCursor

DB_URL = os.environ.get(
    "DATABASE_URL", 
    "postgresql://postgres:UrbanPulse_%40htuSCjOK_988@db.pflwyrickprreawwftmr.supabase.co:5432/postgres"
)

def run_dbscan_hotspot_analysis():
    print("[Python Analytics Engine] Menjalankan DBSCAN Spasial Hotspot Clustering...")
    try:
        conn = psycopg2.connect(DB_URL)
        cur = conn.cursor(cursor_factory=RealDictCursor)

        query = """
            SELECT 
                r.id,
                r.title,
                r.category_id,
                c.name as category_name,
                ST_X(r.location) as longitude,
                ST_Y(r.location) as latitude,
                r.confirmation_count,
                r.status
            FROM reports r
            JOIN categories c ON r.category_id = c.id
            WHERE r.status NOT IN ('rejected');
        """
        cur.execute(query)
        reports = cur.fetchall()
        print(f"[Python Analytics Engine] Total laporan diproses: {len(reports)}")

        if len(reports) == 0:
            print("Belum ada laporan di database untuk dianalisis.")
            return

        coords = np.array([[rep["latitude"], rep["longitude"]] for rep in reports])

        # Radius bumi ~ 6371 km; Epsilon = 1 km
        kms_per_radian = 6371.0088
        epsilon = 1.0 / kms_per_radian
        min_samples = 1

        coords_rad = np.radians(coords)
        db = DBSCAN(eps=epsilon, min_samples=min_samples, metric='haversine')
        labels = db.fit_predict(coords_rad)

        clusters_map = {}
        for idx, label in enumerate(labels):
            rep = reports[idx]
            cluster_id = int(label)
            if cluster_id not in clusters_map:
                clusters_map[cluster_id] = {
                    "cluster_id": cluster_id,
                    "reports": [],
                    "categories": {},
                }
            clusters_map[cluster_id]["reports"].append(rep)
            cat_name = rep["category_name"]
            clusters_map[cluster_id]["categories"][cat_name] = (
                clusters_map[cluster_id]["categories"].get(cat_name, 0) + 1
            )

        hotspot_list = []
        for c_id, c_data in clusters_map.items():
            if c_id == -1:
                continue
            reps = c_data["reports"]
            avg_lat = sum(r["latitude"] for r in reps) / len(reps)
            avg_lng = sum(r["longitude"] for r in reps) / len(reps)
            
            dominant_cat = max(c_data["categories"], key=c_data["categories"].get)

            hotspot_list.append({
                "cluster_id": c_id,
                "center": {"lat": round(avg_lat, 6), "lng": round(avg_lng, 6)},
                "report_count": len(reps),
                "dominant_category": dominant_cat,
                "total_confirmations": sum(r["confirmation_count"] for r in reps)
            })

        hotspot_list.sort(key=lambda x: x["report_count"], reverse=True)

        print(f"[Python Analytics Engine] {len(hotspot_list)} hotspot terdeteksi!")

        result_payload = {
            "algorithm": "DBSCAN (Haversine metric)",
            "hotspots": hotspot_list,
            "total_analyzed": len(reports)
        }

        cur.execute("""
            INSERT INTO analytics_results (region, period_start, period_end, value_json)
            VALUES (%s, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE, %s)
            RETURNING id;
        """, ("DKI Jakarta & Sekitarnya", json.dumps(result_payload)))

        inserted_id = cur.fetchone()["id"]
        conn.commit()
        print(f"[Python Analytics Engine] Hasil sukses disimpan ke database (ID: {inserted_id})")

        cur.close()
        conn.close()
    except Exception as e:
        print(f"[Python Analytics Engine] Terjadi error: {e}")

if __name__ == "__main__":
    run_dbscan_hotspot_analysis()
