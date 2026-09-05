# <p align="center">
  <img src="frontend/public/logo.png" width="100" alt="UrbanPulse Logo" />
</p>

<h1 align="center">UrbanPulse</h1>
<p align="center"><b>Spatial Intelligence &amp; Participatory Urban Problem Mapping Platform</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Production%20Ready-22c55e?style=for-the-badge&logo=vercel&logoColor=white" alt="Status" />
  <img src="https://img.shields.io/badge/Stack-PostGIS%20%7C%20Express%20%7C%20React%20%7C%20Python-3b82f6?style=for-the-badge" alt="Stack" />
  <img src="https://img.shields.io/badge/ML-DBSCAN%20%7C%20RandomForest%20%7C%20FastAPI-a855f7?style=for-the-badge&logo=python&logoColor=white" alt="ML" />
  <img src="https://img.shields.io/badge/License-Academic%20%7C%20YogUNI-f59e0b?style=for-the-badge" alt="License" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript" />
  <img src="https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=nodedotjs" />
  <img src="https://img.shields.io/badge/PostgreSQL-16%20+%20PostGIS-4169E1?style=flat-square&logo=postgresql" />
  <img src="https://img.shields.io/badge/Python-3.13-FFD43B?style=flat-square&logo=python" />
  <img src="https://img.shields.io/badge/FastAPI-0.11x-009688?style=flat-square&logo=fastapi" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss" />
</p>

<p align="center">
  <b>UrbanPulse</b> adalah ekosistem <i>Web Geographic Information System (GIS)</i> modern berskala enterprise yang mengintegrasikan pelaporan masyarakat berbasis spasial presisi, validasi konsensus komunitas otomatis, panel komando verifikasi administratif, orkestrasi penanganan lapangan teknis, serta analitik klaster hotspot spasial bertenaga <b>Machine Learning</b> — semuanya disatukan dalam satu platform imersif berdesain dark glassmorphic 3D Globe.
</p>

---

## 📋 Daftar Isi

- [🌐 Arsitektur Sistem](#-arsitektur-sistem--integrasi-end-to-end)
- [🗺️ Alur Kerja State Machine](#️-alur-kerja-sistem-state-machine)
- [🗄️ Skema Database ERD](#️-desain-basis-data--skema-spasial-erd)
- [✨ Fitur Utama](#-fitur-utama--kapabilitas-sistem)
- [🧠 Python AI Analytics Suite](#-python-geospatial-ai--ml-analytics-suite)
- [🖥️ UI/UX Showcase](#️-showcase-antarmuka--pengalaman-pengguna-uiux)
- [🛠️ Tech Stack](#️-tech-stack--ekosistem-teknologi)
- [🚀 Panduan Instalasi](#-panduan-instalasi--menjalankan-sistem)
- [🔑 Akun Demo](#-kredensial-pengujian-demo-accounts)
- [📁 Struktur Proyek](#-struktur-proyek)
- [🛣️ Roadmap & Future Development](#️-roadmap--fitur-yang-perlu-dikembangkan)
- [👥 Tim Pengembang](#-tim-pengembang)

---

## 🌐 Arsitektur Sistem & Integrasi End-to-End

UrbanPulse dibangun dengan pola arsitektur **Clean Decoupled Multi-tier** yang memisahkan beban kerja: komputasi spasial, API gateway transaksi relasional, modul analitik ML berbasis Python FastAPI, dan presentation client interaktif.

```mermaid
flowchart TD
    subgraph CLIENT ["🖥️ Client Layer (React 19 + Vite + TailwindCSS v4)"]
        A1["👤 Citizen Portal\n(Interactive Map, Laporan & Mine)"]
        A2["🛡️ Admin Dashboard\n(Verifikasi, Analitik, RBAC, Kategori)"]
        A3["👷 Officer Portal\n(Field Task, Photo Evidence, ETA)"]
        A4["🌍 Landing Page\n(3D Globe, DBSCAN Viz, Dispatch Sim)"]
    end

    subgraph GATEWAY ["⚙️ API & Business Logic (Node.js + Express + TypeScript)"]
        B1["JWT Auth & RBAC Guard"]
        B2["Spatial Engine\n(50m Deduplication ST_DWithin)"]
        B3["State Machine Manager\n(Threshold & Audit Trail)"]
        B4["RESTful Controllers & Zod Validation"]
        B5["pythonService.ts\n(HTTP Proxy → FastAPI)"]
    end

    subgraph DATA ["🗄️ Persistence & Spatial Layer (PostgreSQL 16 + PostGIS via Supabase)"]
        C1[("PostgreSQL Database")]
        C2["GiST Spatial Index\n(Index on location Point)"]
        C3["Relational Tables\n& Status Audit History"]
        C4["analytics_results\n(JSONB Hotspot Store)"]
    end

    subgraph AI ["🐍 Python AI Microservice (FastAPI port 8000)"]
        D1["DBSCAN Clustering\n(sklearn + Convex Hull)"]
        D2["RandomForest Risk Predictor\n(100 trees)"]
        D3["TSP Route Optimizer\n(Nearest-Neighbour + 2-Opt)"]
        D4["NLP Report Classifier\n(keyword weights + spam)"]
        D5["Gaussian KDE Heatmap\n(scipy.stats)"]
        D6["Batch Scheduler\n(threading, 3600s)"]
    end

    A1 <-->|"REST API / Bearer Token"| B1
    A2 <-->|"REST API / Bearer Token"| B1
    A3 <-->|"REST API / Bearer Token"| B1
    A4 <-->|"Public REST"| B4

    B1 --> B4
    B4 --> B2
    B4 --> B3
    B4 --> B5
    B2 <-->|"Spatial SQL"| C2
    B3 <-->|"Transactional ACID"| C1
    B5 <-->|"HTTP/JSON"| D1
    B5 <-->|"HTTP/JSON"| D2
    B5 <-->|"HTTP/JSON"| D3
    B5 <-->|"HTTP/JSON"| D4
    B5 <-->|"HTTP/JSON"| D5

    C1 -.->|"Batch Extraction"| D1
    D1 --> C4
    D6 -.->|"Auto-trigger"| D1
    B4 <-->|"Read Insights"| C4
```

---

## 🗺️ Alur Kerja Sistem (State Machine Flowchart)

Setiap permasalahan kota dijamin integritasnya melalui siklus hidup laporan (*State Machine*) yang ketat untuk mencegah spam, laporan fiktif, serta penugasan ganda:

```mermaid
stateDiagram-v2
    [*] --> Pending: Warga submit laporan (Auto Spatial Check 50m)
    
    state "Deduplikasi Spasial 50m" as Dedup
    Pending --> Dedup: Cek laporan sekitar (ST_DWithin)
    Dedup --> Pending: Belum ada laporan (Laporan Baru Dibuat)
    Dedup --> [*]: Ada laporan sejenis <= 50m (Digabung jadi +1 Konfirmasi)

    Pending --> Under_Review: Suara konfirmasi warga mencapai >= 5 (Threshold)
    Pending --> Verified: Emergency Override oleh Super Admin (Bypass)

    Under_Review --> Verified: Admin menyetujui laporan & menugaskan Officer
    Under_Review --> Rejected: Admin menolak laporan (Wajib isi alasan penolakan)

    Verified --> In_Progress: Petugas lapangan menekan 'Mulai Kerjakan'
    
    In_Progress --> Resolved: Petugas mengunggah foto bukti penyelesaian & catatan penanganan
    
    Resolved --> [*]: Laporan selesai & terarsip di riwayat spasial
    Rejected --> [*]: Laporan ditutup dengan transparansi alasan ke pelapor
```

---

## 🗄️ Desain Basis Data & Skema Spasial (ERD)

Database dirancang dengan standar relasional tinggi berbekal ekstensi **PostGIS** untuk kalkulasi geodesik koordinat bumi (*WGS84 - EPSG:4326*).

```mermaid
erDiagram
    USERS ||--o{ REPORTS : "melaporkan"
    USERS ||--o{ CONFIRMATIONS : "mengonfirmasi"
    USERS ||--o{ REPORT_STATUS_HISTORY : "mengubah status"
    CATEGORIES ||--o{ REPORTS : "mengelompokkan"
    REPORTS ||--o{ CONFIRMATIONS : "menerima konfirmasi"
    REPORTS ||--o{ REPORT_STATUS_HISTORY : "memiliki riwayat"
    REPORTS ||--o{ REPORT_PHOTOS : "menyimpan foto"

    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        user_role role "citizen | officer | admin"
        timestamp created_at
    }

    CATEGORIES {
        uuid id PK
        string name UK
        int priority_weight "1 - 10"
        timestamp created_at
    }

    REPORTS {
        uuid id PK
        uuid reporter_id FK
        uuid category_id FK
        uuid assigned_officer_id FK "nullable"
        string title
        text description
        geometry location "Point, 4326 (GiST Indexed)"
        report_status status "pending | under_review | verified | in_progress | resolved | rejected"
        float priority_score
        int confirmation_count
        uuid merged_into_report_id FK "nullable"
        timestamp created_at
        timestamp updated_at
    }

    CONFIRMATIONS {
        uuid id PK
        uuid report_id FK
        uuid user_id FK
        confirmation_type type "confirm | deny"
        timestamp created_at
    }

    REPORT_STATUS_HISTORY {
        uuid id PK
        uuid report_id FK
        report_status status
        uuid changed_by FK
        text notes
        timestamp changed_at
    }

    REPORT_PHOTOS {
        uuid id PK
        uuid report_id FK
        string photo_url
        timestamp created_at
    }

    ANALYTICS_RESULTS {
        uuid id PK
        string analysis_type
        jsonb value_json
        timestamp generated_at
    }
```

---

## ✨ Fitur Utama & Kapabilitas Sistem

### 1. 🌍 Immersive Landing Page (scroll-craft Framework)
- **3D Rotating Globe** — Three.js WebGL bola bumi dengan animasi DBSCAN cluster real-time di seluruh Nusantara
- **Dimensional Layered Hero** — Latar luar angkasa, atmosfer neon, tipografi glassmorphic berlapis secara independen
- **Pressure Gauge™ Signature Move** — SVG arc gauge memonitor *"Beban Kota"* yang berubah seiring scroll & interaksi
- **Live Incident Feed Sidebar** — Terminal log streaming laporan masuk otomatis tiap 2.4 detik
- **Officer GPS Dispatch Simulation** — Simulasi rute petugas di Leaflet map dengan ETA countdown
- **PostGIS Deduplication Playground** — Simulator interaktif `ST_DWithin` 50m langsung di browser
- **Terminal CTA** — Emulator zsh terminal untuk geocoding instan dan navigasi portal

### 2. 🗺️ Portal Warga (Citizen GIS Experience)
- **Peta Interaktif 2D & 3D Globe** — Leaflet 2D + Three.js Globe dengan sinkronisasi kamera bidireksional
- **Horizon Occlusion Culling** — Pin laporan hanya muncul saat daratan menghadap pengguna di globe 3D
- **Smart Spatial Deduplication (50m)** — `ST_DWithin` PostGIS, suara digabung otomatis sebagai upvote
- **Komunitas Konfirmasi / Deny** — Validasi silang voting consensus antar warga
- **Sidebar Collapsible** — Drawer panel hide/show dengan animasi 300ms
- **Audit Trail Transparan** — Timeline riwayat status: siapa, kapan, dan mengapa berubah

### 3. 🛡️ Dashboard Komando Admin
- **Tab Verifikasi** — Antrean laporan, preview foto, penugasan officer langsung, Emergency Override bypass
- **Tab Analitik** — Recharts: tren 12 bulan, distribusi kategori, progress bar status, avg. waktu penanganan
- **Tab Manajemen Pengguna** — RBAC instan: citizen → officer → admin
- **Tab Kategori** — CRUD master data infrastruktur + bobot prioritas 1–10

### 4. 👷 Portal Petugas Lapangan
- **Filter Tugas Khusus** — Hanya laporan yang ditugaskan ke officer bersangkutan
- **Status Workflow** — Verified → In Progress → Resolved dengan form bukti lapangan
- **Upload Foto Bukti** — Live image preview sebelum submit

### 5. 💬 Diskusi Komunitas
- **Comment Thread per Laporan** — Diskusi publik warga dan petugas di setiap tiket masalah

### 6. 🔔 Notifikasi Real-Time
- **Notification Bell** — Dropdown notifikasi dark glassmorphic dengan badge unread glow neon

---

## 🧠 Python Geospatial AI & ML Analytics Suite

Suite Python berdiri sebagai **microservice mandiri** (FastAPI port 8000) yang dipanggil Node.js backend via HTTP proxy (`pythonService.ts`). Semua modul diuji dengan **7 unit tests** — lulus 100%.

### Modul ML

| Modul | Algoritma | Output |
|-------|-----------|--------|
| `clustering.py` | DBSCAN (`eps=0.05°`, Haversine) + Convex Hull | Hotspot klaster + batas wilayah poligon |
| `risk_predictor.py` | `RandomForestRegressor` (100 trees) | Skor risiko 0–1, level, rekomendasi tindakan |
| `route_optimizer.py` | Nearest-Neighbour + 2-Opt TSP | Itinerary rute optimal petugas + ETA per leg |
| `report_classifier.py` | Weighted Keyword NLP | Urgency level, credibility score, spam flag |
| `heatmap.py` | Gaussian KDE (`scipy.stats`) | Grid intensitas spasial 0–1 |
| `api_server.py` | FastAPI + Uvicorn | REST microservice semua modul di atas |
| `scheduler.py` | `threading.Thread` (3600s interval) | Batch auto-clustering ke database |
| `db.py` | psycopg2 + PostGIS | Koneksi Supabase, baca laporan, simpan hasil |

### REST API Endpoints — Python FastAPI (Port 8000)

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| `GET` | `/health` | Liveness check microservice |
| `POST` | `/api/v1/cluster` | Jalankan DBSCAN spatial clustering |
| `POST` | `/api/v1/predict-risk` | Prediksi skor risiko koordinat |
| `POST` | `/api/v1/optimize-route` | Hitung rute optimal petugas (TSP) |
| `POST` | `/api/v1/classify-report` | Klasifikasi urgensi & spam laporan |
| `GET` | `/api/v1/heatmap` | Fetch KDE heatmap grid |

### Proxy Routes — Node.js Backend

| Route | Akses |
|-------|-------|
| `GET /api/analytics/ai/health` | Admin |
| `POST /api/analytics/ai/cluster` | Admin |
| `POST /api/analytics/ai/predict-risk` | Admin, Officer |
| `POST /api/analytics/ai/optimize-route` | Admin, Officer |
| `POST /api/analytics/ai/classify-report` | Admin, Officer, Citizen |
| `GET /api/analytics/ai/heatmap` | Admin, Officer |

---

---

## 🖥️ Showcase Antarmuka & Pengalaman Pengguna (UI/UX)

UrbanPulse dirancang dengan standar antarmuka modern yang memadukan estetika futuristik dan kemudahan operasional:

| Halaman | Fitur Visual Utama |
| :--- | :--- |
| **Authentication Screen** | Desain split-screen imersif dengan kanvas 3D Globe yang berputar 60fps, partikel ambient kosmis, aurora gradients, dan form Masuk / Daftar mandiri. |
| **Citizen GIS Map** | Navigasi peta Leaflet bebas hambatan, crosshair pin-picker cursor, collapsible sidebar 300ms, serta kartu laporan bergaya modern card. |
| **Admin Analytics Center** | Visualisasi data interaktif menggunakan Recharts dengan palet warna kontras tinggi yang informatif. |
| **Field Officer Console** | Tata letak kartu tugas adaptif dengan indikator skor prioritas tinggi dan preview foto sebelum submit. |

---

## 🛠️ Tech Stack & Ekosistem Teknologi

```
╔══════════════════════╦══════════════════════╦══════════════════════════════╗
║   Frontend Layer     ║  Backend & Security  ║  Data Science & Database     ║
╠══════════════════════╬══════════════════════╬══════════════════════════════╣
║ React 19             ║ Node.js 20.x         ║ PostgreSQL 16                ║
║ TypeScript 5.x       ║ Express.js           ║ PostGIS Extension            ║
║ Vite 8               ║ TypeScript           ║ Supabase Cloud (PaaS)        ║
║ Tailwind CSS v4      ║ JWT + Bcrypt         ║ GiST Spatial Indexes         ║
║ React Leaflet        ║ Zod Validation       ║ Python 3.13                  ║
║ Three.js / Globe.gl  ║ CORS + Dotenv        ║ FastAPI + Uvicorn            ║
║ Recharts             ║ GiST Spatial SQL     ║ Scikit-learn (DBSCAN, RF)    ║
║ Lucide Icons         ║ pythonService.ts     ║ NumPy / Pandas / SciPy       ║
║ CSS 3D Transforms    ║ Role-Based Auth      ║ Psycopg2 / Shapely           ║
║ IntersectionObserver ║ Express Router       ║ Gaussian KDE / Haversine     ║
╚══════════════════════╩══════════════════════╩══════════════════════════════╝
```

---

## 🚀 Panduan Instalasi & Menjalankan Sistem

### Prasyarat

- **Node.js** >= 20.x
- **Python** >= 3.10 (direkomendasikan 3.13)
- **pip** >= 23.x
- **Koneksi Internet** — untuk akses cloud database PostgreSQL + PostGIS (Supabase)

---

### 1. Backend API (Node.js + Express)

```bash
cd backend

# Install dependensi
npm install

# Jalankan migrasi skema PostGIS (1x di awal)
npm run migrate

# Seed master data (kategori + akun demo)
npm run seed

# Development server (port 5000)
npm run dev
```

> Backend berjalan di: `http://localhost:5000`

---

### 2. Frontend Web GIS (React + Vite)

```bash
cd frontend

# Install dependensi
npm install

# Development server (port 3000)
npm run dev
```

> Buka browser: **`http://localhost:3000`**

---

### 3. Python AI Microservice (FastAPI)

```bash
cd analytics

# Install dependensi Python
pip install -r requirements.txt

# Jalankan FastAPI microservice (port 8000)
python src/main.py --action server

# Atau: clustering manual sekali jalan ke database
python src/main.py --action cluster

# Atau: scheduler otomatis (clustering tiap jam)
python src/main.py --action schedule
```

> Microservice berjalan di: `http://localhost:8000`  
> Swagger UI docs: `http://localhost:8000/docs`

---

### 4. Menjalankan Unit Tests Python

```bash
# Dari root project
python analytics/src/test_ai_modules.py
# Expected output: .......  Ran 7 tests in 0.089s  OK
```

---

## 🔑 Kredensial Pengujian (Demo Accounts)

> **Password semua akun**: `Password123!`

| Role | Email | Hak Akses |
|:-----|:------|:----------|
| 🛡️ **Super Admin** | `admin@urbanpulse.id` | Verifikasi, analitik, manajemen akun, CRUD kategori |
| 👷 **Field Officer** | `officer@urbanpulse.id` | Tugas lapangan, update status, upload bukti selesai |
| 👤 **Citizen 1** | `citizen@urbanpulse.id` | Pelaporan peta, konfirmasi upvote, riwayat laporan |
| 👤 **Citizen 2** | `citizen2@urbanpulse.id` | Validasi komunitas silang (threshold 5 konfirmasi) |

> Bisa juga daftar akun baru langsung via tombol **"Daftar"** di halaman utama.

---

## 📁 Struktur Proyek

```
UrbanPulse/
├── frontend/                     # React 19 + Vite + TailwindCSS v4
│   └── src/
│       ├── components/           # Komponen reusable
│       │   ├── landing/          # Landing page (3D Globe, Dispatch Sim, dll.)
│       │   ├── GlobeMap.tsx      # Three.js Globe interaktif
│       │   ├── InteractiveMap.tsx# Leaflet 2D peta
│       │   ├── NotificationBell.tsx
│       │   └── AboutModal.tsx
│       └── pages/
│           ├── LandingPage.tsx   # Immersive landing page
│           ├── LoginView.tsx     # 3D flip card login/register
│           ├── CitizenView.tsx   # Portal warga (GIS map + sidebar)
│           ├── AdminView.tsx     # Dashboard admin
│           └── OfficerView.tsx   # Portal petugas lapangan
│
├── backend/                      # Node.js + Express + TypeScript
│   └── src/
│       ├── controllers/          # Logic handler per resource
│       ├── routes/api.ts         # Express router (semua routes)
│       ├── services/
│       │   └── pythonService.ts  # HTTP client → FastAPI
│       ├── middleware/auth.ts    # JWT & RBAC guard
│       └── db/                   # Pool koneksi & migrasi SQL
│
├── analytics/                    # Python Geospatial AI Suite
│   ├── src/
│   │   ├── api_server.py         # FastAPI microservice (port 8000)
│   │   ├── clustering.py         # DBSCAN + Convex Hull
│   │   ├── risk_predictor.py     # RandomForest risk model
│   │   ├── route_optimizer.py    # TSP 2-Opt route optimizer
│   │   ├── report_classifier.py  # NLP classifier & spam detect
│   │   ├── heatmap.py            # Gaussian KDE heatmap
│   │   ├── scheduler.py          # Background batch scheduler
│   │   ├── db.py                 # psycopg2 Supabase connector
│   │   ├── config.py             # Centralized config & constants
│   │   └── main.py               # CLI entrypoint
│   ├── tests/
│   │   └── test_ai_modules.py    # 7 unit tests (offline)
│   └── requirements.txt
│
└── README.md
```

---

## 🛣️ Roadmap & Fitur yang Perlu Dikembangkan

Daftar pengembangan lanjutan yang **belum diimplementasikan** — rekomendasi untuk tim berikutnya:

### 🔴 Prioritas Tinggi

| # | Fitur | Keterangan Teknis |
|---|-------|-------------------|
| 1 | **Push Notification Real-Time** | WebSocket (`socket.io`) atau SSE agar status laporan update instan tanpa refresh |
| 2 | **Upload Foto via Cloud Storage** | Integrasi Supabase Storage / Cloudinary — saat ini hanya URL string |
| 3 | **Geocoding / Reverse Geocoding** | Nominatim / Google Maps API untuk search alamat → koordinat otomatis |
| 4 | **Email Notification Service** | Nodemailer / Resend / SendGrid — email otomatis saat status laporan berubah |
| 5 | **Mobile Responsive Penuh** | Optimasi peta, sidebar, dan modal untuk layar smartphone (partial saat ini) |

### 🟡 Prioritas Menengah (Analytics & AI)

| # | Fitur | Keterangan Teknis |
|---|-------|-------------------|
| 6 | **Dashboard AI di Frontend** | Halaman admin menampilkan visual DBSCAN cluster, risk heatmap, route optimizer (endpoint `/analytics/ai/*` sudah tersedia) |
| 7 | **Training dari Data Riil** | Ganti domain-warmup RandomForest dengan training aktual dari database (min. ~100 laporan) |
| 8 | **Prediksi Waktu Penyelesaian** | ML model: estimasi hari penyelesaian berdasarkan kategori, lokasi & beban officer |
| 9 | **NLP Transformer (IndoBERT)** | Upgrade `report_classifier.py` ke BERT untuk akurasi klasifikasi bahasa Indonesia lebih tinggi |
| 10 | **Anomaly Detection** | Deteksi spam/bot otomatis dengan Isolation Forest atau LSTM pattern |

### 🟢 Prioritas Rendah (UX, Scale & Infra)

| # | Fitur | Keterangan Teknis |
|---|-------|-------------------|
| 11 | **Progressive Web App (PWA)** | Service Worker + manifest untuk install di homescreen dan offline mode |
| 12 | **Laporan via WhatsApp Bot** | Twilio / WhatsApp Business API agar warga bisa lapor via chat |
| 13 | **Multi-Kota / Multi-Tenant** | Tenant isolation agar platform bisa dipakai banyak kota/dinas sekaligus |
| 14 | **Rate Limiting & DDoS Protection** | `express-rate-limit` + Cloudflare WAF untuk keamanan endpoint publik |
| 15 | **Caching Layer (Redis)** | Cache endpoint analytics & hotspot — target respons < 50ms |
| 16 | **CI/CD Pipeline** | GitHub Actions: auto-build, auto-test, auto-deploy ke VPS/cloud setiap push ke `main` |
| 17 | **Export Laporan PDF / Excel** | Admin bisa export data ke format laporan dinas resmi |
| 18 | **Role: Supervisor** | Level akses antara Officer dan Admin untuk koordinator lapangan |
| 19 | **Integrasi OpenStreetMap Contributions** | Laporan terverifikasi otomatis berkontribusi ke data jalan/fasilitas OSM |
| 20 | **Gamifikasi Warga** | Poin & badge untuk warga yang aktif melaporkan dan mengkonfirmasi |

---

## 👥 Tim Pengembang

Platform **UrbanPulse** dikembangkan oleh tim kolaborasi multidisiplin [YogUNI](https://github.com/YogUNI):

<table>
  <tr>
    <td align="center" width="220">
      <b>Yoga Gusti Rachmadi</b><br/>
      <sub>🏗️ Lead Backend &amp; Spatial GIS Architect</sub><br/>
      <sub>Node.js · Express · PostGIS · System Design</sub>
    </td>
    <td align="center" width="220">
      <b>Faiz Muhammad Ridho</b><br/>
      <sub>🗄️ Lead Database Admin &amp; PostGIS Specialist</sub><br/>
      <sub>PostgreSQL · Supabase · SQL Optimization</sub>
    </td>
    <td align="center" width="220">
      <b>Mahardika Putra</b><br/>
      <sub>🎨 Lead UI/UX Designer &amp; Frontend Engineer</sub><br/>
      <sub>React · Three.js · Tailwind · Scroll Animations</sub>
    </td>
    <td align="center" width="220">
      <b>Ridho Putra Aulia</b><br/>
      <sub>🧠 ML Engineer &amp; Python Geospatial Analyst</sub><br/>
      <sub>Python · Scikit-learn · FastAPI · Spatial Analytics</sub>
    </td>
  </tr>
</table>

---

<p align="center">
  <sub>Urban Problem Mapping Platform &copy; 2026 — UrbanPulse Team · YogUNI Collaboration</sub><br/>
  <sub>Built with ❤️ by Yoga Gusti Rachmadi · Faiz Muhammad Ridho · Mahardika Putra · Ridho Putra Aulia</sub>
</p>


