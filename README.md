# E-Evenant

Aplikasi web full-stack manajemen event berbasis **React + Vite + Tailwind CSS** pada frontend, **Express.js** pada backend, dan **MySQL 8.4** sebagai database, dikemas menggunakan **Docker & Docker Compose** untuk deployment produksi di VPS Linux.

---

## Struktur Direktori

```text
E-Evenant/
├── src/
│   ├── server/          # Backend Express.js (API & static serving)
│   ├── pages/           # Halaman React
│   ├── components/      # Komponen UI React
│   └── ...
├── database/
│   └── init.sql         # Skema awal & seed database MySQL
├── secrets/
│   ├── db_password.txt.example
│   └── db_root_password.txt.example
├── docs/
│   ├── deployment.md    # Panduan build, Docker, VPS, Reverse Proxy & HTTPS
│   └── testing.md       # Panduan pengujian container, API, volume & keamanan
├── Dockerfile           # Multi-stage build (Vite build -> Express runtime)
├── compose.yaml         # Orkestrasi service app, db (MySQL), dan caddy (opsional)
├── Caddyfile            # Konfigurasi reverse proxy Caddy (auto-HTTPS)
├── .dockerignore
├── .env.example
├── .gitignore
└── README.md
```

---

## Quick Start (Docker)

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

3. **Verifikasi aplikasi:**
   - Cek status container: `docker compose ps`
   - Cek healthcheck API: `http://127.0.0.1:3000/api/health`
   - Buka aplikasi di browser: `http://127.0.0.1:3000`

---

## Development Lokal (Tanpa Docker)

```bash
npm install
npm run dev         # Frontend Vite (port 5173, otomatis proxy /api ke port 3000)
npm run dev:server  # Backend Express dengan auto-reload (port 3000)
```

---

## Dokumentasi Lengkap

- Panduan Deployment (Docker, VPS, DNS, Reverse Proxy & HTTPS): [docs/deployment.md](docs/deployment.md)
- Panduan Pengujian (API, Healthcheck, Persistensi Volume & Keamanan): [docs/testing.md](docs/testing.md)
