<p align="center">
  <img src="frontend/public/logo.png" alt="UrbanPulse Logo" height="85" style="border-radius: 18%;" />
</p>

<h1 align="center">UrbanPulse</h1>

<p align="center">
  <strong>Platform Kecerdasan Spasial &amp; Pemetaan Masalah Kota Partisipatif Berbasis React 19, Express TypeScript, PostgreSQL 16 + PostGIS (Docker), Leaflet GIS, Three.js 3D Globe, Tailwind CSS v4, dan Python FastAPI Geospatial AI</strong>
</p>

<p align="center">
  <a href="https://react.dev"><img src="https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://expressjs.com"><img src="https://img.shields.io/badge/Backend-Express%204%20(Node.js)-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Express" /></a>
  <a href="https://postgis.net"><img src="https://img.shields.io/badge/Database-PostgreSQL%2016%20%2B%20PostGIS-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostGIS" /></a>
  <a href="https://www.docker.com"><img src="https://img.shields.io/badge/Container-Docker%20Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" /></a>
  <a href="https://fastapi.tiangolo.com"><img src="https://img.shields.io/badge/AI%20Engine-Python%20FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="https://scikit-learn.org"><img src="https://img.shields.io/badge/ML-DBSCAN%20%7C%20RandomForest-F7931E?style=flat-square&logo=scikitlearn&logoColor=white" alt="Scikit-Learn" /></a>
  <a href="https://leafletjs.com"><img src="https://img.shields.io/badge/GIS%20Map-Leaflet%20%2B%20Three.js-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet & Three.js" /></a>
  <a href="#-arsitektur-isolasi-port-multi-portal"><img src="https://img.shields.io/badge/Port%20Isolation-3000%20%7C%203001%20%7C%203002-0D9488?style=flat-square&logo=shield&logoColor=white" alt="Port Isolation" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Styling-Tailwind%20CSS%20v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
  <a href="https://vitejs.dev"><img src="https://img.shields.io/badge/Bundler-Vite%208.2-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" /></a>
  <a href="#-pengujian-otomatis-automated-testing"><img src="https://img.shields.io/badge/AI%20Tests-7%20Passed-10B981?style=flat-square&logo=python&logoColor=white" alt="Python Tests" /></a>
  <a href="#-lisensi-license"><img src="https://img.shields.io/badge/License-MIT%20%2F%20Academic-F59E0B?style=flat-square" alt="License" /></a>
</p>

---

## 📌 Ikhtisar Proyek (Executive Summary)

**UrbanPulse** adalah platform **Web Geographic Information System (GIS)** partisipatif modern yang menghubungkan warga, admin verifikator, dan petugas lapangan teknis dalam satu ekosistem pelaporan masalah perkotaan berbasis koordinat presisi. Platform ini mendigitalisasi seluruh siklus penanganan insiden kota: mulai dari pelaporan titik lokasi dengan reverse geocoding otomatis (*Kelurahan & Kecamatan*), deduplikasi spasial radius `50 meter` menggunakan indeks GiST PostGIS, konsensus dukungan warga, verifikasi dan penugasan admin, dokumentasi bukti penyelesaian oleh petugas lapangan, hingga pembentukan **Zona Hotspot otomatis** menggunakan algoritma **DBSCAN** dan **Convex Hull**.

> **Pernyataan Positioning Sistem**: UrbanPulse dirancang dengan arsitektur **Multi-Portal Port Isolation** yang memisahkan Portal Warga (`3000`), Admin Command Center (`3001`), dan Officer Field Command (`3002`), didukung oleh Backend API Express (`5000`), database PostgreSQL + PostGIS lokal via Docker (`5433`), serta microservice kecerdasan spasial Python FastAPI (`8000`) dengan fallback otomatis di sisi Node.js (`SpatialFallback`).

---

## ✨ Fitur Utama (Key Features)

### 1. 🗺️ Portal Warga & Peta GIS Interaktif (`http://localhost:3000`)
* **Peta 2D Leaflet & Globe 3D Interaktif**: Pemetaan laporan masalah kota dengan mode *Peta Jalan* dan *Satelit* lengkap dengan legenda status dan simbol peta yang ringkas.
* **Reverse Geocoding Otomatis (`Kel. & Kec.`)**: Saat warga memilih titik koordinat di peta, alamat otomatis diambil melalui **OpenStreetMap Nominatim** dengan format `[Lokasi: Jalan, Kel. ..., Kec. ..., Kota]`.
* **Anti-Duplikat Spasial 50 Meter (`ST_DWithin`)**: Laporan baru dengan kategori sama dalam radius **50 meter** dari laporan aktif terdekat otomatis digabung sebagai **`+1` konfirmasi warga** tanpa menumpuk pin ganda.
* **Validasi Komunitas & Audit Trail Transparan**: Warga dapat menekan konfirmasi/sanggahan serta memantau riwayat perubahan status lengkap beserta waktu dan pelaksananya.
* **Diskusi Publik & Upload Foto**: Setiap tiket memiliki kolom komentar warga–petugas dan lampiran bukti foto awal.

### 2. 🔥 Zona Hotspot Otomatis (DBSCAN Compact ≤ 1 km)
* **Sinkronisasi Otomatis Real-Time**: Backend otomatis menghitung ulang klaster hotspot di latar belakang setiap kali laporan dibuat, dihapus, ditolak, atau diselesaikan (`resolved`), tanpa perlu konfigurasi manual admin.
* **Aturan Klaster Tetap & Terukur**:
  * Hanya menghitung **laporan aktif** (`rejected` dan `resolved` otomatis dikecualikan).
  * Menggunakan metrik jarak geodesik **Haversine** dengan radius maksimal zona **1.0 km** (`zone_radius_m` dibatasi `350 m – 1000 m`) dan *anti-chaining centroid split* (`<= 0.92 km`).
  * Membutuhkan **minimal 5 laporan aktif** di dalam area untuk membentuk satu Zona Hotspot.
  * Di dalam setiap zona, masalah dikelompokkan berdasarkan distribusi kategori (`category_distribution`), ditandai dengan garis batas poligon **Convex Hull**, serta diberi label **Kelurahan / Kecamatan** otomatis.
* **Tingkat Urgensi Dinamis**: Otomatis diklasifikasikan sebagai **Waspada**, **Siaga** (`>= 8` laporan atau `>= 12` dukungan), hingga **Kritis** (`>= 12` laporan atau `>= 25` dukungan).
* **Fallback Engine Otomatis**: Jika layanan Python AI sedang tidak aktif, Node.js backend otomatis menjalankan `SpatialFallback` menggunakan TypeScript + PostGIS agar fitur peta tetap berjalan mulus.

### 3. 🛡️ Arsitektur Isolasi Port Multi-Portal (*Multi-Role Port Isolation*)
* **Port `3000` — Portal Warga & Landing Page**: Halaman presentasi interaktif berbasis Three.js 3D Globe, peta pelaporan publik, manajemen laporan saya, dan diskusi komunitas.
* **Port `3001` — Admin Command Center**: Antrean verifikasi laporan (termasuk *Emergency Override*), modal pratinjau foto, penugasan petugas lapangan, analitik tren & hotspot AI, manajemen pengguna (RBAC & ban), kategori fasilitas, serta CRUD *Suara Warga*.
* **Port `3002` — Officer Field Command**: Peta operasi lapangan terpisah untuk petugas, filter tugas saya vs semua laporan kota, pembaruan status (`verified` → `in_progress` → `resolved`), unggah foto bukti penyelesaian, serta optimasi rute perjalanan.
* **Keamanan Sesi & RBAC**: Autentikasi menggunakan **JWT Bearer Token** dan **Bcrypt** dengan pembatasan akses per peran (`citizen`, `officer`, `admin`).

### 4. 🧠 Python Geospatial AI & ML Suite (`http://localhost:8000`)
* **DBSCAN Clustering & Convex Hull (`clustering.py`)**: Pembentukan zona rawan masalah perkotaan beserta area sebaran poligon.
* **Spatial Risk Predictor (`risk_predictor.py`)**: Model `RandomForestRegressor` (`100` trees) untuk mengevaluasi skor kerawanan koordinat berdasarkan kepadatan laporan historis dan bobot kategori.
* **TSP Route Optimizer (`route_optimizer.py`)**: Algoritma *Nearest-Neighbour + 2-Opt* untuk menyusun urutan kunjungan tugas petugas paling efisien lengkap dengan estimasi jarak dan ETA.
* **NLP Report Classifier (`report_classifier.py`)**: Klasifikasi urgensi laporan berbasis kata kunci berbobot dan deteksi indikasi spam.
* **Gaussian KDE Heatmap (`heatmap.py`)**: Estimasi densitas kernel (`scipy.stats.gaussian_kde`) untuk visualisasi intensitas kepadatan laporan di peta.

### 5. ⚖️ State Machine Siklus Hidup Laporan
Setiap tiket mengikuti alur status tervalidasi agar bebas spam dan jelas penanganannya:

```mermaid
stateDiagram-v2
    [*] --> pending: Warga kirim laporan (Cek ST_DWithin 50m)
    pending --> under_review: Konfirmasi warga >= 5
    pending --> verified: Emergency Override Admin
    under_review --> verified: Disetujui Admin & assign Officer
    under_review --> rejected: Ditolak Admin (wajib alasan)
    verified --> in_progress: Officer mulai penanganan
    in_progress --> resolved: Officer unggah foto & catatan selesai
    resolved --> [*]: Terarsip & otomatis dikeluarkan dari Zona Hotspot
    rejected --> [*]: Ditutup & otomatis dikeluarkan dari Zona Hotspot
```

---

## 🗄️ Skema Basis Data & Entitas (PostgreSQL + PostGIS)

Fondasi data UrbanPulse menggunakan **PostgreSQL 16 + PostGIS 3.4** (`EPSG:4326`) dengan Spatial Index `GiST` pada koordinat laporan:

| Tabel Basis Data | Tanggung Jawab & Deskripsi Fungsional |
| :--- | :--- |
| **`users`** | Data pengguna multi-peran (`citizen`, `officer`, `admin`), menyimpan `name`, `email`, `password_hash`, `role`, `avatar_url`, dan status blokir `is_banned`. |
| **`categories`** | Master kategori masalah infrastruktur beserta bobot prioritas (`priority_weight`) untuk perhitungan urgensi laporan. |
| **`reports`** | Entitas utama laporan berkolom `location GEOMETRY(Point, 4326)` dengan indeks `GiST`, `status` enum, `confirmation_count`, `priority_score`, dan relasi `assigned_officer_id`. |
| **`confirmations`** | Pencatatan suara validasi warga (`confirm` / `deny`) dengan batasan unik per kombinasi `report_id` dan `user_id`. |
| **`report_status_history`** | Jejak audit (*audit trail*) setiap perubahan status laporan, pelaksana (`changed_by`), waktu perubahan, dan catatan lapangan. |
| **`report_photos`** | Penyimpanan URL lampiran foto bukti awal warga maupun foto hasil perbaikan petugas. |
| **`report_comments`** | Utas diskusi komentar publik antara warga, admin, dan petugas pada setiap tiket laporan. |
| **`notifications`** | Notifikasi *in-app* untuk pembaruan verifikasi, penugasan petugas, penolakan, dan penyelesaian masalah. |
| **`testimonials`** | Data kurasi **Suara Warga** yang tampil pada landing page dan dikelola oleh Admin. |
| **`analytics_results`** | Penyimpanan hasil komputasi klaster Zona Hotspot DBSCAN dalam format `JSONB` untuk akses cepat peta publik. |

### Struktur Relasi Antar-Entitas (*Entity-Relationship Summary*)
* **`users` (1) ─── (N) `reports`**: Warga membuat laporan; satu `officer` dapat ditugaskan menangani banyak tiket laporan.
* **`categories` (1) ─── (N) `reports`**: Setiap laporan terhubung ke satu kategori masalah infrastruktur.
* **`reports` (1) ─── (N) `confirmations` / `report_photos` / `report_comments` / `report_status_history`**: Setiap laporan memiliki banyak suara konfirmasi, lampiran foto, komentar diskusi, dan riwayat status.
* **`users` (1) ─── (N) `notifications`**: Setiap pengguna menerima notifikasi personal terkait tiketnya.

---

## 🏗️ Arsitektur & Direktori Proyek (Project Directory Structure)

```
UrbanPulse/
├── backend/                          # REST API & Business Logic (Node.js + Express + TS)
│   ├── src/
│   │   ├── config/                   # Konfigurasi environment, DB, dan parameter GIS
│   │   ├── controllers/              # Pengendali resource (Auth, Report, Analytics, User, dll.)
│   │   │   ├── analyticsController.ts    # Proxy Python AI + PostGIS SpatialFallback
│   │   │   ├── authController.ts         # Register, Login, & profil sesi JWT
│   │   │   ├── reportController.ts       # CRUD laporan, deduplikasi 50m, & auto-hotspot
│   │   │   └── ...
│   │   ├── db/
│   │   │   ├── migrations/               # Skema SQL PostGIS, GiST index, notifikasi, komentar
│   │   │   ├── migrate.ts                # Runner migrasi database lokal Docker
│   │   │   └── seed.ts                   # Seeder kategori, akun demo, & Suara Warga
│   │   ├── middleware/auth.ts        # Autentikasi JWT & otorisasi peran RBAC
│   │   ├── routes/api.ts             # Definisi endpoint REST API (/api/v1/*)
│   │   └── services/
│   │       ├── pythonService.ts          # Klien HTTP menuju FastAPI microservice
│   │       ├── spatialFallback.ts        # Mesin fallback DBSCAN & Convex Hull TypeScript
│   │       ├── reportService.ts          # Kalkulasi prioritas & pencatatan riwayat status
│   │       └── notificationService.ts    # Pengirim notifikasi sistem in-app
│   ├── .env.example
│   └── package.json
│
├── frontend/                         # Multi-Portal React 19 + Vite 8 + Tailwind CSS v4
│   ├── public/                       # Aset statis (logo.png, textures/, countries.geojson)
│   ├── src/
│   │   ├── components/
│   │   │   ├── landing/              # Seksi Landing Page (3D Globe, PressureGauge, Dispatch)
│   │   │   ├── AdminAnalytics.tsx    # Analitik kota, Zona Hotspot Otomatis, Risk Predictor
│   │   │   ├── AdminDashboard.tsx    # Verifikasi laporan, kelola user, kategori, Suara Warga
│   │   │   ├── InteractiveMap.tsx    # Peta Leaflet GIS, Heatmap AI, & Zona Hotspot
│   │   │   ├── OfficerTasks.tsx      # Konsol daftar tugas petugas & bukti penyelesaian
│   │   │   └── ...
│   │   ├── context/                  # AuthContext & ToastContext
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx       # Halaman utama scroll-craft & 3D Globe
│   │   │   ├── LoginView.tsx         # Halaman autentikasi multi-peran
│   │   │   ├── CitizenView.tsx       # Portal Warga (Port 3000)
│   │   │   ├── AdminView.tsx         # Portal Admin (Port 3001)
│   │   │   └── OfficerView.tsx       # Portal Officer (Port 3002)
│   │   └── services/
│   │       ├── api.ts                # Konfigurasi Axios & interceptor Bearer Token
│   │       └── geocoding.ts          # Reverse geocoding OSM Nominatim (Kel. & Kec.)
│   ├── dev.js                        # Orchestrator multi-portal Vite (3000, 3001, 3002)
│   ├── vite.config.ts                # Konfigurasi Vite Portal Warga (3000)
│   ├── vite.admin.config.ts          # Konfigurasi Vite Portal Admin (3001)
│   └── vite.officer.config.ts        # Konfigurasi Vite Portal Officer (3002)
│
├── analytics/                        # Microservice Python Geospatial AI (FastAPI port 8000)
│   ├── src/
│   │   ├── api_server.py             # Server FastAPI + Uvicorn
│   │   ├── clustering.py             # DBSCAN Haversine + batas <= 1 km + Convex Hull
│   │   ├── risk_predictor.py         # RandomForestRegressor prediksi kerawanan
│   │   ├── route_optimizer.py        # TSP Nearest-Neighbour + 2-Opt
│   │   ├── report_classifier.py      # Klasifikasi NLP & deteksi spam
│   │   ├── heatmap.py                # Gaussian KDE spatial density grid
│   │   ├── scheduler.py              # Scheduler periodik otomatis
│   │   ├── db.py                     # Koneksi psycopg2 ke PostgreSQL/PostGIS
│   │   └── main.py                   # Entrypoint CLI (--action server | cluster | schedule)
│   ├── tests/
│   │   └── test_ai_modules.py        # Suite unit test modul AI (7 skenario)
│   └── requirements.txt
│
├── docker-compose.yml                # Kontainer lokal PostGIS 16-3.4 (port 5433)
├── package.json                      # Workspace scripts (db:up, db:migrate, db:seed, dev)
└── README.md
```

---

## 🛠️ Rincian Teknologi & Modul (Tech Stack Details)

| Kategori | Teknologi | Deskripsi Implementasi |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript | Antarmuka SPA modular untuk Portal Warga, Admin, Officer, dan Landing Page |
| **Frontend Styling** | Tailwind CSS v4 | Styling modern dark glassmorphism responsif dengan kompilasi cepat |
| **GIS & Visualisasi 3D** | Leaflet + React Leaflet + Three.js + Globe.gl | Peta 2D interaktif (jalan, satelit, heatmap, poligon) dan globe 3D |
| **Grafik Analitik** | Recharts | Grafik tren bulanan, distribusi status aduan, dan kecepatan respons kategori |
| **Asset Bundler** | Vite 8.2 | Bundling super cepat dengan orkestrasi 3 port terpisah (`3000`, `3001`, `3002`) |
| **Backend API** | Node.js + Express 4 + TypeScript | REST API gateway, validasi Zod, RBAC JWT, dan auto-trigger analitik |
| **Basis Data Spasial** | PostgreSQL 16 + PostGIS 3.4 | Penyimpanan relasional + kueri geodesik `ST_DWithin` berindeks `GiST` |
| **Database Container** | Docker Compose (`postgis/postgis:16-3.4`) | Kontainer database lokal terisolasi pada port `5433` (siap DBeaver/pgAdmin) |
| **Geospatial AI Engine** | Python + FastAPI + Scikit-learn + Shapely + SciPy | Microservice DBSCAN, Convex Hull, RandomForest, TSP 2-Opt, dan KDE Heatmap |
| **Geocoding** | OpenStreetMap Nominatim | Resolusi koordinat ke nama jalan, Kelurahan, Kecamatan, dan Kota |

---

## 🚀 Panduan Instalasi & Menjalankan Proyek (Getting Started)

### 1. Prasyarat Sistem
* **Node.js** 20 atau lebih baru dan **npm**
* **Python** 3.10+ (direkomendasikan 3.13) dan **pip**
* **Docker Desktop** (untuk menjalankan PostgreSQL + PostGIS lokal)

### 2. Kloning Repositori & Instalasi Dependensi
```bash
git clone https://github.com/YogUNI/UrbanPulse.git
cd UrbanPulse

# Instalasi dependensi backend & frontend
npm --prefix backend install
npm --prefix frontend install

# Instalasi dependensi Python AI
pip install -r analytics/requirements.txt
```

### 3. Konfigurasi Lingkungan (`backend/.env`)
Salin contoh konfigurasi environment pada folder `backend`:
```bash
cp backend/.env.example backend/.env
```

Isi standar konfigurasi lokal pada `backend/.env`:
```env
PORT=5000
NODE_ENV=development

# Database PostgreSQL + PostGIS Lokal (Docker Port 5433)
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/urbanpulse_db
DB_HOST=localhost
DB_PORT=5433
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=urbanpulse_db

# JWT Secrets
JWT_SECRET=super_secret_jwt_access_key_urbanpulse_2026
JWT_EXPIRES_IN=1d
JWT_REFRESH_SECRET=super_secret_jwt_refresh_key_urbanpulse_2026
JWT_REFRESH_EXPIRES_IN=7d

# Konfigurasi Spasial
DUPLICATE_RADIUS_METERS=50
CONFIRMATION_THRESHOLD=5
```

### 4. Jalankan Database Docker, Migrasi, & Seeder
```bash
# Nyalakan kontainer PostgreSQL + PostGIS di port 5433
npm run db:up

# Jalankan migrasi tabel & ekstensi PostGIS
npm run db:migrate

# Isi data awal (kategori, 4 akun demo, & 4 Suara Warga)
npm run db:seed
```

### 5. Menjalankan Layanan Aplikasi Lokal
Jalankan masing-masing layanan pada terminal terpisah:

```bash
# 1. Backend Express API (Port 5000):
npm --prefix backend run dev

# 2. Frontend Multi-Portal sekaligus (Port 3000, 3001, 3002):
npm run dev

# 3. Python AI Microservice (Port 8000):
python analytics/src/main.py --action server
```

Akses masing-masing portal melalui browser:
* 🌍 **Portal Warga & Landing Page**: [http://localhost:3000](http://localhost:3000)
* 🛡️ **Admin Command Center**: [http://localhost:3001](http://localhost:3001)
* 👷 **Officer Field Command**: [http://localhost:3002](http://localhost:3002)
* 📚 **Swagger API Docs (Python AI)**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔑 Akun Demo Pengujian (Demo Accounts)

> **Password default seluruh akun demo**: `Password123!`

| Peran (`role`) | Email | Hak Akses Utama |
| :--- | :--- | :--- |
| 🛡️ **Super Admin** | `admin@urbanpulse.id` | Verifikasi laporan, penugasan officer, analitik & hotspot, kelola user, kategori, Suara Warga |
| 👷 **Field Officer** | `officer@urbanpulse.id` | Peta operasi lapangan, terima tugas, ubah status ke `in_progress` & `resolved` dengan foto bukti |
| 👤 **Citizen 1** | `citizen@urbanpulse.id` | Lapor masalah berbasis peta GIS, konfirmasi/sanggah laporan, diskusi, pantau riwayat |
| 👤 **Citizen 2** | `citizen2@urbanpulse.id` | Uji konsensus konfirmasi silang warga (threshold `5` suara) & deduplikasi `50m` |

---

## 🧪 Pengujian Otomatis (Automated Testing)

### 1. Unit Test Modul Python AI
```bash
python analytics/tests/test_ai_modules.py
```

Hasil verifikasi:
```text
.......
----------------------------------------------------------------------
Ran 7 tests in 0.147s

OK
```

### 2. Verifikasi Build Produksi TypeScript & Vite (Backend + 3 Portal Frontend)
```bash
npm --prefix backend run build
npm run build
npm run build:admin
npm run build:officer
```

---

## 👥 Tim Pengembang

Platform **UrbanPulse** dikembangkan oleh tim:

<table>
  <tr>
    <td align="center" width="320">
      <b>Yoga Gusti Rachmadi</b><br/>
      <sub>Fullstack Engineer &amp; Spatial GIS Architect</sub><br/>
      <sub>PostGIS · Express · React · 3D Globe · System Architecture</sub>
    </td>
    <td align="center" width="320">
      <b>Ridho Putra Aulia</b><br/>
      <sub>Fullstack Engineer &amp; Geospatial AI Developer</sub><br/>
      <sub>Python FastAPI · DBSCAN &amp; ML · Multi-Portal UI · Docker DB</sub>
    </td>
  </tr>
</table>

---

## 📄 Lisensi (License)

Didistribusikan untuk keperluan pengembangan riset dan akademik di bawah **MIT License**.

<div align="center">
  <sub>UrbanPulse — Platform Kecerdasan Spasial &amp; Pemetaan Masalah Kota Partisipatif Indonesia.</sub>
</div>
