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

export const registerPayloadSchema = z
  .object({
    fullName: z
      .string({ error: 'Nama lengkap wajib diisi.' })
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    username: z
      .string({ error: 'Username wajib diisi.' })
      .trim()
      .min(3, 'Username minimal 3 karakter.')
      .max(60, 'Username maksimal 60 karakter.')
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.'
      ),
    email: z
      .string({ error: 'Email wajib diisi.' })
      .trim()
      .toLowerCase()
      .max(150, 'Email maksimal 150 karakter.')
      .pipe(z.email('Masukkan alamat email yang valid.')),
    phoneNumber: z
      .string()
      .trim()
      .max(25, 'Nomor telepon maksimal 25 karakter.')
      .refine(
        (val) => val === '' || /^[0-9+\-\s()]{8,25}$/.test(val),
        'Nomor telepon tidak valid (8-25 karakter angka).'
      )
      .optional()
      .default(''),
    password: z
      .string({ error: 'Password wajib diisi.' })
      .min(8, 'Password minimal 8 karakter.')
      .max(128, 'Password maksimal 128 karakter.'),
    confirmPassword: z
      .string({ error: 'Konfirmasi password wajib diisi.' })
      .min(1, 'Konfirmasi password wajib diisi.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok.',
    path: ['confirmPassword'],
  })
