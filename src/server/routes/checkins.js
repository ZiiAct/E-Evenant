import { Router } from 'express'
import { z } from 'zod'
import pool from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const verifyPayloadSchema = z.object({
  ticketCode: z
    .string({ error: 'Kode tiket wajib diisi.' })
    .trim()
    .min(1, 'Masukkan kode tiket terlebih dahulu.')
    .max(64, 'Kode tiket maksimal 64 karakter.'),
  eventId: z.coerce.number().int().positive().optional(),
  method: z.enum(['qr_scan', 'manual']).optional().default('manual'),
})

const LOG_STATUS_LABELS = {
  BERHASIL: 'BERHASIL',
  SUDAH_DIPAKAI: 'SUDAH DIPAKAI',
  DIBATALKAN: 'DIBATALKAN',
  SALAH_EVENT: 'SALAH EVENT',
  TIDAK_VALID: 'TIDAK VALID',
}

function formatLogTime(dateValue) {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '--:--'
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

function formatWibTime(dateValue) {
  return `${formatLogTime(dateValue)} WIB`
}

async function insertScanLog(
  conn,
  { eventId, registrationId = null, officerId = null, scannedCode, outcome, message }
) {
  if (!eventId) return null
  const [result] = await conn.execute(
    `INSERT INTO scan_logs (event_id, registration_id, officer_id, scanned_code, outcome, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [eventId, registrationId, officerId, scannedCode, outcome, message.slice(0, 255)]
  )
  return result.insertId
}

const checkinsRouter = Router()

checkinsRouter.use(requireAuth, requireRole('organizer'))

checkinsRouter.get('/logs', async (req, res) => {
  try {
    const rawEventId = req.query.eventId
    const parsedLimit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 50)

    const params = []
    let whereClause = ''
    if (rawEventId !== undefined && rawEventId !== '') {
      const eventId = Number(rawEventId)
      if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ error: 'Parameter eventId tidak valid.' })
      }
      whereClause = 'WHERE sl.event_id = ?'
      params.push(eventId)
    }

    const [rows] = await pool.query(
      `SELECT
         sl.id,
         sl.event_id,
         sl.scanned_code,
         sl.outcome,
         sl.message,
         sl.scanned_at,
         u.full_name AS participant_name
       FROM scan_logs sl
       LEFT JOIN registrations r ON r.id = sl.registration_id
       LEFT JOIN users u ON u.id = r.user_id
       ${whereClause}
       ORDER BY sl.scanned_at DESC, sl.id DESC
       LIMIT ${parsedLimit}`,
      params
    )

    const logs = rows.map((row) => ({
      logId: String(row.id),
      eventId: String(row.event_id),
      time: formatLogTime(row.scanned_at),
      ticketCode: row.scanned_code,
      participantName: row.participant_name || 'Tidak Dikenal',
      status: LOG_STATUS_LABELS[row.outcome] || row.outcome,
      outcome: row.outcome,
    }))

    return res.status(200).json({ data: logs })
  } catch (error) {
    console.error('[GET /api/checkins/logs] error:', error.message)
    return res.status(500).json({ error: 'Gagal mengambil log pemindaian tiket.' })
  }
})

checkinsRouter.post('/verify', async (req, res) => {
  const parsed = verifyPayloadSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Data verifikasi tiket tidak valid.',
    })
  }

  const code = parsed.data.ticketCode.toUpperCase()
  const activeEventId = parsed.data.eventId ?? null
  const method = parsed.data.method
  const officerId = req.user.id
  const officerName = req.user.fullName

  let conn
  try {
    conn = await pool.getConnection()
    await conn.beginTransaction()

    const [regRows] = await conn.execute(
      `SELECT
         r.id AS registration_id,
         r.event_id,
         r.user_id,
         r.ticket_code,
         r.tier,
         r.tier_badge,
         r.status AS registration_status,
         u.full_name AS participant_name,
         u.email AS participant_email,
         e.title AS event_title
       FROM registrations r
       INNER JOIN users u ON u.id = r.user_id
       INNER JOIN events e ON e.id = r.event_id
       WHERE UPPER(r.ticket_code) = ?
       LIMIT 1`,
      [code]
    )

    const nowIso = new Date().toISOString()

    if (regRows.length === 0) {
      const msg = 'Kode tiket tidak ditemukan dalam sistem E-Evenant.'
      const logId = await insertScanLog(conn, {
        eventId: activeEventId,
        officerId,
        scannedCode: code,
        outcome: 'TIDAK_VALID',
        message: msg,
      })
      await conn.commit()

      return res.status(200).json({
        result: {
          outcome: 'INVALID',
          message: msg,
          ticketCode: code,
          checkedAt: nowIso,
          officerName,
        },
        log: logId
          ? {
              logId: String(logId),
              eventId: String(activeEventId),
              time: formatLogTime(nowIso),
              ticketCode: code,
              participantName: 'Tidak Dikenal',
              status: LOG_STATUS_LABELS.TIDAK_VALID,
            }
          : null,
      })
    }

    const reg = regRows[0]
    const participant = {
      userId: String(reg.user_id),
      fullName: reg.participant_name,
      email: reg.participant_email,
    }
    const registration = {
      registrationId: String(reg.registration_id),
      eventId: String(reg.event_id),
      ticketCode: reg.ticket_code,
      tier: reg.tier,
      tierBadge: reg.tier_badge,
      status: reg.registration_status,
    }
    const event = {
      eventId: String(reg.event_id),
      title: reg.event_title,
    }

    if (activeEventId && Number(reg.event_id) !== activeEventId) {
      const msg = `Tiket ini terdaftar untuk "${reg.event_title}", bukan event yang sedang dipilih.`
      const logId = await insertScanLog(conn, {
        eventId: activeEventId,
        registrationId: reg.registration_id,
        officerId,
        scannedCode: reg.ticket_code,
        outcome: 'SALAH_EVENT',
        message: msg,
      })
      await conn.commit()

      return res.status(200).json({
        result: {
          outcome: 'INVALID',
          message: msg,
          ticketCode: reg.ticket_code,
          participant,
          registration,
          event,
          checkedAt: nowIso,
          officerName,
        },
        log: logId
          ? {
              logId: String(logId),
              eventId: String(activeEventId),
              time: formatLogTime(nowIso),
              ticketCode: reg.ticket_code,
              participantName: reg.participant_name,
              status: LOG_STATUS_LABELS.SALAH_EVENT,
            }
          : null,
      })
    }

    if (reg.registration_status === 'cancelled') {
      const msg = 'Tiket ini telah dibatalkan dan tidak berlaku untuk masuk venue.'
      const logId = await insertScanLog(conn, {
        eventId: reg.event_id,
        registrationId: reg.registration_id,
        officerId,
        scannedCode: reg.ticket_code,
        outcome: 'DIBATALKAN',
        message: msg,
      })
      await conn.commit()

      return res.status(200).json({
        result: {
          outcome: 'INVALID',
          message: msg,
          ticketCode: reg.ticket_code,
          participant,
          registration,
          event,
          checkedAt: nowIso,
          officerName,
        },
        log: {
          logId: String(logId),
          eventId: String(reg.event_id),
          time: formatLogTime(nowIso),
          ticketCode: reg.ticket_code,
          participantName: reg.participant_name,
          status: LOG_STATUS_LABELS.DIBATALKAN,
        },
      })
    }

    if (reg.registration_status === 'pending') {
      const msg = 'Pendaftaran tiket ini masih berstatus menunggu konfirmasi.'
      await conn.commit()
      return res.status(200).json({
        result: {
          outcome: 'INVALID',
          message: msg,
          ticketCode: reg.ticket_code,
          participant,
          registration,
          event,
          checkedAt: nowIso,
          officerName,
        },
        log: null,
      })
    }

    const [checkinRows] = await conn.execute(
      `SELECT
         c.id,
         c.checked_in_at,
         u.full_name AS officer_name
       FROM checkins c
       LEFT JOIN users u ON u.id = c.officer_id
       WHERE c.registration_id = ?
       LIMIT 1`,
      [reg.registration_id]
    )

    if (checkinRows.length > 0) {
      const existing = checkinRows[0]
      const msg = `Tiket sudah digunakan check-in pada ${formatWibTime(existing.checked_in_at)}. Pencegahan check-in ganda aktif.`
      const logId = await insertScanLog(conn, {
        eventId: reg.event_id,
        registrationId: reg.registration_id,
        officerId,
        scannedCode: reg.ticket_code,
        outcome: 'SUDAH_DIPAKAI',
        message: msg,
      })
      await conn.commit()

      return res.status(200).json({
        result: {
          outcome: 'DUPLICATE',
          message: msg,
          ticketCode: reg.ticket_code,
          participant,
          registration,
          event,
          checkedAt: new Date(existing.checked_in_at).toISOString(),
          officerName: existing.officer_name || officerName,
        },
        log: {
          logId: String(logId),
          eventId: String(reg.event_id),
          time: formatLogTime(nowIso),
          ticketCode: reg.ticket_code,
          participantName: reg.participant_name,
          status: LOG_STATUS_LABELS.SUDAH_DIPAKAI,
        },
      })
    }

    const checkedAtDate = new Date()
    await conn.execute(
      `INSERT INTO checkins (registration_id, officer_id, method, checked_in_at)
       VALUES (?, ?, ?, ?)`,
      [reg.registration_id, officerId, method, checkedAtDate]
    )

    const successMsg = 'Silakan izinkan peserta masuk ke Main Hall'
    const logId = await insertScanLog(conn, {
      eventId: reg.event_id,
      registrationId: reg.registration_id,
      officerId,
      scannedCode: reg.ticket_code,
      outcome: 'BERHASIL',
      message: successMsg,
    })

    await conn.commit()

    return res.status(200).json({
      result: {
        outcome: 'SUCCESS',
        message: successMsg,
        ticketCode: reg.ticket_code,
        participant,
        registration,
        event,
        checkedAt: checkedAtDate.toISOString(),
        officerName,
      },
      log: {
        logId: String(logId),
        eventId: String(reg.event_id),
        time: formatLogTime(checkedAtDate),
        ticketCode: reg.ticket_code,
        participantName: reg.participant_name,
        status: LOG_STATUS_LABELS.BERHASIL,
      },
    })
  } catch (error) {
    if (conn) {
      await conn.rollback().catch(() => {})
    }
    console.error('[POST /api/checkins/verify] error:', error.message)
    return res.status(500).json({ error: 'Terjadi kesalahan pada server saat validasi tiket.' })
  } finally {
    if (conn) {
      conn.release()
    }
  }
})

export default checkinsRouter
