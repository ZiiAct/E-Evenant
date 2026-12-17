# E-Evenant

Aplikasi web full-stack **Manajemen Event & Seminar** yang memisahkan **Portal Peserta** dan **Panel Organizer** dalam satu platform terpadu. Dilengkapi autentikasi berbasis sesi MySQL, penerbitan tiket digital dengan **QR Code unik per user dan per event**, serta **Check-in Scanner** kamera/manual dengan pencegahan check-in ganda.

---

## Tech Stack

| Lapisan | Teknologi | Versi / Keterangan |
| :--- | :--- | :--- |
| **Frontend** | React, React Router DOM | React `19.3`, React Router `7.18` |
| **Build Tool** | Vite | Vite `8.4` (`@vitejs/plugin-react`) |
| **Styling & UI** | Tailwind CSS, Lucide React | Tailwind CSS `4.3` (`@tailwindcss/vite`), Lucide Icons |
| **Form & Validasi** | React Hook Form, Zod | `@hookform/resolvers`, Zod `4.6` (client & server) |
| **QR Code** | `qrcode`, Browser `BarcodeDetector` | Generate QR scannable (`toDataURL`) & pemindaian kamera |
| **Backend** | Node.js, Express.js | Express `5.3` (ESM), `cookie-parser`, `dotenv` |
| **Keamanan & Auth** | `bcryptjs`, `express-rate-limit`, `node:crypto` | Hashing password, rate limiting login/register, session token SHA-256 |
| **Database** | MySQL (`mysql2`) | MySQL `8.4` (InnoDB, `utf8mb4`, `Asia/Jakarta`) |
| **Container & Proxy** | Docker, Docker Compose, Caddy | Multi-stage Dockerfile, Caddy 2 (auto-HTTPS opsional) |
| **Linting** | ESLint | ESLint `10.15` (`eslint-plugin-react-hooks`, `react-refresh`) |

---

## Fitur Utama

### 1. Autentikasi, Registrasi & Kontrol Akses (RBAC)
- **Registrasi Peserta (`/register`)**: Pendaftaran akun baru (`role = participant`) dengan validasi Zod di client & server, deteksi duplikasi email/username (`409 Conflict`), rate limiting, dan auto-login.
- **Login Terpadu (`/login`)**: Mendukung login dengan email atau username, opsi *Ingat saya (7 hari)*, dan proteksi brute-force (`loginRateLimiter`).
- **Routing Beranda Otomatis (`/`)**:
  - Belum login → diarahkan ke `/login`.
  - Login sebagai `participant` → masuk ke beranda katalog event (`/`).
  - Login sebagai `organizer` → diarahkan ke `/organizer/dashboard`.
- **Session Cookie HTTP-Only**: Token sesi acak disimpan sebagai hash SHA-256 di tabel `user_sessions` dengan dukungan pencabutan sesi saat logout.

### 2. Portal Peserta
- **Katalog & Detail Event (`/`, `/event/:id`)**: Pencarian dan filter kategori event, melihat sisa kuota, dan mendaftar event secara transaksional.
- **Tiket Digital & QR Unik (`/tiket`)**: Setiap pendaftaran menerbitkan kode tiket unik yang terikat pada pasangan `(event_id, user_id)` (format `EVN-E<eventId>-U<userId>-<HASH>`) dan dirender sebagai QR code standar yang dapat dipindai, beserta opsi pembatalan tiket (selama belum check-in).
- **Wishlist & Profil (`/wishlist`, `/profil`)**: Menyimpan event favorit dan melihat informasi akun peserta.

### 3. Panel Organizer (`/organizer/*`)
- **Dashboard & Laporan (`/organizer/dashboard`, `/organizer/reports`)**: Ringkasan KPI, okupansi kuota, dan tingkat kehadiran peserta.
- **Manajemen Event, Kategori & Peserta (`/organizer/events`, `/organizer/categories`, `/organizer/participants`)**: Pengelolaan data acara, kategori, dan daftar peserta.
- **Check-in Scanner & Validasi Tiket (`/organizer/checkin`)**:
  - Pemindai QR real-time menggunakan kamera perangkat (`getUserMedia` + `BarcodeDetector`) dengan cooldown anti-spam.
  - Input kode tiket manual yang terhubung ke API transaksi MySQL.
  - Pencegahan check-in ganda (`UNIQUE KEY uq_checkins_registration_id`) dan pencatatan audit ke tabel `scan_logs` (5 log terakhir tampil langsung).
- **Pengaturan (`/organizer/settings`)**: Konfigurasi preferensi operasional check-in organizer.

---

## Struktur Direktori

```text
E-Evenant/
├── database/
│   └── init.sql                        # Skema tabel, constraint, dan SQL view MySQL 8.4
├── docs/
│   ├── database-schema.dbml            # Diagram/definisi skema DBML
│   ├── deployment.md                   # Panduan build, Docker, VPS, Reverse Proxy & HTTPS
│   └── testing.md                      # Panduan pengujian container, API, volume & keamanan
├── secrets/
│   ├── db_password.txt.example         # Template secret password user database
│   └── db_root_password.txt.example    # Template secret password root MySQL
├── src/
│   ├── components/                     # Komponen UI (ProtectedRoute, TicketQrGraphic, Toast, dll.)
│   ├── context/                        # AuthContext & OrganizerContext
│   ├── data/                           # Konfigurasi state awal (tanpa data dummy)
│   ├── layouts/                        # UserLayout & OrganizerLayout
│   ├── pages/
│   │   ├── organizer/                  # Dashboard, Events, Categories, Participants, Checkin, Reports, Settings
│   │   └── user/                       # Home, EventDetail, Tickets, Wishlist, Profile, Login, Register
│   ├── schemas/                        # Skema validasi Zod frontend
│   ├── server/
│   │   ├── middleware/                 # Auth (requireAuth, requireRole) & rateLimiter
│   │   ├── routes/                     # auth.js, checkins.js, registrations.js
│   │   ├── schemas/                    # Skema validasi Zod backend
│   │   ├── db.js                       # Pool koneksi MySQL2
│   │   └── index.js                    # Entry point Express.js & static serving dist/
│   └── utils/                          # Helper format tanggal, waktu WIB, & generator kode tiket
├── Caddyfile                           # Konfigurasi reverse proxy Caddy (auto-HTTPS)
├── compose.yaml                        # Orkestrasi Docker (db, app, dan caddy opsional)
├── Dockerfile                          # Multi-stage build (Vite build -> Node/Express runtime)
├── .env.example                        # Template variabel environment
├── package.json
└── README.md
```

---

## Skema Database (MySQL 8.4)

Didefinisikan di [database/init.sql](database/init.sql):
- `users`: Data akun `participant` dan `organizer` (`username`, `email`, `password_hash`, `role`, `is_active`).
- `user_sessions`: Penyimpanan `token_hash` (SHA-256), `expires_at`, dan `revoked_at`.
- `user_preferences`: Pengaturan operasional organizer (relasi 1:1 dengan `users`).
- `categories`: Master kategori event.
- `events`: Data event, jadwal, lokasi, kuota, harga tiket, dan status (`draft`, `published`, `closed`, `cancelled`).
- `registrations`: Pendaftaran peserta dengan `ticket_code` unik dan `active_slot` generated column untuk mencegah pendaftaran ganda aktif pada event yang sama.
- `checkins`: Catatan kehadiran sah dengan `UNIQUE KEY uq_checkins_registration_id` untuk mencegah check-in ganda.
- `scan_logs`: Audit log setiap percobaan pemindaian (`BERHASIL`, `SUDAH_DIPAKAI`, `DIBATALKAN`, `SALAH_EVENT`, `TIDAK_VALID`).
- `v_event_report_summary`: SQL View untuk ringkasan kuota, konfirmasi, pembatalan, dan tingkat kehadiran per event.

---

## Daftar Endpoint API

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Healthcheck status server & koneksi database MySQL |
| `GET` | `/api/events` | Publik | Mengambil daftar event beserta ringkasan kuota dari `v_event_report_summary` |
| `POST` | `/api/auth/register` | Publik (Rate-limited) | Registrasi akun peserta baru & set cookie sesi |
| `POST` | `/api/auth/login` | Publik (Rate-limited) | Login email/username & set cookie sesi HTTP-only |
| `GET` | `/api/auth/me` | Terautentikasi | Mengambil profil user aktif berdasarkan cookie sesi |
| `POST` | `/api/auth/logout` | Publik | Mencabut sesi aktif (`revoked_at`) & menghapus cookie |
| `GET` | `/api/registrations/my` | Terautentikasi | Mengambil daftar tiket milik user beserta status check-in |
| `POST` | `/api/registrations` | Terautentikasi | Mendaftar ke event & menerbitkan kode tiket unik `(eventId, userId)` |
| `POST` | `/api/registrations/:id/cancel` | Terautentikasi | Membatalkan pendaftaran milik user (jika belum check-in) |
| `GET` | `/api/checkins/logs` | Organizer | Mengambil log pemindaian terakhir (`?eventId=&limit=`) |
| `POST` | `/api/checkins/verify` | Organizer | Validasi kode tiket (QR/manual), mencatat check-in & `scan_logs` |

---

## Quick Start (Docker Compose)

1. **Siapkan environment & secrets:**
   ```bash
   cp .env.example .env
   cp secrets/db_password.txt.example secrets/db_password.txt
   cp secrets/db_root_password.txt.example secrets/db_root_password.txt
   ```
   Edit `.env` dan kedua file `secrets/*.txt` dengan konfigurasi serta password yang aman.

2. **Build dan jalankan container:**
   ```bash
   docker compose up -d --build
   ```
   *(Opsional dengan Caddy reverse proxy HTTPS: `docker compose --profile proxy up -d --build`)*

3. **Verifikasi aplikasi:**
   - Cek status container: `docker compose ps`
   - Cek healthcheck API: `http://127.0.0.1:3000/api/health`
   - Buka aplikasi di browser: `http://127.0.0.1:3000`

---

## Development Lokal (Tanpa Docker)

1. Pastikan MySQL 8.4 berjalan dan skema di [database/init.sql](database/init.sql) sudah diimpor.
2. Salin `.env.example` menjadi `.env` lalu isi `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD`.
3. Install dependensi dan jalankan server:
   ```bash
   npm install
   npm run dev:server  # Backend Express (port 3000) dengan --watch
   npm run dev         # Frontend Vite (port 5173, otomatis proxy /api ke port 3000)
   ```

### Script NPM yang Tersedia

| Script | Perintah | Fungsi |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Menjalankan dev server frontend |
| `npm run dev:server` | `node --watch src/server/index.js` | Menjalankan backend Express dengan auto-reload |
| `npm run start` | `node src/server/index.js` | Menjalankan server produksi (melayani API + `dist/`) |
| `npm run build` | `vite build` | Build bundle frontend ke direktori `dist/` |
| `npm run lint` | `eslint .` | Pemeriksaan kualitas kode & aturan React Hooks |
| `npm run preview` | `vite preview` | Preview hasil build frontend |

---

## Dokumentasi Terkait

- Panduan Deployment (Docker, VPS, DNS, Reverse Proxy & HTTPS): [docs/deployment.md](docs/deployment.md)
- Panduan Pengujian (API, Healthcheck, Persistensi Volume & Keamanan): [docs/testing.md](docs/testing.md)
- Definisi Skema DBML: [docs/database-schema.dbml](docs/database-schema.dbml)
