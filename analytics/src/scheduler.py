import time
import threading
from clustering import compute_clusters

class AnalyticsScheduler:
    """
    Background batch scheduler running automated spatial clustering 
    and model calibration at defined time intervals.
    """
    def __init__(self, interval_seconds: int = 3600):
        self.interval = interval_seconds
        self._running = False
        self._thread = None

    def _worker(self):
        print(f"[Scheduler] Background auto-clustering service aktif (Interval: {self.interval} detik).")
        while self._running:
            try:
                print("[Scheduler] Menjalankan kalkulasi berkala DBSCAN Spatial Clustering...")
                res = compute_clusters(save=True)
                print(f"[Scheduler] Sukses! {res.get('total_clusters', 0)} klaster tersimpan.")
            except Exception as e:
                print(f"[Scheduler] Gagal menjalankan batch: {e}")
            
            # Sleep with interval check
            for _ in range(self.interval):
                if not self._running:
                    break
                time.sleep(1)

    def start(self):
        if not self._running:
            self._running = True
            self._thread = threading.Thread(target=self._worker, daemon=True)
            self._thread.start()

    def stop(self):
        self._running = False
        if self._thread:
            self._thread.join(timeout=2)
            print("[Scheduler] Scheduler dihentikan.")

scheduler = AnalyticsScheduler()

if __name__ == "__main__":
    print("[Scheduler Runner] Menjalankan scheduler secara mandiri...")
    scheduler.start()
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        scheduler.stop()
