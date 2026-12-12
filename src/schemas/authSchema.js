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
