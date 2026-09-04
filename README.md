# <p align="center"><img src="frontend/public/logo.png" width="85" alt="UrbanPulse Logo" /><br><b>UrbanPulse</b><br><sub>Spatial Intelligence & Participatory Urban Problem Mapping Platform</sub></p>

<p align="center">
  <a href="#-fitur-utama--kapabilitas-sistem"><img src="https://img.shields.io/badge/Status-Production%20Ready-emerald?style=for-the-badge&logo=vercel" alt="Status" /></a>
  <a href="#-arsitektur-sistem--integrasi-end-to-end"><img src="https://img.shields.io/badge/Stack-PostGIS%20%7C%20Express%20%7C%20React%20%7C%20Python-blue?style=for-the-badge" alt="Stack" /></a>
  <a href="#-kontribusi--tim-pengembang"><img src="https://img.shields.io/badge/Team-YogUNI%20Collaboration-purple?style=for-the-badge" alt="Team" /></a>
  <a href="https://github.com/YogUNI/UrbanPulse"><img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="Repo" /></a>
</p>

<p align="center">
  <b>UrbanPulse</b> adalah ekosistem <i>Web Geographic Information System (GIS)</i> modern berskala enterprise yang mengintegrasikan pelaporan masyarakat berbasis spasial presisi, validasi konsensus komunitas otomatis, panel komando verifikasi administratif, orkestrasi penanganan lapangan teknis, serta analitik klaster hotspot spasial bertenaga Machine Learning (DBSCAN).
</p>

---

## 🌟 Daftar Isi
- [🌐 Arsitektur Sistem & Integrasi End-to-End](#-arsitektur-sistem--integrasi-end-to-end)
- [🗺️ Alur Kerja Sistem (State Machine Flowchart)](#️-alur-kerja-sistem-state-machine-flowchart)
- [🗄️ Desain Basis Data & Skema Spasial (ERD)](#️-desain-basis-data--skema-spasial-erd)
- [✨ Fitur Utama & Kapabilitas Sistem](#-fitur-utama--kapabilitas-sistem)
- [🖥️ Showcase Antarmuka & Pengalaman Pengguna (UI/UX)](#️-showcase-antarmuka--pengalaman-pengguna-uiux)
- [🛠️ Tech Stack & Ekosistem Teknologi](#️-tech-stack--ekosistem-teknologi)
- [🚀 Panduan Instalasi & Menjalankan Sistem](#-panduan-instalasi--menjalankan-sistem)
- [🔑 Kredensial Pengujian (Demo Accounts)](#-kredensial-pengujian-demo-accounts)
- [👥 Kontribusi & Tim Pengembang](#-kontribusi--tim-pengembang)

---

## 🌐 Arsitektur Sistem & Integrasi End-to-End

UrbanPulse dibangun dengan pola arsitektur **Clean Decoupled Multi-tier** yang memisahkan beban kerja komputasi spasial, API gateway transaksi relasional, modul analitik batch data science, dan presentation client interaktif.

```mermaid
flowchart TD
    subgraph CLIENT ["🖥️ Client Layer (Frontend - React 19 + Vite)"]
        A1["👤 Citizen Portal\n(Interactive Map, Report & Mine)"]
        A2["🛡️ Admin Dashboard\n(Verification, Analytics, RBAC)"]
        A3["👷 Officer Portal\n(Field Task & Photo Evidence)"]
    end

    subgraph GATEWAY ["⚙️ API & Business Logic Layer (Node.js + Express + TS)"]
        B1["JWT Auth & RBAC Guard"]
        B2["Spatial Engine\n(50m Deduplication ST_DWithin)"]
        B3["State Machine Manager\n(Threshold & Audit Trail)"]
        B4["RESTful Controllers & Validations (Zod)"]
    end

    subgraph DATA ["🗄️ Persistence & Spatial Layer (PostgreSQL + PostGIS via Supabase)"]
        C1[("PostgreSQL Database")]
        C2["GiST Spatial Index (Index on location Point)"]
        C3["Relational Tables & Status Audit History"]
    end

    subgraph AI ["🐍 Data Science & Analytics Layer (Python)"]
        D1["Data Extractor (psycopg2)"]
        D2["DBSCAN Spatial Clustering (Haversine Metric)"]
        D3["Hotspot Persistence (JSONB analytics_results)"]
    end

    A1 <-->|"REST API / Bearer Token"| B1
    A2 <-->|"REST API / Bearer Token"| B1
    A3 <-->|"REST API / Bearer Token"| B1
    
    B1 --> B4
    B4 --> B2
    B4 --> B3
    B2 <-->|"Spatial SQL Queries"| C2
    B3 <-->|"Transactional ACID"| C1
    
    C1 -.->|"Batch Spatial Extraction"| D1
    D1 --> D2
    D2 --> D3
    D3 -.->|"Upsert Hotspot Clusters"| C3
    B4 <-->|"Read Insights"| C3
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

### 1. 🌍 Portal Warga (Citizen GIS Experience)
* **Peta Vektor Interaktif**: Visualisasi sebaran masalah kota dengan warna status adaptif berbasis OpenStreetMap.
* **Pin Picker Presisi**: Tandai titik lokasi masalah dengan interaksi klik langsung di peta dilengkapi indikator radius buffer 50 meter.
* **Smart Spatial Deduplication (50m)**: Otomatis mendeteksi jika sudah ada laporan sejenis dalam radius 50m sehingga suara digabung menjadi upvote (*anti-duplikasi*).
* **Sidebar Fleksibel (Collapsible)**: Drawer panel yang dapat disembunyikan/dimaksimalkan untuk kenyamanan navigasi peta penuh.
* **Tab Laporan Saya**: Manajemen mandiri untuk melihat riwayat laporan pribadi serta opsi edit/hapus selama status masih `pending`.
* **Audit Trail Transparan**: Linimasa riwayat status yang menampilkan siapa dan kapan laporan diproses secara terbuka.

### 2. 🛡️ Dashboard Komando Admin (Administrative & Analytics Hub)
* **4-Tab Navigation System**:
  * **Tab Verifikasi**: Antrean verifikasi terintegrasi, visualisasi foto bukti pelapor, penugasan langsung ke akun petugas (*officer assignment*), dan tombol Emergency Override.
  * **Tab Analitik**: Grafik batang tren bulanan 12 bulan terakhir, donat distribusi per kategori, progress bar status, dan waktu rata-rata penanganan.
  * **Tab Manajemen Pengguna**: Kontrol hak akses berbasis role (RBAC) instan antar akun (*citizen / officer / admin*).
  * **Tab Manajemen Kategori**: CRUD master data jenis infrastruktur beserta pembobotan prioritas (1 - 10).
* **Modal Dialog Interaktif**: Konfirmasi aksi berbahaya dan input alasan penolakan tanpa dialog native browser.

### 3. 👷 Portal Petugas Lapangan (Field Officer Portal)
* **Penyaringan Tugas Khusus**: Petugas hanya melihat laporan yang secara resmi ditugaskan ke ID dirinya.
* **Filter Status Lapangan**: Tab pembagi antara tugas aktif (*Verified & In Progress*) dan arsip pekerjaan selesai (*Resolved*).
* **Pelaporan Hasil Lapangan**: Form penyelesaian terverifikasi yang mewajibkan input deskripsi penanganan serta tautan foto bukti perbaikan dengan *live image preview*.

### 4. 🧠 Python Geospatial Intelligence (DBSCAN Clustering)
* Algoritma unsupervised clustering berbasis densitas (*Density-Based Spatial Clustering of Applications with Noise*) dengan metrik geodesik Haversine.
* Mengidentifikasi konsentrasi titik rawan (*hotspots*) secara otomatis untuk mendukung pengambilan kebijakan preventif dinas terkait.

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

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                               URBANPULSE                                │
├───────────────────┬─────────────────────┬───────────────────────────────┤
│ Frontend Stack    │ Backend & Security  │ Data Science & Database       │
├───────────────────┼─────────────────────┼───────────────────────────────┤
│ • React 19        │ • Node.js           │ • PostgreSQL 16               │
│ • TypeScript      │ • Express.js        │ • PostGIS Extension           │
│ • Vite 8          │ • TypeScript        │ • Supabase Cloud Database     │
│ • Tailwind CSS v4 │ • JWT & Bcrypt      │ • Python 3.11                 │
│ • React Leaflet   │ • GiST Spatial SQL  │ • Scikit-learn (DBSCAN)       │
│ • Recharts        │ • Zod Validation    │ • NumPy / Pandas / Psycopg2   │
│ • Lucide Icons    │ • CORS & Dotenv     │ • Spatial Haversine Metric    │
└───────────────────┴─────────────────────┴───────────────────────────────┘
```

---

## 🚀 Panduan Instalasi & Menjalankan Sistem

### Prasyarat:
* **Node.js**: Versi `>= 20.x`
* **Python**: Versi `>= 3.10` (untuk modul analytics)
* **Koneksi Internet**: Untuk akses ke cloud database PostgreSQL + PostGIS (Supabase)

---

### 1. Menjalankan Backend API

```bash
# Pindah ke direktori backend
cd backend

# Instal dependensi
npm install

# Jalankan migrasi skema PostGIS ke database (cukup 1x di awal)
npm run migrate

# Masukkan master data kategori dan akun pengujian
npm run seed

# Jalankan server backend (port 5000)
npm run dev
```

Server backend akan berjalan aktif di: `http://localhost:5000`

---

### 2. Menjalankan Frontend Web GIS

Buka jendela terminal baru:

```bash
# Pindah ke direktori frontend
cd frontend

# Instal dependensi
npm install

# Jalankan development server frontend (port 3000)
npm run dev
```

Buka peramban (browser) dan akses: **`http://localhost:3000`**

---

### 3. Menjalankan Batch Clustering Spasial (Python)

Buka jendela terminal baru:

```bash
# Pindah ke direktori analytics
cd analytics

# Pasang dependensi python
pip install -r requirements.txt

# Eksekusi kalkulasi klaster DBSCAN
python src/cluster_hotspots.py
```

---

## 🔑 Kredensial Pengujian (Demo Accounts)

Semua akun pengujian di bawah menggunakan kata sandi yang sama:
> **Password**: `Password123!`

| Role Pengguna | Alamat Email | Hak Akses & Fokus Pengujian |
| :--- | :--- | :--- |
| 🛡️ **Super Admin** | `admin@urbanpulse.id` | Verifikasi laporan, analitik spasial, manajemen akun, CRUD kategori. |
| 👷‍♂️ **Field Officer** | `officer@urbanpulse.id` | Penanganan tugas lapangan, update status pengerjaan, upload bukti selesai. |
| 👤 **Citizen (Warga 1)** | `citizen@urbanpulse.id` | Pelaporan masalah di peta, konfirmasi upvote, tab riwayat laporan. |
| 👤 **Citizen (Warga 2)** | `citizen2@urbanpulse.id` | Pengujian validasi komunitas silang (mencapai threshold 5 konfirmasi). |

*(Anda juga dapat membuat akun warga baru secara langsung melalui tombol **"Daftar"** di halaman awal).*

---

## 👥 Kontribusi & Tim Pengembang

Platform **UrbanPulse** dikembangkan secara terpadu oleh kolaborasi tim multidisiplin:

* **Yoga Pratama** — *Lead Backend & Spatial GIS Architect*
* **Pais (Faiz)** — *Lead Database Administrator & PostGIS Specialist*
* **Mahardika** — *Lead UI/UX Designer & Frontend Web Engineer*
* **Ridho** — *Machine Learning & Python Geospatial Analyst*

---

<p align="center">
  <sub>Urban Problem Mapping Platform &copy; 2026 UrbanPulse Team. Dilindungi di bawah lisensi institusi dan komunitas pengembang.</sub>
</p>
