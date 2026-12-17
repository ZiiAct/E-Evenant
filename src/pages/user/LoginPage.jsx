import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, User } from 'lucide-react'
import Toast from '../../components/Toast'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'
import { loginSchema } from '../../schemas/authSchema'
import './LoginPage.css'

function getSafeRedirectPath(userRole, fromLocation) {
  const pathname = fromLocation?.pathname
  if (userRole === 'organizer') {
    if (pathname && pathname.startsWith('/organizer')) {
      return pathname
    }
    return '/organizer/dashboard'
  }
  if (
    pathname &&
    !pathname.startsWith('/organizer') &&
    pathname !== '/login' &&
    pathname !== '/register'
  ) {
    return pathname
  }
  return '/'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isLoading, login } = useAuth()
  const { showToast } = useOrganizer()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: false,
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
      const loggedUser = await login(values)
      showToast(`Berhasil masuk sebagai ${loggedUser.fullName}.`)
      const targetPath = getSafeRedirectPath(
        loggedUser.role,
        location.state?.from
      )
      navigate(targetPath, { replace: true })
    } catch (err) {
      if (err?.fieldErrors?.identifier?.[0]) {
        setError('identifier', {
          type: 'server',
          message: err.fieldErrors.identifier[0],
        })
      }
      if (err?.fieldErrors?.password?.[0]) {
        setError('password', {
          type: 'server',
          message: err.fieldErrors.password[0],
        })
      }
      setError('root.serverError', {
        type: 'server',
        message: err?.message || 'Gagal masuk. Silakan coba lagi.',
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
          <p className="auth-hero-eyebrow">Portal Terpadu</p>
          <h1>Selamat datang kembali.</h1>
          <p className="auth-hero-desc">
            Masuk dengan satu akun untuk mengakses tiket digital peserta maupun
            mengelola acara, kuota, dan check-in gerbang di Panel Organizer.
          </p>
        </div>

        <div className="auth-hero-highlights">
          <span className="auth-highlight-pill">Tiket Digital QR</span>
          <span className="auth-highlight-pill">Check-in Real-Time</span>
          <span className="auth-highlight-pill">Akses Berbasis Role</span>
        </div>
      </section>

      <section className="auth-form-panel" aria-label="Form Login">
        <div className="auth-form-inner">
          <h2 className="auth-form-title">Masuk</h2>
          <p className="auth-form-subtitle">
            Masukkan email atau username akun E-Evenant Anda.
          </p>

          {errors.root?.serverError?.message && (
            <div className="auth-server-alert" role="alert">
              {errors.root.serverError.message}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="identifier" className="auth-label">
                Email atau Username
              </label>
              <div
                className={`auth-input-box ${errors.identifier ? 'has-error' : ''}`}
              >
                <span className="auth-input-icon" aria-hidden="true">
                  <User size={17} />
                </span>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="peserta1 atau admin1@e-evenant.test"
                  aria-invalid={Boolean(errors.identifier)}
                  {...register('identifier')}
                />
              </div>
              {errors.identifier && (
                <span className="auth-field-error" role="alert">
                  {errors.identifier.message}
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
                  autoComplete="current-password"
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

            <div className="auth-meta-row">
              <label className="auth-remember">
                <input type="checkbox" {...register('rememberMe')} />
                <span>Ingat saya (7 hari)</span>
              </label>
              <button
                type="button"
                className="auth-forgot-btn"
                onClick={() =>
                  showToast(
                    'Hubungi administrator E-Evenant untuk reset password akun Anda.',
                    'warning'
                  )
                }
              >
                Lupa password?
              </button>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Memverifikasi...' : 'Masuk'}
            </button>

            <p className="auth-switch-note">
              Belum punya akun?{' '}
              <Link to="/register" className="auth-switch-link">
                Daftar sekarang
              </Link>
            </p>
          </form>

          <p className="auth-footer-note">
            Hak akses <strong>Peserta</strong> &amp; <strong>Organizer</strong>{' '}
            ditentukan otomatis dari database.
          </p>
        </div>
      </section>

      <Toast />
    </div>
  )
}
