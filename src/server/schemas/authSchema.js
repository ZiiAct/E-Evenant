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

const optionalPassword = z
  .string()
  .max(128, 'Password maksimal 128 karakter.')
  .optional()
  .transform((value) => value || undefined)

export const profileUpdatePayloadSchema = z
  .object({
    fullName: z
      .string({ error: 'Nama lengkap wajib diisi.' })
      .trim()
      .min(1, 'Nama lengkap wajib diisi.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    username: z
      .string({ error: 'Username wajib diisi.' })
      .trim()
      .min(3, 'Username minimal 3 karakter.')
      .max(60, 'Username maksimal 60 karakter.')
      .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung.'),
    email: z
      .string({ error: 'Email wajib diisi.' })
      .trim()
      .max(150, 'Email maksimal 150 karakter.')
      .pipe(z.email('Masukkan alamat email yang valid.')),
    phoneNumber: z
      .string()
      .trim()
      .max(25, 'Nomor telepon maksimal 25 karakter.')
      .optional()
      .transform((value) => value || null),
    currentPassword: optionalPassword,
    newPassword: optionalPassword.refine(
      (value) => !value || value.length >= 8,
      'Password baru minimal 8 karakter.'
    ),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword && !data.currentPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['currentPassword'],
        message: 'Masukkan password lama untuk mengganti password.',
      })
    }
  })
