import { z } from 'zod'

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email atau username wajib diisi.')
    .min(3, 'Minimal 3 karakter.')
    .max(150, 'Maksimal 150 karakter.')
    .refine(
      (val) => !/\s/.test(val),
      'Email atau username tidak boleh mengandung spasi.'
    )
    .refine(
      (val) =>
        val.includes('@')
          ? z.email().safeParse(val).success
          : /^[a-zA-Z0-9._-]+$/.test(val),
      'Masukkan format email atau username yang valid.'
    ),
  password: z
    .string()
    .min(1, 'Password wajib diisi.')
    .min(8, 'Password minimal 8 karakter.')
    .max(128, 'Password maksimal 128 karakter.'),
  rememberMe: z.boolean().default(false),
})

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Nama lengkap wajib diisi.')
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    username: z
      .string()
      .trim()
      .min(1, 'Username wajib diisi.')
      .min(3, 'Username minimal 3 karakter.')
      .max(60, 'Username maksimal 60 karakter.')
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.'
      ),
    email: z
      .string()
      .trim()
      .min(1, 'Email wajib diisi.')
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
      .string()
      .min(1, 'Password wajib diisi.')
      .min(8, 'Password minimal 8 karakter.')
      .max(128, 'Password maksimal 128 karakter.'),
    confirmPassword: z
      .string()
      .min(1, 'Konfirmasi password wajib diisi.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok.',
    path: ['confirmPassword'],
  })
