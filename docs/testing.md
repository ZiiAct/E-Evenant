# Panduan Pengujian (Testing) E-Evenant

Dokumen ini berisi daftar langkah verifikasi untuk memastikan container aplikasi, database, persistensi volume, keamanan jaringan, dan HTTPS berjalan sesuai ketentuan.

---

## 1. Pengujian Status & Healthcheck Container

Pastikan kedua container (`evenant-app` dan `evenant-db`) berstatus `Up (healthy)`:

```bash
docker compose ps
```

Periksa log startup untuk memastikan tidak ada error koneksi database:

```bash
docker compose logs app
docker compose logs db
```

---

## 2. Pengujian Endpoint API & Frontend

### A. Healthcheck API + Koneksi Database
```bash
curl -i http://127.0.0.1:3000/api/health
```
**Hasil yang diharapkan**: HTTP `200 OK` dengan body JSON:
```json
{
  "status": "ok",
  "service": "e-evenant",
  "database": "connected",
  "timestamp": "..."
}
```

### B. Endpoint Data MySQL (`/api/events`)
```bash
curl -i http://127.0.0.1:3000/api/events
```
**Hasil yang diharapkan**: HTTP `200 OK` mengembalikan daftar event dari tabel `events` hasil inisialisasi `database/init.sql`.

### C. Frontend & SPA Routing
Buka browser ke `http://127.0.0.1:3000` (atau `https://<DOMAIN>` di VPS):
- Halaman utama E-Evenant tampil normal tanpa error di DevTools Console.
- Refresh pada sub-route (misalnya `/events`) tetap mengembalikan aplikasi React (tidak 404).

---

## 3. Pengujian Persistensi Volume Database

Langkah ini membuktikan data MySQL tidak hilang saat container dihentikan/dibuat ulang:

1. Masukkan data uji ke tabel `events`:
   ```bash
   docker exec -i evenant-db sh -c 'mysql -u"$MYSQL_USER" -p"$(cat /run/secrets/db_password)" "$MYSQL_DATABASE" -e "INSERT INTO events (category_id, organizer_id, title, slug, start_at, end_at, location, quota, status) VALUES (2, 1, \"Uji Persistensi\", \"uji-persistensi\", \"2026-12-20 10:00:00\", \"2026-12-20 15:00:00\", \"Lab Komputer\", 50, \"published\");"'
   ```
2. Hentikan dan jalankan ulang container:
   ```bash
   docker compose down
   docker compose up -d
   ```
3. Verifikasi data masih ada melalui endpoint API:
   ```bash
   curl http://127.0.0.1:3000/api/events
   ```
   **Hasil yang diharapkan**: Baris `"Uji Persistensi"` tetap tersedia.

---

## 4. Pengujian Restart Policy & Resource Usage

- Periksa konfigurasi restart policy:
  ```bash
  docker inspect -f '{{.Name}} -> {{.HostConfig.RestartPolicy.Name}}' evenant-app evenant-db
  ```
  **Hasil yang diharapkan**: `unless-stopped`.
- Pantau penggunaan CPU & memori:
  ```bash
  docker stats --no-stream
  ```

---

## 5. Pengujian Keamanan & HTTPS (Setelah Deploy di VPS)

1. **Database tidak diekspos ke internet**:
   ```bash
   docker compose ps
   ```
   Pastikan kolom `PORTS` untuk `evenant-db` tidak memetakan `0.0.0.0:3306` ke host.
2. **Sertifikat TLS / HTTPS valid**:
   ```bash
   curl -I https://kelompok-anda.praktikum-web.example.com/api/health
   ```
   **Hasil yang diharapkan**: HTTP `200 OK` melalui HTTPS tanpa peringatan sertifikat (`-k` tidak diperlukan).
