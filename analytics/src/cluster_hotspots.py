"""
UrbanPulse - DBSCAN Hotspot Clustering Entrypoint (Backward Compatible)
"""
import sys
import os

# Add src to python path if run directly
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from clustering import compute_clusters

def run_dbscan_hotspot_analysis():
    print("[Python Analytics Engine] Menjalankan DBSCAN Spasial Hotspot Clustering (v2.0)...")
    res = compute_clusters(save=True)
    total_clusters = res.get("total_clusters", 0)
    total_analyzed = res.get("total_analyzed", 0)
    print(f"[Python Analytics Engine] Sukses! {total_clusters} hotspot terdeteksi dari {total_analyzed} laporan.")
    if "saved_id" in res:
        print(f"[Python Analytics Engine] Hasil tersimpan ke database (ID: {res['saved_id']})")
    return res

if __name__ == "__main__":
    run_dbscan_hotspot_analysis()
