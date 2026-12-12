import { z } from 'zod'

export const loginPayloadSchema = z.object({
  identifier: z
    .string({ error: 'Email atau username wajib diisi.' })
    .trim()
    .min(3, 'Email atau username minimal 3 karakter.')
    .max(150, 'Email atau username maksimal 150 karakter.'),
  password: z
    .string({ error: 'Password wajib diisi.' })
    .min(8, 'Password minimal 8 karakter.')
    .max(128, 'Password maksimal 128 karakter.'),
  rememberMe: z.boolean().optional().default(false),
})
