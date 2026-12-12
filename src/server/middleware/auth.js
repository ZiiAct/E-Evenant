import crypto from 'node:crypto'
import pool from '../db.js'

export const SESSION_COOKIE_NAME = 'evenant_session'

/**
 * Hash a raw session token using SHA-256 hex digest (64 chars matching CHAR(64)).
 */
export function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex')
}

/**
 * Build session cookie options aligned with HTTP local dev and HTTPS behind reverse proxy.
 */
export function getSessionCookieOptions(req, maxAgeMs) {
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https'),
    path: '/',
  }

  if (typeof maxAgeMs === 'number') {
    options.maxAge = maxAgeMs
  }

  return options
}

/**
 * Fetch all registration ticket codes owned by a user ordered by most recent.
 */
export async function fetchUserTicketCodes(userId) {
  const [rows] = await pool.execute(
    'SELECT ticket_code FROM registrations WHERE user_id = ? ORDER BY registered_at DESC',
    [userId]
  )
  return rows.map((row) => row.ticket_code)
}

/**
 * Map a database user row and ticket codes into the public API user payload.
 */
export function formatSessionUser(row, ticketCodes = []) {
  return {
    id: Number(row.id),
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    jobTitle: row.job_title ?? null,
    phoneNumber: row.phone_number ?? null,
    profilePictureUrl: row.profile_picture_url ?? null,
    ticketCodes,
  }
}

/**
 * Resolve the currently authenticated active user from the session cookie.
 */
export async function resolveSessionUser(req) {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME]
  if (!rawToken || typeof rawToken !== 'string') {
    return null
  }

  const tokenHash = hashSessionToken(rawToken)
  const [rows] = await pool.execute(
    `SELECT
       u.id,
       u.username,
       u.full_name,
       u.email,
       u.role,
       u.job_title,
       u.phone_number,
       u.profile_picture_url
     FROM user_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.revoked_at IS NULL
       AND s.expires_at > NOW()
       AND u.is_active = 1
     LIMIT 1`,
    [tokenHash]
  )

  if (rows.length === 0) {
    return null
  }

  const userRow = rows[0]
  const ticketCodes = await fetchUserTicketCodes(userRow.id)
  return formatSessionUser(userRow, ticketCodes)
}

/**
 * Express middleware requiring a valid authenticated session.
 */
export async function requireAuth(req, res, next) {
  try {
    const user = await resolveSessionUser(req)
    if (!user) {
      res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req))
      return res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk kembali.' })
    }

    req.user = user
    return next()
  } catch (error) {
    console.error('[requireAuth] error:', error.message)
    return res.status(500).json({ error: 'Gagal memverifikasi sesi autentikasi.' })
  }
}

/**
 * Express middleware restricting access to users holding one of the allowed roles.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Anda tidak memiliki izin untuk mengakses fitur ini.' })
    }

    return next()
  }
}
