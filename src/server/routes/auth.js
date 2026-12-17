import crypto from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import pool from '../db.js'
import { loginPayloadSchema, registerPayloadSchema } from '../schemas/authSchema.js'
import { loginRateLimiter, registerRateLimiter } from '../middleware/rateLimiter.js'
import {
  SESSION_COOKIE_NAME,
  fetchUserTicketCodes,
  formatSessionUser,
  getSessionCookieOptions,
  hashSessionToken,
  resolveSessionUser,
} from '../middleware/auth.js'

const DUMMY_BCRYPT_HASH = '$2b$10$Mamffy1WVFjI1WzBH49NrOUziom88Djvv5h/DdCJ9.zbQ80l569eS'
const ONE_DAY_MS = 24 * 60 * 60 * 1000
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

const authRouter = Router()

/**
 * Create a new database session for a user and attach the session cookie.
 */
async function createSessionAndSetCookie(req, res, userId, rememberMe = false) {
  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = hashSessionToken(rawToken)
  const maxAgeMs = rememberMe ? SEVEN_DAYS_MS : ONE_DAY_MS
  const expiresAt = new Date(Date.now() + maxAgeMs)
  const ipAddress = (req.ip || '').slice(0, 45) || null
  const userAgent = (req.get('user-agent') || '').slice(0, 255) || null

  await pool.execute(
    `INSERT INTO user_sessions (user_id, token_hash, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, tokenHash, ipAddress, userAgent, expiresAt]
  )

  res.cookie(SESSION_COOKIE_NAME, rawToken, getSessionCookieOptions(req, maxAgeMs))
}

authRouter.post('/register', registerRateLimiter, async (req, res) => {
  try {
    const parsed = registerPayloadSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Data pendaftaran tidak valid.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      })
    }

    const { fullName, username, email, phoneNumber, password } = parsed.data
    const normalizedPhone = phoneNumber ? phoneNumber : null

    const [existing] = await pool.execute(
      `SELECT email, username
       FROM users
       WHERE LOWER(email) = LOWER(?)
          OR LOWER(username) = LOWER(?)
       LIMIT 2`,
      [email, username]
    )

    if (existing.length > 0) {
      const fieldErrors = {}
      for (const row of existing) {
        if (row.email.toLowerCase() === email.toLowerCase()) {
          fieldErrors.email = ['Email sudah terdaftar.']
        }
        if (row.username.toLowerCase() === username.toLowerCase()) {
          fieldErrors.username = ['Username sudah digunakan.']
        }
      }
      return res.status(409).json({
        error: 'Email atau username sudah digunakan.',
        fieldErrors,
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const [insertResult] = await pool.execute(
      `INSERT INTO users (username, full_name, email, password_hash, role, phone_number, is_active)
       VALUES (?, ?, ?, ?, 'participant', ?, 1)`,
      [username, fullName, email, passwordHash, normalizedPhone]
    )

    const userRow = {
      id: insertResult.insertId,
      username,
      full_name: fullName,
      email,
      role: 'participant',
      job_title: null,
      phone_number: normalizedPhone,
      profile_picture_url: null,
    }

    await createSessionAndSetCookie(req, res, userRow.id, false)

    return res.status(201).json({
      user: formatSessionUser(userRow, []),
    })
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Email atau username sudah digunakan.',
      })
    }
    console.error('[POST /api/auth/register] error:', error.message)
    return res.status(500).json({ error: 'Terjadi kesalahan pada server saat proses pendaftaran.' })
  }
})

authRouter.post('/login', loginRateLimiter, async (req, res) => {
  try {
    const parsed = loginPayloadSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Data login tidak valid.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      })
    }

    const { identifier, password, rememberMe } = parsed.data

    const [rows] = await pool.execute(
      `SELECT
         id,
         username,
         full_name,
         email,
         password_hash,
         role,
         job_title,
         phone_number,
         profile_picture_url,
         is_active
       FROM users
       WHERE LOWER(email) = LOWER(?)
          OR LOWER(username) = LOWER(?)
       LIMIT 1`,
      [identifier, identifier]
    )

    if (rows.length === 0) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH)
      return res.status(401).json({ error: 'Email/username atau password salah.' })
    }

    const userRow = rows[0]
    const isPasswordValid = await bcrypt.compare(password, userRow.password_hash)
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Email/username atau password salah.' })
    }

    if (Number(userRow.is_active) !== 1) {
      return res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan. Hubungi penyelenggara.' })
    }

    await createSessionAndSetCookie(req, res, userRow.id, rememberMe)

    const ticketCodes = await fetchUserTicketCodes(userRow.id)

    return res.status(200).json({
      user: formatSessionUser(userRow, ticketCodes),
    })
  } catch (error) {
    console.error('[POST /api/auth/login] error:', error.message)
    return res.status(500).json({ error: 'Terjadi kesalahan pada server saat proses login.' })
  }
})

authRouter.get('/me', async (req, res) => {
  try {
    const user = await resolveSessionUser(req)
    if (!user) {
      res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req))
      return res.status(401).json({ user: null })
    }

    return res.status(200).json({ user })
  } catch (error) {
    console.error('[GET /api/auth/me] error:', error.message)
    return res.status(500).json({ error: 'Gagal memeriksa sesi pengguna.' })
  }
})

authRouter.post('/logout', async (req, res) => {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME]
    if (rawToken && typeof rawToken === 'string') {
      const tokenHash = hashSessionToken(rawToken)
      await pool.execute(
        'UPDATE user_sessions SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL',
        [tokenHash]
      )
    }

    res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req))
    return res.status(200).json({ message: 'Berhasil keluar.' })
  } catch (error) {
    console.error('[POST /api/auth/logout] error:', error.message)
    return res.status(500).json({ error: 'Gagal memproses logout.' })
  }
})

export default authRouter
