"""
Comprehensive Test Suite for UrbanPulse Geospatial AI & ML Modules
"""
import sys
import os
import unittest

# Add src to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'src')))

from clustering import compute_clusters
from risk_predictor import risk_predictor, haversine_distance_km
from route_optimizer import optimize_officer_route, haversine
from report_classifier import classify_report
from heatmap import generate_spatial_heatmap

class TestUrbanPulseAI(unittest.TestCase):

    def setUp(self):
        # Sample synthetic dataset for deterministic unit testing
        self.sample_reports = [
            {"id": "rep-1", "title": "Lubang Besar Sudirman", "latitude": -6.2150, "longitude": 106.8200, "category_name": "Jalan Rusak", "confirmation_count": 8, "priority_weight": 3},
            {"id": "rep-2", "title": "Aspal Retak Dekat Sudirman", "latitude": -6.2155, "longitude": 106.8205, "category_name": "Jalan Rusak", "confirmation_count": 4, "priority_weight": 3},
            {"id": "rep-3", "title": "Genangan Air Sudirman", "latitude": -6.2160, "longitude": 106.8210, "category_name": "Banjir", "confirmation_count": 5, "priority_weight": 3},
            # Isolated report in Bandung
            {"id": "rep-4", "title": "Lampu Padam Dago", "latitude": -6.8800, "longitude": 107.6100, "category_name": "Lampu Jalan", "confirmation_count": 1, "priority_weight": 2},
        ]

    def test_haversine_formula(self):
        # Distance between Monas and Bundaran HI should be approx 1.8 - 2.2 km
        d = haversine_distance_km(-6.1754, 106.8272, -6.1950, 106.8230)
        self.assertTrue(1.5 <= d <= 2.5, f"Distance {d} km is out of expected range")

    def test_dbscan_clustering(self):
        # Cluster with 1.0 km radius without saving to DB
        res = compute_clusters(reports=self.sample_reports, eps_km=1.0, min_samples=1, save=False)
        self.assertEqual(res["total_analyzed"], 4)
        self.assertTrue(res["total_clusters"] >= 2, "Expected at least 2 clusters (Jakarta & Bandung)")
        # First cluster should be Jakarta with 3 reports
        top_cluster = res["hotspots"][0]
        self.assertEqual(top_cluster["report_count"], 3)
        self.assertEqual(top_cluster["dominant_category"], "Jalan Rusak")
        self.assertTrue(top_cluster["urgency_level"] in ["Siaga", "Waspada", "Kritis"])

    def test_risk_predictor(self):
        # Point close to the 3 Jakarta reports
        pred = risk_predictor.predict_risk(-6.2152, 106.8202, category_weight=3, confirmation_count=10, reports=self.sample_reports)
        self.assertTrue(0.0 <= pred["risk_score"] <= 1.0)
        self.assertTrue(pred["risk_percentage"] >= 35.0, "Expected elevated risk in dense cluster")
        self.assertTrue(pred["risk_level"] in ["Sedang", "Tinggi", "Kritis"])

    def test_route_optimizer_tsp(self):
        start = {"lat": -6.2088, "lng": 106.8456, "name": "Posko Petugas"}
        stops = [
            {"id": "rep-1", "title": "Jalan Rusak", "lat": -6.2150, "lng": 106.8200},
            {"id": "rep-2", "title": "Banjir", "lat": -6.1900, "lng": 106.8230},
            {"id": "rep-3", "title": "Lampu Padam", "lat": -6.2300, "lng": 106.8300},
        ]
        routed = optimize_officer_route(start, stops, avg_speed_kmh=30.0, work_mins_per_stop=20)
        self.assertEqual(routed["total_stops"], 3)
        self.assertTrue(routed["total_distance_km"] > 0)
        self.assertEqual(len(routed["ordered_itinerary"]), 4) # start + 3 stops
        self.assertEqual(routed["ordered_itinerary"][0]["id"], "START")

    def test_report_classifier_critical(self):
        critical_report = classify_report(
            title="Jalan amblas parah",
            description="Jalan raya amblas longsor putus berbahaya ada korban",
            confirmation_count=6
        )
        self.assertFalse(critical_report["is_potential_spam"])
        self.assertEqual(critical_report["urgency_level"], "Darurat")
        self.assertTrue("amblas" in critical_report["detected_critical_keywords"])

    def test_report_classifier_spam(self):
        spam_report = classify_report(
            title="asdf",
            description="xxxxxxx",
            confirmation_count=0
        )
        self.assertTrue(spam_report["is_potential_spam"])
        self.assertEqual(spam_report["urgency_level"], "Rendah")

    def test_spatial_heatmap(self):
        hmap = generate_spatial_heatmap(reports=self.sample_reports, grid_resolution=15)
        self.assertTrue(hmap["total_points"] > 0)
        for pt in hmap["grid_points"]:
            self.assertTrue(0.0 <= pt["intensity"] <= 1.0)

if __name__ == "__main__":
    unittest.main()
