import argparse
import uvicorn
from config import API_HOST, API_PORT
from clustering import compute_clusters
from risk_predictor import risk_predictor
from route_optimizer import optimize_officer_route
from report_classifier import classify_report
from heatmap import generate_spatial_heatmap
from scheduler import scheduler

def main():
    parser = argparse.ArgumentParser(description="UrbanPulse Geospatial AI & Analytics Runner")
    parser.add_argument(
        "--action", 
        choices=["server", "cluster", "risk", "route", "classify", "heatmap", "schedule"],
        default="server",
        help="Action to execute"
    )
    parser.add_argument("--host", default=API_HOST, help="API server host")
    parser.add_argument("--port", type=int, default=API_PORT, help="API server port")

    args = parser.parse_args()

    print(f"============================================================")
    print(f"  UrbanPulse Geospatial AI & Analytics Suite v2.0.0")
    print(f"============================================================")

    if args.action == "server":
        print(f"[Main] Menjalankan FastAPI REST Microservice di http://{args.host}:{args.port}")
        uvicorn.run("api_server:app", host=args.host, port=args.port, reload=True)

    elif args.action == "cluster":
        print("[Main] Menjalankan DBSCAN Spatial Clustering...")
        res = compute_clusters(save=True)
        print(f"Hasil: {res.get('total_clusters', 0)} klaster terdeteksi dari {res.get('total_analyzed', 0)} laporan.")
        for idx, h in enumerate(res.get("hotspots", [])[:5]):
            print(f"  - Hotspot #{idx + 1}: {h['dominant_category']} ({h['report_count']} laporan, Urgensi: {h['urgency_level']}) di ({h['center']['lat']}, {h['center']['lng']})")

    elif args.action == "risk":
        print("[Main] Menguji Model Prediksi Risiko Spasial (Random Forest)...")
        # Sample Jakarta coordinates
        pred = risk_predictor.predict_risk(target_lat=-6.2088, target_lng=106.8456, category_weight=3)
        print(f"Hasil Prediksi di (-6.2088, 106.8456):")
        print(f"  - Skor Risiko: {pred['risk_percentage']}% ({pred['risk_level']})")
        print(f"  - Rekomendasi: {pred['recommendation']}")

    elif args.action == "route":
        print("[Main] Menguji Algoritma Optimasi Rute Petugas (TSP 2-Opt)...")
        start = {"lat": -6.2088, "lng": 106.8456, "name": "Dinas PU Jakarta Pusat"}
        sample_stops = [
            {"id": "rep-1", "title": "Jalan Rusak Sudirman", "lat": -6.2150, "lng": 106.8200},
            {"id": "rep-2", "title": "Banjir Thamrin", "lat": -6.1900, "lng": 106.8230},
            {"id": "rep-3", "title": "Lampu Padam Kuningan", "lat": -6.2300, "lng": 106.8300},
            {"id": "rep-4", "title": "Sampah Menteng", "lat": -6.1950, "lng": 106.8380},
        ]
        routed = optimize_officer_route(start, sample_stops)
        print(f"Total Jarak: {routed['total_distance_km']} km | Estimasi Durasi: {routed['total_estimated_duration_minutes']} menit")
        for step in routed["ordered_itinerary"]:
            print(f"  Langkah {step['step']}: {step['title']} (+{step['leg_distance_km']} km, ETA: +{step['eta_minutes_from_start']}m)")

    elif args.action == "classify":
        print("[Main] Menguji NLP & Heuristic Classifier Laporan...")
        sample_title = "Jalan Amblas Parah Dekat Jembatan"
        sample_desc = "Kondisi jalan amblas hampir separuh dan sangat bahaya ada potensi kecelakaan ambruk."
        res = classify_report(sample_title, sample_desc, confirmation_count=4)
        print(f"Judul: {res['title']}")
        print(f"Urgensi: {res['urgency_level']} | Kredibilitas: {res['credibility_score']}")
        print(f"Kata Kunci Kritis: {res['detected_critical_keywords']}")
        print(f"Rekomendasi: {res['recommended_action']}")

    elif args.action == "heatmap":
        print("[Main] Menguji Pembangkit Kontur Heatmap Spasial (Gaussian KDE)...")
        hmap = generate_spatial_heatmap()
        print(f"Total titik intensitas grid: {hmap['total_points']} titik.")

    elif args.action == "schedule":
        print("[Main] Menjalankan scheduler periodic...")
        scheduler.start()
        import time
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            scheduler.stop()

if __name__ == "__main__":
    main()
