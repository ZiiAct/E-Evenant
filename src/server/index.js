import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cookieParser from 'cookie-parser'
import pool, { checkDbConnection } from './db.js'
import authRouter from './routes/auth.js'
import checkinsRouter from './routes/checkins.js'
import registrationsRouter from './routes/registrations.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../../dist')

const app = express()
const port = Number(process.env.PORT || 3000)

app.set('trust proxy', 1)
app.use(express.json())
app.use(cookieParser())

// Structured stdout request logging for `docker logs`
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const durationMs = Date.now() - start
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`
    )
  })
  next()
})

app.get('/api/health', async (_req, res) => {
  try {
    await checkDbConnection()
    res.status(200).json({
      status: 'ok',
      service: 'e-evenant',
      database: 'connected',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[healthcheck] database error:', error.message)
    res.status(503).json({
      status: 'degraded',
      service: 'e-evenant',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    })
  }
})

app.get('/api/events', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         event_id AS id,
         title,
         slug,
         category_id,
         category_name AS category,
         organizer_id,
         organizer_name,
         start_at,
         end_at,
         location,
         venue_short,
         quota,
         unit_label,
         ticket_price,
         status,
         gate_ready,
         confirmed_count,
         cancelled_count,
         checked_in_count,
         remaining_quota,
         occupancy_rate_pct,
         attendance_rate_pct
       FROM v_event_report_summary
       ORDER BY start_at ASC`
    )
    res.json({ data: rows })
  } catch (error) {
    console.error('[GET /api/events] error:', error.message)
    res.status(500).json({ error: 'Gagal mengambil data event dari database.' })
  }
})

app.use('/api/auth', authRouter)
app.use('/api/checkins', checkinsRouter)
app.use('/api/registrations', registrationsRouter)

// Serve built React frontend in production / Docker container
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))

  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      return next()
    }
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' })
})

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`[e-evenant] Server berjalan di port ${port} (NODE_ENV=${process.env.NODE_ENV || 'development'})`)
})

function shutdown(signal) {
  console.log(`[e-evenant] Menerima ${signal}, menutup server dengan aman...`)
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
