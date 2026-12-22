# Product Requirements Document (PRD)
## Geopolitical News & Sentiment Monitoring Agent

**Versi:** 1.1 (Disetujui — Fokus Lokal, Custom LLM Endpoint, & Spatial Intelligence UI)  
**Target Domain:** Hubungan Internasional (HI), Analisis Risiko Geopolitik, & AI Agent Monitoring  
**Tech Stack:** Next.js (App Router), Tailwind CSS, GSAP, Lucide Icons, PostgreSQL (Lokal), Prisma ORM, & Custom OpenAI-Compatible LLM Endpoint

---

## 1. Latar Belakang & Tujuan Proyek

Sebagai seorang analis/lulusan Hubungan Internasional, memantau dinamika global (konflik regional, perjanjian dagang, sanksi ekonomi, diplomasi bilateral/multilateral) membutuhkan pembacaan berita dari berbagai sumber secara terus-menerus.

Aplikasi **Geopolitical News & Sentiment Monitoring Agent** bertujuan untuk:
1. **Mengotomasi pengumpulan berita** geopolitik dari sumber-sumber tepercaya (RSS Feed media internasional / News API).
2. **Menganalisis berita secara cerdas menggunakan AI Agent** untuk menghasilkan ringkasan eksekutif, skor sentimen, tingkat risiko eskalasi (*geopolitical risk level*), serta mengekstrak aktor negara/non-negara yang terlibat.
3. **Menyajikan visualisasi dan dashboard pemantauan** yang terstruktur agar tren sentimen dan isu prioritas mudah dipantau.
4. **Menjadi sarana belajar Database Relasional (RDBMS)** secara nyata melalui perancangan skema yang ternormalisasi (relasi `1:N`, `M:N`, *indexing*, *constraints*, dan tipe data `JSONB`).

---

## 2. Rekomendasi Database (Khusus untuk Belajar & Skalabilitas)

Karena salah satu fokus utama proyek ini adalah **belajar mendalam tentang database**, berikut rekomendasi terbaiknya:

### Pilihan Utama: **PostgreSQL + Prisma ORM**
Mengapa PostgreSQL paling tepat dibanding pilihan lain (seperti MongoDB atau SQLite)?
1. **Standar Industri untuk Konsep Database Relasional:** Kamu akan mempraktikkan langsung konsep inti database seperti *Primary Key*, *Foreign Key*, *Normalization*, *One-to-Many (1:N)*, *Many-to-Many (M:N) Junction Table*, *Unique Constraints*, dan *Indexing*.
2. **Tipe Data Modern (`JSONB` & `ENUM`):** Kamu bisa menggabungkan struktur tabel relasional yang ketat dengan fleksibilitas `JSONB` untuk menyimpan respons mentah dari AI Agent.
3. **Siap untuk Pengembangan AI Masa Depan (`pgvector`):** Jika nanti ingin menambah fitur pencarian semantik atau *RAG (Retrieval-Augmented Generation)* untuk bertanya ke arsip berita, PostgreSQL punya ekstensi `pgvector` tanpa perlu pindah database.
4. **Prisma ORM sebagai Jembatan Belajar:** Prisma membantu mendefinisikan skema secara bersih (`schema.prisma`), menjalankan *database migration* secara aman, dan menyediakan **Prisma Studio** (GUI untuk melihat isi tabel dan relasinya). Di saat yang sama, kamu tetap bisa menjalankan *raw SQL query* untuk melatih kemampuan SQL-mu.
5. **100% Lokal untuk Belajar Tanpa Risiko:** Database berjalan sepenuhnya di mesin lokal (PostgreSQL lokal / `prisma dev` local Postgres), sehingga bebas bereksperimen dengan migrasi, query SQL, *seeding*, dan reset data tanpa biaya cloud.

### Konfigurasi AI / LLM (Custom Endpoint Support)
Modul AI Agent dirancang menggunakan standar **OpenAI-Compatible Chat Completions API** sehingga sepenuhnya fleksibel untuk custom endpoint melalui environment variable:
- `LLM_BASE_URL` (contoh: `http://localhost:11434/v1` untuk Ollama, `http://localhost:1234/v1` untuk LM Studio, OpenRouter, LiteLLM, atau proxy custom milik sendiri)
- `LLM_API_KEY` (opsional untuk model lokal seperti Ollama)
- `LLM_MODEL` (contoh: `llama3.1`, `qwen2.5`, `gpt-4o-mini`, `gemini-2.5-flash`, dll.)

### Arah Desain UI/UX (Anti-Slop + Antigravity Spatial Intelligence)
- **Archetype:** *Technical Dense Terminal* (monochrome obsidian surfaces `#0c0d0e`, `#141618`, hairline borders `#24282c`, semantic Emerald `#10b981` / Amber `#f59e0b` / Crimson `#ef4444`).
- **Anti-Slop Discipline:** Zero AI purple blobs, zero raw emojis sebagai ikon (menggunakan Lucide SVG 1.5px stroke), *tabular monospace numbers* (`JetBrains Mono`), hierarki fokus *1-to-3*, Page-Level Control Bar terpadu, dan *8-State Interactive Feedback*.
- **Antigravity Spatial Craft:** *Glassmorphic* elevated panels (`backdrop-filter: blur(12px)`), *Z-axis* spatial layering halus, dan animasi masuk bertahap (*staggered entrance*) berbasis GSAP dengan dukungan penuh `prefers-reduced-motion: reduce`.

*(Catatan: Kita tidak memakai NoSQL seperti MongoDB di tahap ini karena hubungan antar berita, sumber media, aktor/negara, dan hasil analisis AI sangat erat dan paling ideal dipelajari lewat model relasional).*

---

## 3. Daftar Fitur MVP (Minimum Viable Product)

### A. Automated News Ingestion & AI Agent Pipeline
- **Fetch Berita Berkala / On-Demand:** Mengambil berita terbaru dari sumber yang terdaftar (misalnya RSS Feed Reuters, Al Jazeera, BBC World, The Diplomat, atau NewsAPI) dengan deduplikasi berdasarkan URL agar berita yang sama tidak tersimpan dua kali.
- **AI Geopolitical Analyst Agent:** Memproses artikel baru menggunakan LLM dengan *structured output* (JSON) untuk menghasilkan:
  - **Executive Summary:** Ringkasan padat 2–3 kalimat dari sudut pandang HI.
  - **Sentiment Analysis:** Label (`POSITIVE`, `NEUTRAL`, `NEGATIVE`) dan skor numerik (`-1.0` hingga `+1.0`).
  - **Risk / Escalation Level:** Klasifikasi tingkat risiko (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - **Entity Extraction (Actors & Topics):** Mengidentifikasi negara, organisasi internasional (ASEAN, UN, NATO, EU), atau tokoh kunci, serta kategori isu (misal: *Trade & Sanctions*, *Security & Defense*, *Diplomacy*, *Energy*).
- **Agent Run Logs:** Mencatat riwayat setiap kali AI Agent berjalan (waktu mulai, selesai, jumlah berita diambil, jumlah berita dianalisis, dan pesan error jika ada).

### B. Dashboard Monitoring Geopolitik
- **KPI Summary Cards:** Total artikel terpantau, rata-rata sentimen global/harian, jumlah berita berisiko `HIGH`/`CRITICAL`, dan status terakhir AI Agent.
- **Sentiment Trend Chart:** Grafik pergerakan skor sentimen dari waktu ke waktu (misal 7 atau 30 hari terakhir) serta distribusi isu/risiko.
- **Trigger Manual Agent:** Tombol **"Run Agent Now"** di dashboard untuk memicu pengambilan & analisis berita secara langsung saat pengujian.

### C. News Feed & Filtering Eksploratif
- **Filter Multi-Dimensi:** Filter berita berdasarkan *Region* (Indo-Pacific, Europe, Middle East, Americas, Africa), *Actor/Country*, *Sentiment*, *Risk Level*, dan rentang tanggal.
- **Detail Analisis Artikel:** Modal atau halaman detail yang menampilkan ringkasan AI, kutipan asli, daftar aktor yang terlibat beserta perannya, serta tautan ke artikel sumber asli.

### D. Watchlist & Source Management (CRUD Dasar)
- **Manajemen Sumber Berita (`Sources`):** Tambah, aktifkan/nonaktifkan sumber RSS atau feed media.
- **Watchlist Topik/Aktor:** Pengguna dapat menandai aktor atau kata kunci tertentu (misal: `"South China Sea"`, `"ASEAN"`, `"Semiconductor"`) untuk diprioritaskan di dashboard.

---

## 4. Arsitektur & Struktur Folder

Menggunakan **Next.js App Router** (Fullstack dalam satu repositori):

```text
Geopolitical_news/
├── prisma/
│   ├── schema.prisma          # Definisi skema tabel & relasi database PostgreSQL
│   ├── seed.ts                # Data awal (daftar media, negara/aktor dasar, topik)
│   └── migrations/            # Riwayat perubahan struktur database (auto-generated)
├── src/
│   ├── app/                   # Next.js App Router (Halaman & API Routes)
│   │   ├── layout.tsx         # Layout utama + navigasi sidebar/header
│   │   ├── page.tsx           # Dashboard utama (KPI, grafik tren, berita terbaru)
│   │   ├── feed/
│   │   │   └── page.tsx       # Halaman eksplorasi berita dengan filter lengkap
│   │   ├── articles/
│   │   │   └── [id]/page.tsx  # Halaman detail artikel & hasil analisis AI
│   │   ├── sources/
│   │   │   └── page.tsx       # Halaman manajemen sumber berita & watchlist
│   │   ├── agent-logs/
│   │   │   └── page.tsx       # Halaman riwayat eksekusi & monitoring AI Agent
│   │   └── api/               # Backend API Endpoints
│   │       ├── agent/
│   │       │   └── run/route.ts       # POST: Memicu pipeline fetch + analisis AI
│   │       ├── articles/
│   │       │   ├── route.ts           # GET: Ambil daftar artikel + filter
│   │       │   └── [id]/route.ts      # GET: Detail artikel
│   │       ├── analytics/
│   │       │   └── route.ts           # GET: Agregasi data untuk grafik & KPI
│   │       └── sources/
│   │           └── route.ts           # GET/POST: Kelola sumber berita
│   ├── components/            # Komponen UI Reusable (Tailwind CSS)
│   │   ├── dashboard/         # KPI Cards, SentimentChart, RiskBadge
│   │   ├── feed/              # ArticleCard, FilterBar
│   │   └── layout/            # Sidebar, Navbar
│   ├── lib/                   # Utilitas & Logika Bisnis Inti
│   │   ├── prisma.ts          # Singleton instance Prisma Client
│   │   ├── ai-agent/          # Logika AI Agent
│   │   │   ├── fetcher.ts     # Pengambil & parser RSS/News API
│   │   │   ├── analyzer.ts    # Prompting & structured output LLM
│   │   │   └── pipeline.ts    # Orkestrasi alur kerja agent + logging
│   │   └── utils.ts           # Helper formatting tanggal, warna sentimen, dll.
│   └── types/                 # TypeScript interfaces & types
├── .env.example               # Template environment variables (DATABASE_URL, AI_API_KEY)
├── package.json
├── tailwind.config.ts
└── PRD.md                     # Dokumen perencanaan ini
```

---

## 5. Skema Tabel Database (PostgreSQL)

Skema ini dirancang agar kamu bisa mempelajari **4 konsep relasi utama** sekaligus:
- **One-to-Many (`1:N`)**: `sources` → `articles`
- **One-to-One (`1:1`)**: `articles` → `analyses`
- **Many-to-Many (`M:N`)**: `articles` ↔ `actors` (melalui tabel perantara `article_actors`) & `articles` ↔ `topics` (melalui `article_topics`)
- **Audit / Operational Log**: `agent_runs` & `watchlists`

### Diagram Relasi (ERD)

```mermaid
erDiagram
    sources ||--o{ articles : "publishes (1:N)"
    articles ||--o| analyses : "has (1:1)"
    articles ||--o{ article_actors : "mentions (M:N)"
    actors ||--o{ article_actors : "appears in (M:N)"
    articles ||--o{ article_topics : "categorized as (M:N)"
    topics ||--o{ article_topics : "tags (M:N)"
    agent_runs ||--o{ articles : "ingested_by (1:N)"

    sources {
        uuid id PK
        string name
        string rss_url UK
        string country_code
        int credibility_tier
        boolean is_active
        timestamp created_at
    }

    articles {
        uuid id PK
        uuid source_id FK
        uuid agent_run_id FK
        string title
        string url UK
        text content_snippet
        string author
        string status
        timestamp published_at
        timestamp created_at
    }

    analyses {
        uuid id PK
        uuid article_id FK,UK
        text executive_summary
        string sentiment_label
        float sentiment_score
        string risk_level
        string primary_region
        string model_used
        jsonb raw_ai_response
        timestamp analyzed_at
    }

    actors {
        uuid id PK
        string name UK
        string actor_type
        string iso_code
        string region
    }

    article_actors {
        uuid article_id PK,FK
        uuid actor_id PK,FK
        string role
        string actor_sentiment
    }

    topics {
        uuid id PK
        string name UK
        string slug UK
    }

    article_topics {
        uuid article_id PK,FK
        uuid topic_id PK,FK
    }

    watchlists {
        uuid id PK
        string label
        string keyword
        string min_risk_level
        boolean is_active
        timestamp created_at
    }

    agent_runs {
        uuid id PK
        string status
        int articles_fetched
        int articles_analyzed
        text error_message
        timestamp started_at
        timestamp finished_at
    }
```

### Detail Penjelasan Tiap Tabel

1. **`sources` (Sumber Berita)**
   - Menyimpan daftar media/portal berita (misal: Reuters, BBC, The Diplomat).
   - `rss_url` diberi constraint `UNIQUE` agar tidak ada duplikasi sumber.
   - `credibility_tier` (`1`–`3`) berguna untuk pembobotan analisis di masa depan.

2. **`articles` (Artikel Berita)**
   - Menyimpan data mentah berita yang diambil oleh fetcher.
   - `url` diberi constraint `UNIQUE` + *index* untuk mencegah berita yang sama masuk dua kali.
   - `status` (`PENDING`, `ANALYZED`, `FAILED`) melacak apakah artikel sudah diproses AI Agent atau belum.
   - Relasi `source_id` ke `sources(id)` dan `agent_run_id` ke `agent_runs(id)`.

3. **`analyses` (Hasil Analisis AI)**
   - Dipisahkan dari tabel `articles` (pola *1:1 extension table*) agar tabel `articles` tetap ringan saat query daftar berita mentah, dan memisahkan data fakta (berita) dengan data interpretasi (AI).
   - `sentiment_label`: `POSITIVE` | `NEUTRAL` | `NEGATIVE`
   - `sentiment_score`: Angka desimal `-1.00` s.d. `1.00` (memudahkan perhitungan rata-rata SQL `AVG()`).
   - `risk_level`: `LOW` | `MEDIUM` | `HIGH` | `CRITICAL`
   - `raw_ai_response` (`JSONB`): Menyimpan output JSON lengkap dari LLM untuk keperluan debugging atau audit.

4. **`actors` & `article_actors` (Aktor Geopolitik — Relasi Many-to-Many)**
   - Satu artikel bisa menyebut banyak negara/organisasi (misal: *Indonesia*, *China*, *ASEAN*), dan satu negara bisa muncul di ribuan artikel.
   - `actor_type`: `STATE` (Negara), `IGO` (Organisasi Internasional), `NON_STATE` (Korporasi/Kelompok).
   - Tabel perantara `article_actors` menggunakan *Composite Primary Key* `(article_id, actor_id)` dan menyimpan atribut relasi seperti `role` (`PROTAGONIST`, `TARGET`, `MEDIATOR`) serta `actor_sentiment`.

5. **`topics` & `article_topics` (Topik Isu — Relasi Many-to-Many)**
   - Mengelompokkan berita ke dalam kategori studi HI: *Trade & Economy*, *Military & Security*, *Diplomacy*, *Climate & Energy*, *Cyber & Tech*.

6. **`watchlists` (Daftar Pantauan)**
   - Menyimpan kata kunci atau isu yang ingin dipantau secara khusus oleh pengguna beserta batas risiko minimal (`min_risk_level`).

7. **`agent_runs` (Log Eksekusi Agent)**
   - Mencatat setiap sesi kerja AI Agent (`RUNNING`, `SUCCESS`, `FAILED`), berapa berita yang ditarik, berapa yang berhasil dianalisis, dan durasinya.

---

## 6. Tahapan Pengembangan (Roadmap Bertahap)

1. **Fase 1: Setup Project & Database Foundation**
   - Inisialisasi Next.js + Tailwind CSS.
   - Setup PostgreSQL (lokal/Supabase/Neon) dan konfigurasi Prisma.
   - Membuat `schema.prisma`, menjalankan migrasi pertama, dan membuat *seed data* (sumber berita & daftar topik/aktor awal).
2. **Fase 2: AI Agent Pipeline (Backend)**
   - Membangun RSS/News fetcher dengan deduplikasi.
   - Membangun modul AI Analyzer (integrasi LLM dengan *structured JSON output*).
   - Membuat endpoint `POST /api/agent/run` dan mencatat log ke `agent_runs`.
3. **Fase 3: API & Dashboard UI (Frontend)**
   - Membuat API endpoint untuk agregasi statistik (`AVG`, `COUNT`, `GROUP BY` di PostgreSQL) dan filter artikel.
   - Membangun halaman Dashboard, News Feed, Detail Artikel, dan Agent Logs.
4. **Fase 4: Watchlist & Polish**
   - Menambahkan fitur manajemen sumber berita & watchlist.
   - Pengujian alur *end-to-end* dan penyempurnaan UI.

---

**Status Dokumen:** MVP v1.0 Selesai (Fase 1–4 terimplementasi & terverifikasi: 9 tabel PostgreSQL lokal, RSS Fetcher + Custom OpenAI-Compatible AI Analyzer, Analytics SQL, News Feed, CRUD Sources/Watchlists, dan Agent Logs).
