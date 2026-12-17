import crypto from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import pool from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const createRegistrationSchema = z.object({
  eventId: z.coerce.number().int().positive('ID event tidak valid.'),
})

/**
 * Generate a unique ticket code bound to a specific (eventId, userId) pair (<= 32 chars).
 */
function generateUniqueUserEventTicketCode(eventId, userId) {
  const nonce = crypto.randomBytes(3).toString('hex').toUpperCase()
  const digest = crypto
    .createHash('sha256')
    .update(`${eventId}:${userId}:${Date.now()}:${nonce}`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase()

  const candidate = `EVN-E${eventId}-U${userId}-${digest}`
  if (candidate.length <= 32) {
    return candidate
  }
  const pairHash = crypto
    .createHash('sha256')
    .update(`${eventId}:${userId}`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase()
  return `EVN-${pairHash}-${digest}`
}

const registrationsRouter = Router()

registrationsRouter.use(requireAuth)

registrationsRouter.get('/my', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         r.id AS registration_id,
         r.event_id,
         r.user_id,
         r.ticket_code,
         r.tier,
         r.tier_badge,
         r.status,
         r.registered_at,
         e.title AS event_title,
         e.start_at AS event_start_at,
         e.location AS event_location,
         c.id AS checkin_id,
         c.checked_in_at
       FROM registrations r
       INNER JOIN events e ON e.id = r.event_id
       LEFT JOIN checkins c ON c.registration_id = r.id
       WHERE r.user_id = ?
       ORDER BY r.registered_at DESC, r.id DESC`,
      [req.user.id]
    )

    const data = rows.map((row) => ({
      registrationId: String(row.registration_id),
      eventId: String(row.event_id),
      userId: String(row.user_id),
      ticketCode: row.ticket_code,
      tier: row.tier,
      tierBadge: row.tier_badge,
      status: row.status,
      registeredAt: row.registered_at,
      eventTitle: row.event_title,
      eventStartAt: row.event_start_at,
      eventLocation: row.event_location,
      isCheckedIn: Boolean(row.checkin_id),
      checkedInAt: row.checked_in_at || null,
    }))

    return res.status(200).json({ data })
  } catch (error) {
    console.error('[GET /api/registrations/my] error:', error.message)
    return res.status(500).json({ error: 'Gagal mengambil data tiket Anda.' })
  }
})

registrationsRouter.post('/', async (req, res) => {
  const parsed = createRegistrationSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Data pendaftaran tidak valid.',
    })
  }

  const { eventId } = parsed.data
  const userId = req.user.id

  let conn
  try {
    conn = await pool.getConnection()
    await conn.beginTransaction()

    const [eventRows] = await conn.execute(
      `SELECT id, title, quota, ticket_price, status
       FROM events
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [eventId]
    )

    if (eventRows.length === 0) {
      await conn.rollback()
      return res.status(404).json({ error: 'Event tidak ditemukan.' })
    }

    const event = eventRows[0]
    if (event.status !== 'published') {
      await conn.rollback()
      return res.status(400).json({ error: 'Pendaftaran untuk event ini sedang ditutup.' })
    }

    const [existingRows] = await conn.execute(
      `SELECT id
       FROM registrations
       WHERE event_id = ? AND user_id = ? AND active_slot = 1
       LIMIT 1`,
      [eventId, userId]
    )

    if (existingRows.length > 0) {
      await conn.rollback()
      return res.status(409).json({ error: 'Anda sudah terdaftar pada event ini.' })
    }

    const [countRows] = await conn.execute(
      `SELECT COUNT(*) AS active_count
       FROM registrations
       WHERE event_id = ? AND active_slot = 1`,
      [eventId]
    )

    if (Number(countRows[0].active_count) >= Number(event.quota)) {
      await conn.rollback()
      return res.status(409).json({ error: 'Kuota peserta untuk event ini sudah penuh.' })
    }

    const ticketCode = generateUniqueUserEventTicketCode(eventId, userId)
    const paymentStatus = Number(event.ticket_price) > 0 ? 'simulated_paid' : 'free'

    const [insertResult] = await conn.execute(
      `INSERT INTO registrations (event_id, user_id, ticket_code, tier, tier_badge, status, payment_status)
       VALUES (?, ?, ?, 'Reguler Attendee', 'REGULER', 'confirmed', ?)`,
      [eventId, userId, ticketCode, paymentStatus]
    )

    await conn.commit()

    return res.status(201).json({
      registration: {
        registrationId: String(insertResult.insertId),
        eventId: String(eventId),
        userId: String(userId),
        ticketCode,
        tier: 'Reguler Attendee',
        tierBadge: 'REGULER',
        status: 'confirmed',
      },
    })
  } catch (error) {
    if (conn) {
      await conn.rollback().catch(() => {})
    }
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Anda sudah terdaftar pada event ini.' })
    }
    console.error('[POST /api/registrations] error:', error.message)
    return res.status(500).json({ error: 'Gagal mendaftar ke event.' })
  } finally {
    if (conn) {
      conn.release()
    }
  }
})

registrationsRouter.post('/:id/cancel', async (req, res) => {
  const registrationId = Number(req.params.id)
  if (!Number.isInteger(registrationId) || registrationId <= 0) {
    return res.status(400).json({ error: 'ID pendaftaran tidak valid.' })
  }

  try {
    const [chkRows] = await pool.execute(
      'SELECT id FROM checkins WHERE registration_id = ? LIMIT 1',
      [registrationId]
    )
    if (chkRows.length > 0) {
      return res.status(400).json({
        error: 'Tiket yang sudah digunakan check-in tidak dapat dibatalkan.',
      })
    }

    const [result] = await pool.execute(
      `UPDATE registrations
       SET status = 'cancelled', cancelled_at = NOW()
       WHERE id = ? AND user_id = ? AND status != 'cancelled'`,
      [registrationId, req.user.id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' })
    }

    return res.status(200).json({ message: 'Pendaftaran berhasil dibatalkan.' })
  } catch (error) {
    console.error('[POST /api/registrations/:id/cancel] error:', error.message)
    return res.status(500).json({ error: 'Gagal membatalkan pendaftaran.' })
  }
})

export default registrationsRouter
