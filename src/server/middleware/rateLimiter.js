import { rateLimit } from 'express-rate-limit'

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Terlalu banyak percobaan login gagal. Silakan coba lagi dalam 15 menit.',
      code: 'RATE_LIMITED',
    })
  },
})

export const registerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Terlalu banyak percobaan pendaftaran. Silakan coba lagi dalam 15 menit.',
      code: 'RATE_LIMITED',
    })
  },
})
