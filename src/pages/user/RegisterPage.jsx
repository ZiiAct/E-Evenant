import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AtSign, Lock, Mail, Phone, User } from 'lucide-react'
import Toast from '../../components/Toast'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'
import { registerSchema } from '../../schemas/authSchema'
import './LoginPage.css'

const SERVER_FIELDS = [
  'fullName',
  'username',
  'email',
  'phoneNumber',
  'password',
  'confirmPassword',
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const { user, isLoading, register: registerAccount } = useAuth()
  const { showToast } = useOrganizer()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      username: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    },
  })

  if (!isLoading && user) {
    return (
      <Navigate
        to={user.role === 'organizer' ? '/organizer/dashboard' : '/'}
        replace
      />
    )
  }

  const onSubmit = async (values) => {
    clearErrors('root.serverError')
    try {
      const newUser = await registerAccount(values)
      showToast(`Selamat datang, ${newUser.fullName}! Akun berhasil dibuat.`)
      navigate('/', { replace: true })
    } catch (err) {
      if (err?.fieldErrors) {
        for (const field of SERVER_FIELDS) {
          const msg = err.fieldErrors[field]?.[0]
          if (msg) {
            setError(field, { type: 'server', message: msg })
          }
        }
      }
      setError('root.serverError', {
        type: 'server',
        message: err?.message || 'Gagal mendaftar. Silakan coba lagi.',
      })
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-hero" aria-label="E-Evenant Portal">
        <div className="auth-ring auth-ring-top" aria-hidden="true" />
        <div className="auth-ring auth-ring-bottom" aria-hidden="true" />
        <div className="auth-ring auth-ring-accent" aria-hidden="true" />

        <div className="auth-brand">
          <span className="auth-brand-name">E-Evenant</span>
          <span className="auth-brand-tag">Event &amp; Seminar</span>
        </div>

        <div className="auth-hero-content">
          <p className="auth-hero-eyebrow">Pendaftaran Peserta</p>
          <h1>Mulai jelajahi event kampus &amp; seminar.</h1>
          <p className="auth-hero-desc">
            Buat akun peserta E-Evenant untuk mendaftar seminar, menyimpan event
            favorit ke wishlist, dan mengakses tiket QR digital secara instan.
          </p>
        </div>

        <div className="auth-hero-highlights">
          <span className="auth-highlight-pill">Registrasi Cepat</span>
          <span className="auth-highlight-pill">Tiket Digital QR</span>
          <span className="auth-highlight-pill">Wishlist Event</span>
        </div>
      </section>

      <section className="auth-form-panel" aria-label="Form Registrasi">
        <div className="auth-form-inner">
          <h2 className="auth-form-title">Buat Akun</h2>
          <p className="auth-form-subtitle">
            Lengkapi data di bawah untuk mendaftar sebagai peserta.
          </p>

          {errors.root?.serverError?.message && (
            <div className="auth-server-alert" role="alert">
              {errors.root.serverError.message}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="fullName" className="auth-label">
                Nama Lengkap
              </label>
              <div
                className={`auth-input-box ${errors.fullName ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <User size={17} />
                </span>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Budi Santoso"
                  aria-invalid={Boolean(errors.fullName)}
                  {...register('fullName')}
                />
              </div>
              {errors.fullName && (
                <span className="auth-field-error" role="alert">
                  {errors.fullName.message}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="username" className="auth-label">
                Username
              </label>
              <div
                className={`auth-input-box ${errors.username ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <AtSign size={17} />
                </span>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Contoh: budi_santoso"
                  aria-invalid={Boolean(errors.username)}
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <span className="auth-field-error" role="alert">
                  {errors.username.message}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="email" className="auth-label">
                Email
              </label>
              <div
                className={`auth-input-box ${errors.email ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <Mail size={17} />
                </span>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <span className="auth-field-error" role="alert">
                  {errors.email.message}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="phoneNumber" className="auth-label">
                Nomor Telepon <span className="auth-label-optional">(opsional)</span>
              </label>
              <div
                className={`auth-input-box ${errors.phoneNumber ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <Phone size={17} />
                </span>
                <input
                  id="phoneNumber"
                  type="tel"
                  autoComplete="tel"
                  placeholder="081234567890"
                  aria-invalid={Boolean(errors.phoneNumber)}
                  {...register('phoneNumber')}
                />
              </div>
              {errors.phoneNumber && (
                <span className="auth-field-error" role="alert">
                  {errors.phoneNumber.message}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="password" className="auth-label">
                Password
              </label>
              <div
                className={`auth-input-box has-toggle ${errors.password ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                <button
                  type="button"
                  className="auth-show-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
              {errors.password && (
                <span className="auth-field-error" role="alert">
                  {errors.password.message}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="confirmPassword" className="auth-label">
                Konfirmasi Password
              </label>
              <div
                className={`auth-input-box has-toggle ${errors.confirmPassword ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Ulangi password Anda"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  {...register('confirmPassword')}
                />
                <button
                  type="button"
                  className="auth-show-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Sembunyikan konfirmasi password'
                      : 'Tampilkan konfirmasi password'
                  }
                >
                  {showConfirmPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="auth-field-error" role="alert">
                  {errors.confirmPassword.message}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Mendaftarkan...' : 'Daftar'}
            </button>

            <p className="auth-switch-note">
              Sudah punya akun?{' '}
              <Link to="/login" className="auth-switch-link">
                Masuk di sini
              </Link>
            </p>
          </form>
        </div>
      </section>

      <Toast />
    </div>
  )
}
