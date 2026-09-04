# UrbanPulse — Web GIS Urban Problem Mapping

Sistem Informasi Geografis (Web GIS) berbasis web untuk pelaporan, verifikasi komunitas dua lapis, penanganan petugas lapangan, serta analisis spasial hotspot permasalahan perkotaan.

---

## 🏛️ Arsitektur Sistem 4-Layer (PROJECT.md)

1. **Presentation Layer**: React 19 + TypeScript + Leaflet + OpenStreetMap + Tailwind CSS.
2. **Application Layer**: Node.js + Express.js + TypeScript (REST API `/api/v1`, JWT Auth, RBAC).
3. **Data Layer**: PostgreSQL 16 + PostGIS (Geometry Point 4326, GiST Spatial Index, Native ENUM).
4. **Analytics Layer**: Python (Batch Clustering DBSCAN, Haversine Metric, Scikit-learn, Shapely).

---

## 👥 Peran Tim & Tanggung Jawab

| Nama | Role | Fokus Pengerjaan |
|---|---|---|
| **Yoga** | Backend & GIS Engineer | REST API, Business Logic, Deduplikasi Spasial 50m, State Machine, PostGIS integration. |
| **Pais** | GIS & Database Engineer | Skema Database PostGIS, Spatial Index (GiST), GeoJSON optimization, validasi data spasial. |
| **Mahardika & Pais** | UI/UX & Frontend | Pemolesan desain antarmuka, visualisasi peta interaktif, dashboard styling & responsivitas. |
| **Ridho** | Python Data Analytics | Algoritma Hotspot Clustering (DBSCAN), analisis tren temporal dan spasial. |

---

## 🚀 Fitur Utama yang Telah Selesai 100%

- ✅ **Deduplikasi Spasial 50 Meter**: Laporan pada kategori yang sama dalam radius 50m otomatis digabungkan sebagai konfirmasi (`merged_into_report_id`).
- ✅ **Dua Lapis Verifikasi**: Validasi komunitas ($\ge 5$ konfirmasi $\rightarrow$ `under_review`) dan keputusan final verifikasi oleh Admin (`verified` / `rejected`).
- ✅ **Override Darurat**: Jalur cepat verifikasi Admin tanpa menunggu threshold komunitas untuk kondisi gawat darurat.
- ✅ **Alur Petugas Lapangan (Officer)**: `verified` $\rightarrow$ `in_progress` $\rightarrow$ `resolved` dengan kewajiban catatan lapangan dan foto bukti.
- ✅ **Audit Trail**: Seluruh pergantian status tercatat permanen di `report_status_history`.
- ✅ **Portal Khusus Per Role**: Tampilan antarmuka yang terpisah tegas antara Citizen, Admin, dan Officer.
- ✅ **Python Spasial Hotspot Analytics**: DBSCAN clustering berbasis koordinat Haversine yang hasilnya disimpan ke tabel `analytics_results`.

---

## 🛠️ Cara Menjalankan Sistem Lokal

### 1. Setup Backend & Database
```bash
cd backend
npm install
npm run migrate   # Menjalankan migrasi PostGIS ke Supabase
npm run seed      # Mengisi data master kategori dan akun demo
npm run dev       # Berjalan di http://localhost:5000
```

### 2. Setup Frontend
```bash
cd frontend
npm install
npm run dev       # Berjalan di http://localhost:3000
```

### 3. Eksekusi Python Analytics (Batch)
```bash
cd analytics
pip install -r requirements.txt
python src/cluster_hotspots.py
```

---

## 🔑 Akun Demo (Password: `Password123!`)
- **Admin**: `admin@urbanpulse.id`
- **Officer**: `officer@urbanpulse.id`
- **Citizen**: `citizen@urbanpulse.id`
