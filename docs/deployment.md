# Panduan Deployment E-Evenant (Docker, VPS, Domain & HTTPS)

Dokumen ini menjelaskan proses build, konfigurasi environment & secrets, menjalankan container secara lokal maupun di VPS Linux, serta konfigurasi reverse proxy dan HTTPS/TLS.

---

## 1. Arsitektur Container

- **`app` (`evenant-app`)**: Multi-stage Docker image (`node:22-alpine`) yang mem-build frontend React/Vite menjadi file statis (`dist/`) lalu dilayani bersama backend API Express di port internal `3000`.
  - Berjalan sebagai user non-root (`node`).
  - Bind port hanya ke `127.0.0.1:${APP_PORT}:3000` agar aman di VPS bersama dan diakses melalui reverse proxy.
- **`db` (`evenant-db`)**: MySQL `8.4` dengan named volume persisten `mysql_data` (`/var/lib/mysql`) dan skrip inisialisasi `./database/init.sql`.
  - **Tidak mengekspos port ke publik/host** (`ports` sengaja tidak didefinisikan). Hanya dapat diakses dari container dalam network internal `evenant_net`.
- **`caddy` (`evenant-caddy`, opsional via `--profile proxy`)**: Reverse proxy dengan HTTPS/TLS otomatis (Let's Encrypt) untuk skenario VPS dedicated.

---

## 2. Persiapan Environment & Secrets

Jangan pernah menyimpan password asli atau file `.env` ke dalam repository Git.

### A. Salin file `.env`
```bash
cp .env.example .env
```
Sesuaikan nilai di `.env`, terutama:
- `APP_PORT`: Port lokal di host/VPS (misal `3000`, atau port unik yang diberikan administrator pada VPS bersama).
- `DOMAIN`: Subdomain kelompok (misal `a1.praktikum-web.example.com`).
- `MYSQL_DATABASE` & `MYSQL_USER`: Nama database dan user aplikasi.

### B. Buat file Docker Secrets
```bash
cp secrets/db_password.txt.example secrets/db_password.txt
cp secrets/db_root_password.txt.example secrets/db_root_password.txt
```
Ganti isi kedua file `.txt` tersebut dengan password yang kuat (tanpa spasi/baris tambahan di akhir), lalu batasi izin file di Linux/VPS:
```bash
chmod 600 secrets/db_password.txt secrets/db_root_password.txt
```

---

## 3. Build dan Menjalankan Container

### Build & Start (Lokal maupun VPS Bersama)
```bash
docker compose up -d --build
```

### Build Image Secara Terpisah (Opsional)
```bash
docker build -t e-evenant-app:latest .
```

### Memeriksa Status & Log
```bash
docker compose ps
docker compose logs -f app
docker compose logs -f db
```

### Menghentikan Container
```bash
# Menghentikan container tanpa menghapus data database (volume tetap aman)
docker compose down
```

---

## 4. Deployment di VPS Linux, DNS, Reverse Proxy & HTTPS

### A. Konfigurasi DNS
Pada panel DNS domain/subdomain, arahkan subdomain kelompok ke alamat IP publik VPS:
- **Type**: `A`
- **Name**: `kelompok-anda` (sesuai arahan dosen)
- **Value**: `<IP_PUBLIK_VPS>`
- **TTL**: `Auto` / `300`

Verifikasi propagasi DNS:
```bash
dig +short kelompok-anda.praktikum-web.example.com
```

### B. Skenario 1 — VPS Bersama (Direkomendasikan)
Pada VPS bersama, port `80` dan `443` dikelola oleh reverse proxy di level host VPS.
1. Jalankan container aplikasi & database seperti biasa:
   ```bash
   docker compose up -d --build
   ```
2. Pastikan `APP_PORT` di `.env` menggunakan port unik yang ditetapkan administrator (misal `3001`), sehingga aplikasi hanya mendengarkan di `127.0.0.1:3001`.
3. Minta atau tambahkan blok konfigurasi reverse proxy di host VPS sesuai arahan administrator:

**Contoh Reverse Proxy Caddy (Host VPS — HTTPS Otomatis):**
```caddyfile
kelompok-anda.praktikum-web.example.com {
    encode gzip zstd
    reverse_proxy 127.0.0.1:3001
}
```

**Contoh Reverse Proxy Nginx (Host VPS + Certbot):**
```nginx
server {
    listen 80;
    server_name kelompok-anda.praktikum-web.example.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Aktifkan sertifikat TLS valid dengan Certbot:
```bash
sudo certbot --nginx -d kelompok-anda.praktikum-web.example.com
```

### C. Skenario 2 — VPS Dedicated (Caddy via Docker Compose)
Jika kelompok memiliki akses penuh ke port `80` dan `443` VPS:
1. Pastikan `DOMAIN` di `.env` sudah diisi dengan domain/subdomain yang valid dan DNS sudah mengarah ke IP VPS.
2. Jalankan dengan profile `proxy`:
   ```bash
   docker compose --profile proxy up -d --build
   ```
3. Caddy akan secara otomatis menerbitkan dan memperbarui sertifikat TLS Let's Encrypt.

---

## 5. Ringkasan Perintah Docker yang Wajib Dipahami

| Perintah | Fungsi |
| :--- | :--- |
| `docker build -t e-evenant-app .` | Membangun Docker image dari `Dockerfile` |
| `docker ps` | Melihat daftar container yang sedang berjalan |
| `docker images` | Melihat daftar Docker image yang tersimpan di host |
| `docker logs evenant-app` | Melihat log stdout/stderr dari container tertentu |
| `docker exec -it evenant-db sh` | Masuk ke shell interaktif di dalam container yang sedang berjalan |
| `docker compose up -d` | Menjalankan seluruh service di `compose.yaml` di background |
| `docker compose down` | Menghentikan dan menghapus container & network (volume persisten tetap ada) |
| `docker compose ps` | Melihat status dan healthcheck seluruh service dalam Compose |
| `docker compose logs -f` | Memantau log gabungan semua service secara real-time |
| `docker stats` | Memantau penggunaan CPU, RAM, dan jaringan container secara live |
