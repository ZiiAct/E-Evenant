-- ============================================================================
-- Skema Database Relasional E-Evenant (MySQL 8.4)
-- Proyek Kelompok D1 — Manajemen Event dan Seminar (UAS PAW)
-- Dijalankan otomatis oleh container MySQL saat volume baru dibuat.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ----------------------------------------------------------------------------
-- 1. TABEL USERS (Penyelenggara & Peserta)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(60) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt/argon2, dilarang plain text',
  role ENUM('organizer', 'participant') NOT NULL DEFAULT 'participant',
  job_title VARCHAR(80) NULL COMMENT 'Jabatan penyelenggara, misal: Event Lead',
  phone_number VARCHAR(25) NULL COMMENT 'Data dummy/simulasi, bukan data pribadi nyata',
  profile_picture_url VARCHAR(255) NULL COMMENT 'Path file gambar tervalidasi',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. TABEL USER_SESSIONS (Login, Logout & Pencabutan Token)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 hash dari session/refresh token',
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL COMMENT 'Diisi saat logout atau ganti password',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_sessions_token_hash (token_hash),
  KEY idx_user_sessions_user_id (user_id),
  KEY idx_user_sessions_expires_at (expires_at),
  CONSTRAINT fk_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. TABEL USER_PREFERENCES (Pengaturan Operasional Organizer - Relasi 1:1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id BIGINT UNSIGNED NOT NULL,
  strict_duplicate_check TINYINT(1) NOT NULL DEFAULT 1,
  sound_confirmation TINYINT(1) NOT NULL DEFAULT 1,
  auto_print_badge TINYINT(1) NOT NULL DEFAULT 0,
  quota_warning_alert TINYINT(1) NOT NULL DEFAULT 1,
  daily_summary_email TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_preferences_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. TABEL CATEGORIES (Master Kategori Event)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. TABEL EVENTS (Acara, Jadwal, Lokasi & Pengaturan Kuota)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id BIGINT UNSIGNED NOT NULL,
  organizer_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  description TEXT NULL,
  poster_url VARCHAR(255) NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  location VARCHAR(255) NOT NULL,
  venue_short VARCHAR(100) NULL,
  quota INT UNSIGNED NOT NULL,
  unit_label VARCHAR(30) NOT NULL DEFAULT 'Peserta',
  ticket_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  status ENUM('draft', 'published', 'closed', 'cancelled') NOT NULL DEFAULT 'published',
  gate_ready TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_events_slug (slug),
  KEY idx_events_category_id (category_id),
  KEY idx_events_organizer_id (organizer_id),
  KEY idx_events_status (status),
  KEY idx_events_start_at (start_at),
  KEY idx_events_status_start (status, start_at),
  CONSTRAINT chk_events_quota CHECK (quota > 0),
  CONSTRAINT chk_events_ticket_price CHECK (ticket_price >= 0),
  CONSTRAINT chk_events_date_range CHECK (end_at > start_at),
  CONSTRAINT fk_events_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_events_organizer
    FOREIGN KEY (organizer_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. TABEL REGISTRATIONS (Pendaftaran Peserta & Tiket Digital Unik)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS registrations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  ticket_code VARCHAR(32) NOT NULL COMMENT 'Kode tiket digital unik, misal EVN-2026-A7K9Q2',
  tier VARCHAR(80) NOT NULL DEFAULT 'Reguler Attendee',
  tier_badge VARCHAR(40) NOT NULL DEFAULT 'REGULER',
  status ENUM('pending', 'confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
  payment_status ENUM('free', 'simulated_paid', 'refunded') NOT NULL DEFAULT 'free',
  active_slot TINYINT(1) GENERATED ALWAYS AS (
    CASE WHEN status IN ('pending', 'confirmed') THEN 1 ELSE NULL END
  ) STORED COMMENT '1 jika pendaftaran aktif, NULL jika dibatalkan (mencegah daftar ganda aktif)',
  registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at DATETIME NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_registrations_ticket_code (ticket_code),
  UNIQUE KEY uq_active_user_event (event_id, user_id, active_slot),
  KEY idx_registrations_event_id (event_id),
  KEY idx_registrations_user_id (user_id),
  KEY idx_registrations_event_status (event_id, status),
  CONSTRAINT fk_registrations_event
    FOREIGN KEY (event_id) REFERENCES events (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_registrations_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. TABEL CHECKINS (Kehadiran Sah — Anti Check-in Ganda via UNIQUE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS checkins (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  registration_id BIGINT UNSIGNED NOT NULL,
  officer_id BIGINT UNSIGNED NULL,
  method ENUM('qr_scan', 'manual') NOT NULL DEFAULT 'qr_scan',
  checked_in_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_checkins_registration_id (registration_id),
  KEY idx_checkins_officer_id (officer_id),
  KEY idx_checkins_checked_in_at (checked_in_at),
  CONSTRAINT fk_checkins_registration
    FOREIGN KEY (registration_id) REFERENCES registrations (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_checkins_officer
    FOREIGN KEY (officer_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. TABEL SCAN_LOGS (Audit Percobaan Scan Gerbang)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS scan_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id BIGINT UNSIGNED NOT NULL,
  registration_id BIGINT UNSIGNED NULL,
  officer_id BIGINT UNSIGNED NULL,
  scanned_code VARCHAR(64) NOT NULL,
  outcome ENUM('BERHASIL', 'SUDAH_DIPAKAI', 'DIBATALKAN', 'SALAH_EVENT', 'TIDAK_VALID') NOT NULL,
  message VARCHAR(255) NOT NULL,
  scanned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_scan_logs_event_time (event_id, scanned_at),
  KEY idx_scan_logs_code (scanned_code),
  KEY idx_scan_logs_outcome (outcome),
  CONSTRAINT fk_scan_logs_event
    FOREIGN KEY (event_id) REFERENCES events (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_scan_logs_registration
    FOREIGN KEY (registration_id) REFERENCES registrations (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_scan_logs_officer
    FOREIGN KEY (officer_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. SQL VIEW LAPORAN KEGIATAN (v_event_report_summary)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_event_report_summary AS
SELECT
  e.id AS event_id,
  e.title,
  e.slug,
  c.id AS category_id,
  c.name AS category_name,
  e.organizer_id,
  u.full_name AS organizer_name,
  e.start_at,
  e.end_at,
  e.location,
  e.venue_short,
  e.quota,
  e.unit_label,
  e.ticket_price,
  e.status,
  e.gate_ready,
  COALESCE(reg_stats.pending_count, 0) AS pending_count,
  COALESCE(reg_stats.confirmed_count, 0) AS confirmed_count,
  COALESCE(reg_stats.cancelled_count, 0) AS cancelled_count,
  COALESCE(chk_stats.checked_in_count, 0) AS checked_in_count,
  GREATEST(
    0,
    CAST(COALESCE(reg_stats.confirmed_count, 0) AS SIGNED) - CAST(COALESCE(chk_stats.checked_in_count, 0) AS SIGNED)
  ) AS not_attended_count,
  GREATEST(
    0,
    CAST(e.quota AS SIGNED) - CAST(COALESCE(reg_stats.confirmed_count, 0) AS SIGNED) - CAST(COALESCE(reg_stats.pending_count, 0) AS SIGNED)
  ) AS remaining_quota,
  ROUND(
    CASE
      WHEN e.quota > 0 THEN ((COALESCE(reg_stats.confirmed_count, 0) + COALESCE(reg_stats.pending_count, 0)) / e.quota) * 100
      ELSE 0
    END,
    2
  ) AS occupancy_rate_pct,
  ROUND(
    CASE
      WHEN COALESCE(reg_stats.confirmed_count, 0) > 0 THEN (COALESCE(chk_stats.checked_in_count, 0) / reg_stats.confirmed_count) * 100
      ELSE 0
    END,
    2
  ) AS attendance_rate_pct
FROM events e
INNER JOIN categories c ON c.id = e.category_id
INNER JOIN users u ON u.id = e.organizer_id
LEFT JOIN (
  SELECT
    event_id,
    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
    SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
    SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count
  FROM registrations
  GROUP BY event_id
) reg_stats ON reg_stats.event_id = e.id
LEFT JOIN (
  SELECT
    r.event_id,
    COUNT(ch.id) AS checked_in_count
  FROM checkins ch
  INNER JOIN registrations r ON r.id = ch.registration_id
  WHERE r.status = 'confirmed'
  GROUP BY r.event_id
) chk_stats ON chk_stats.event_id = e.id;

-- ============================================================================
-- SEED DATA DUMMY (2 ADMIN/ORGANIZER + 3 PESERTA/USER)
-- Catatan:
--   - Semua akun menggunakan domain .test (dummy, bukan data pribadi nyata).
--   - Password di-hash menggunakan bcrypt (cost 10):
--       Admin (admin1 & admin2)           : Admin123!
--       Peserta (peserta1, peserta2, 3)   : Peserta123!
-- ============================================================================

-- Pastikan script tetap idempoten jika dijalankan ulang secara manual
DROP TRIGGER IF EXISTS trg_registrations_before_insert;
DROP TRIGGER IF EXISTS trg_registrations_before_update;
DROP TRIGGER IF EXISTS trg_checkins_before_insert;

INSERT IGNORE INTO users (id, username, full_name, email, password_hash, role, job_title, phone_number, profile_picture_url, is_active) VALUES
  (1, 'admin1',   'Admin Penyelenggara 1', 'admin1@e-evenant.test',   '$2b$10$Mamffy1WVFjI1WzBH49NrOUziom88Djvv5h/DdCJ9.zbQ80l569eS', 'organizer',   'Event Lead',           '0800-0000-0001', NULL, 1),
  (2, 'admin2',   'Admin Penyelenggara 2', 'admin2@e-evenant.test',   '$2b$10$Uq2Th8yQ7.wozwZwNFOiQu1vkr55lOKyIlLNIc2xXQeznjfBa6.xS', 'organizer',   'Check-in Coordinator', '0800-0000-0002', NULL, 1),
  (3, 'peserta1', 'Peserta Demo 1',        'peserta1@e-evenant.test', '$2b$10$L96uO.rc6yerYpDHpVTGj.B2FsqSwrjlE.1J7z9YAYSEQjxcV4pLO', 'participant', NULL,                   '0800-0000-0101', NULL, 1),
  (4, 'peserta2', 'Peserta Demo 2',        'peserta2@e-evenant.test', '$2b$10$D9fe/6fdLHrTCtcaSbddZukvLIf9oXQHSFTUDMGicGMkvrVZKAEam', 'participant', NULL,                   '0800-0000-0102', NULL, 1),
  (5, 'peserta3', 'Peserta Demo 3',        'peserta3@e-evenant.test', '$2b$10$ptMxCu9XXWChk3Ryn/bjDOitt57Xf0UXQb8k0XGixgEDzbJjjmnV.', 'participant', NULL,                   '0800-0000-0103', NULL, 1);

INSERT IGNORE INTO user_preferences (user_id, strict_duplicate_check, sound_confirmation, auto_print_badge, quota_warning_alert, daily_summary_email) VALUES
  (1, 1, 1, 0, 1, 1),
  (2, 1, 1, 0, 1, 0);

INSERT IGNORE INTO categories (id, name, slug, description) VALUES
  (1, 'Seminar',             'seminar',            'Konferensi dan seminar berskala nasional maupun internasional dengan pembicara industri dan akademisi.'),
  (2, 'Workshop',            'workshop',           'Sesi praktik intensif hands-on untuk penguasaan keterampilan teknis, desain sistem, dan rekayasa perangkat lunak.'),
  (3, 'Webinar',             'webinar',            'Sesi edukasi daring interaktif yang membahas tren regulasi, keamanan siber, dan transformasi digital.'),
  (4, 'Kompetisi',           'kompetisi',          'Ajang hackathon, lomba inovasi produk digital, dan tantangan pengembangan solusi teknologi.'),
  (5, 'Networking & Summit', 'networking-summit',  'Pertemuan komunitas profesional, executive roundtable, dan forum kolaborasi lintas ekosistem.');

INSERT IGNORE INTO events (id, category_id, organizer_id, title, slug, description, poster_url, start_at, end_at, location, venue_short, quota, unit_label, ticket_price, status, gate_ready) VALUES
  (1, 1, 1, 'Seminar Nasional Teknologi AI 2026',          'seminar-nasional-teknologi-ai-2026',          'Membahas implementasi kecerdasan buatan generatif, tata kelola data, serta kesiapan infrastruktur enterprise di Indonesia.', NULL, '2026-12-20 08:00:00', '2026-12-20 16:00:00', 'Hall Utama (L1), Jakarta Convention Center',       'Hall Utama (L1)',       250, 'Peserta', 0.00,     'published', 1),
  (2, 2, 1, 'Workshop UI/UX Design System untuk Pemula',   'workshop-ui-ux-design-system-untuk-pemula',   'Sesi praktik intensif mendesain komponen atomik, token warna, typography rhythm, dan auto-layout terstruktur.',              NULL, '2026-12-24 09:00:00', '2026-12-24 15:30:00', 'Creative Hub Kuningan, Jl. H.R. Rasuna Said Kav.8','Creative Hub Kuningan', 100, 'Peserta', 50000.00, 'published', 0),
  (3, 3, 2, 'Webinar Keamanan Siber & Regulasi PDP',       'webinar-keamanan-siber-regulasi-pdp',         'Diskusi mendalam mengenai kepatuhan Undang-Undang Perlindungan Data Pribadi dan mitigasi serangan siber modern.',            NULL, '2026-12-28 13:30:00', '2026-12-28 16:30:00', 'Zoom Webinar Enterprise (Online)',                 'Zoom Webinar',          500, 'Peserta', 0.00,     'published', 0),
  (4, 4, 2, 'Kompetisi UI/UX Hackathon Nasional',          'kompetisi-ui-ux-hackathon-nasional',          'Kompetisi maraton 24 jam merancang solusi produk digital inklusif untuk layanan publik dan UMKM bersama mentor industri.',   NULL, '2027-01-10 08:30:00', '2027-01-11 17:00:00', 'Auditorium Teknologi Bandung',                     'Auditorium Bandung',     50, 'Tim',     75000.00, 'published', 0),
  (5, 1, 1, 'Seminar Cloud Native & DevOps Summit',        'seminar-cloud-native-devops-summit',          'Forum praktisi cloud engineering membahas Kubernetes production scale, observability pipeline, dan FinOps enterprise.',      NULL, '2026-11-15 08:00:00', '2026-11-15 17:00:00', 'Grand Ballroom Sudirman, Jakarta',                 'Grand Ballroom',        180, 'Peserta', 0.00,     'closed',    0);

INSERT IGNORE INTO registrations (id, event_id, user_id, ticket_code, tier, tier_badge, status, payment_status, registered_at, cancelled_at) VALUES
  -- Event 1 (Gate Ready: 1 sudah check-in, 1 siap scan check-in, 1 dibatalkan)
  (1, 1, 3, 'EVN-2026-A7K9Q2', 'Profesional (Full Access)', 'TIER VIP',      'confirmed', 'free',           '2026-12-01 10:15:00', NULL),
  (2, 1, 4, 'EVN-2026-T4R9P1', 'Reguler Attendee',          'REGULER',       'confirmed', 'free',           '2026-12-02 14:22:00', NULL),
  (3, 1, 5, 'EVN-2026-X1Y7W4', 'Reguler Attendee',          'REGULER',       'cancelled', 'free',           '2026-12-03 17:40:00', '2026-12-04 09:00:00'),
  -- Event 2 (Workshop dengan pembayaran simulasi)
  (4, 2, 3, 'EVN-2026-W2U8K4', 'Workshop Practitioner',     'WORKSHOP',      'confirmed', 'simulated_paid', '2026-12-04 09:30:00', NULL),
  (5, 2, 5, 'EVN-2026-W5D1Q7', 'Akademisi / Mahasiswa',     'AKADEMISI',     'confirmed', 'simulated_paid', '2026-12-04 10:05:00', NULL),
  -- Event 3 (Webinar Online)
  (6, 3, 4, 'EVN-2026-S4C7N2', 'Online Attendee',           'ONLINE PASS',   'confirmed', 'free',           '2026-12-05 11:10:00', NULL),
  -- Event 4 (Kompetisi)
  (7, 4, 5, 'EVN-2026-H3T6V8', 'Tim Finalis',               'TIM HACKATHON', 'confirmed', 'simulated_paid', '2026-12-06 13:20:00', NULL),
  -- Event 5 (Historis / Closed)
  (8, 5, 3, 'EVN-2026-D1N8X5', 'Profesional (Full Access)', 'TIER VIP',      'confirmed', 'free',           '2026-11-01 10:00:00', NULL),
  (9, 5, 4, 'EVN-2026-D6K2R4', 'Reguler Attendee',          'REGULER',       'confirmed', 'free',           '2026-11-02 11:30:00', NULL);

INSERT IGNORE INTO checkins (id, registration_id, officer_id, method, checked_in_at, notes) VALUES
  (1, 1, 1, 'qr_scan', '2026-12-20 08:15:00', 'Check-in gate utama berhasil'),
  (2, 8, 1, 'qr_scan', '2026-11-15 08:12:00', 'Check-in peserta VIP'),
  (3, 9, 2, 'manual',  '2026-11-15 08:26:00', 'Verifikasi manual meja registrasi');

INSERT IGNORE INTO scan_logs (id, event_id, registration_id, officer_id, scanned_code, outcome, message, scanned_at) VALUES
  (1, 1, 1, 1, 'EVN-2026-A7K9Q2', 'BERHASIL',      'Tiket valid. Peserta diizinkan masuk ke Hall Utama.',                  '2026-12-20 08:15:00'),
  (2, 1, 1, 2, 'EVN-2026-A7K9Q2', 'SUDAH_DIPAKAI', 'Tiket sudah digunakan check-in pada 08:15 WIB. Check-in ganda ditolak.', '2026-12-20 08:20:00'),
  (3, 1, 3, 2, 'EVN-2026-X1Y7W4', 'DIBATALKAN',    'Tiket ini telah dibatalkan dan tidak berlaku untuk masuk venue.',        '2026-12-20 08:25:00');

-- ============================================================================
-- TRIGGERS PENEGAKAN ATURAN BISNIS DI LEVEL DATABASE
-- (Dibuat setelah seed data historis agar data event 'closed' tetap valid)
-- ============================================================================

DELIMITER $$

DROP TRIGGER IF EXISTS trg_registrations_before_insert $$
CREATE TRIGGER trg_registrations_before_insert
BEFORE INSERT ON registrations
FOR EACH ROW
BEGIN
  DECLARE v_quota INT UNSIGNED;
  DECLARE v_event_status VARCHAR(20);
  DECLARE v_active_count INT UNSIGNED;

  IF NEW.status IN ('pending', 'confirmed') THEN
    SELECT quota, status
      INTO v_quota, v_event_status
    FROM events
    WHERE id = NEW.event_id;

    IF v_event_status IS NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Pendaftaran ditolak: event tidak ditemukan.';
    END IF;

    IF v_event_status <> 'published' THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Pendaftaran ditolak: event belum dibuka atau sudah ditutup.';
    END IF;

    SELECT COUNT(*)
      INTO v_active_count
    FROM registrations
    WHERE event_id = NEW.event_id
      AND status IN ('pending', 'confirmed');

    IF v_active_count >= v_quota THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Pendaftaran ditolak: kuota event sudah penuh.';
    END IF;
  END IF;

  IF NEW.status = 'cancelled' AND NEW.cancelled_at IS NULL THEN
    SET NEW.cancelled_at = NOW();
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_registrations_before_update $$
CREATE TRIGGER trg_registrations_before_update
BEFORE UPDATE ON registrations
FOR EACH ROW
BEGIN
  DECLARE v_quota INT UNSIGNED;
  DECLARE v_event_status VARCHAR(20);
  DECLARE v_active_count INT UNSIGNED;

  -- Jika status diaktifkan kembali dari cancelled ke pending/confirmed, cek ulang kuota & status event
  IF OLD.status = 'cancelled' AND NEW.status IN ('pending', 'confirmed') THEN
    SELECT quota, status
      INTO v_quota, v_event_status
    FROM events
    WHERE id = NEW.event_id;

    IF v_event_status <> 'published' THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Aktivasi pendaftaran ditolak: event tidak dalam status published.';
    END IF;

    SELECT COUNT(*)
      INTO v_active_count
    FROM registrations
    WHERE event_id = NEW.event_id
      AND status IN ('pending', 'confirmed')
      AND id <> OLD.id;

    IF v_active_count >= v_quota THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Aktivasi pendaftaran ditolak: kuota event sudah penuh.';
    END IF;

    SET NEW.cancelled_at = NULL;
  END IF;

  IF OLD.status <> 'cancelled' AND NEW.status = 'cancelled' AND NEW.cancelled_at IS NULL THEN
    SET NEW.cancelled_at = NOW();
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_checkins_before_insert $$
CREATE TRIGGER trg_checkins_before_insert
BEFORE INSERT ON checkins
FOR EACH ROW
BEGIN
  DECLARE v_reg_status VARCHAR(20);

  SELECT status
    INTO v_reg_status
  FROM registrations
  WHERE id = NEW.registration_id;

  IF v_reg_status IS NULL OR v_reg_status <> 'confirmed' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Check-in ditolak: tiket tidak valid atau pendaftaran tidak berstatus confirmed.';
  END IF;
END $$

DELIMITER ;
