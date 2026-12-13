import { z } from 'zod'

export const profileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Nama lengkap wajib diisi.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    username: z
      .string()
      .trim()
      .min(3, 'Username minimal 3 karakter.')
      .max(60, 'Username maksimal 60 karakter.')
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        'Username hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung.'
      ),
    email: z
      .string()
      .trim()
      .max(150, 'Email maksimal 150 karakter.')
      .pipe(z.email('Masukkan alamat email yang valid.')),
    phoneNumber: z
      .string()
      .trim()
      .max(25, 'Nomor telepon maksimal 25 karakter.'),
    currentPassword: z.string().max(128, 'Password maksimal 128 karakter.'),
    newPassword: z
      .string()
      .max(128, 'Password maksimal 128 karakter.')
      .refine(
        (value) => !value || value.length >= 8,
        'Password baru minimal 8 karakter.'
      ),
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword && !data.currentPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['currentPassword'],
        message: 'Masukkan password lama untuk mengganti password.',
      })
    }
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Konfirmasi password baru tidak cocok.',
      })
    }
  })
