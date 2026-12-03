-- Skema inisialisasi database E-Evenant (dijalankan otomatis saat volume MySQL baru dibuat)
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL,
  event_date DATETIME NOT NULL,
  location VARCHAR(150) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO events (title, category, event_date, location, description)
SELECT 'Seminar Pengembangan Aplikasi Web', 'Seminar', '2026-12-15 09:00:00', 'Auditorium Teknik Informatika', 'Seminar praktik terbaik deployment full-stack menggunakan Docker dan VPS.'
WHERE NOT EXISTS (SELECT 1 FROM events LIMIT 1);
