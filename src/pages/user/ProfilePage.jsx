import { useEffect } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'
import { profileSchema } from '../../schemas/profileSchema'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, isLoading, logout, updateProfile } = useAuth()
  const { showToast } = useOrganizer()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      username: '',
      email: '',
      phoneNumber: '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  useEffect(() => {
    if (!user) return
    reset({
      fullName: user.fullName || '',
      username: user.username || '',
      email: user.email || '',
      phoneNumber: user.phoneNumber || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
  }, [user, reset])

  if (isLoading) {
    return (
      <div className="box">
        <p>Memuat profil...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const roleLabel = user.role === 'organizer' ? 'Organizer' : 'Peserta'

  const handleLogout = async () => {
    await logout()
    showToast('Anda telah keluar dari akun.')
    navigate('/login')
  }

  const onSubmit = async (values) => {
    clearErrors('root.serverError')
    try {
      const updatedUser = await updateProfile({
        fullName: values.fullName,
        username: values.username,
        email: values.email,
        phoneNumber: values.phoneNumber,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      reset({
        fullName: updatedUser.fullName,
        username: updatedUser.username,
        email: updatedUser.email,
        phoneNumber: updatedUser.phoneNumber || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      showToast('Profil berhasil diperbarui.')
    } catch (error) {
      Object.entries(error?.fieldErrors || {}).forEach(([field, messages]) => {
        if (messages?.[0]) {
          setError(field, { type: 'server', message: messages[0] })
        }
      })
      setError('root.serverError', {
        type: 'server',
        message: error?.message || 'Gagal memperbarui profil.',
      })
    }
  }

  return (
    <div className="box" style={{ maxWidth: 720 }}>
      <h1>Profil</h1>
      <span className="role-badge">{roleLabel}</span>
      {user.jobTitle && <small>Jabatan: {user.jobTitle}</small>}

      <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
        {errors.root?.serverError?.message && (
          <div className="auth-alert" role="alert">
            {errors.root.serverError.message}
          </div>
        )}

        <div className="two">
          <div className="field">
            <label htmlFor="fullName">Nama lengkap</label>
            <input
              id="fullName"
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
              className={errors.fullName ? 'input-error' : ''}
              {...register('fullName')}
            />
            {errors.fullName && <span className="field-error" role="alert">{errors.fullName.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              className={errors.username ? 'input-error' : ''}
              {...register('username')}
            />
            {errors.username && <span className="field-error" role="alert">{errors.username.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              className={errors.email ? 'input-error' : ''}
              {...register('email')}
            />
            {errors.email && <span className="field-error" role="alert">{errors.email.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="phoneNumber">Nomor telepon</label>
            <input
              id="phoneNumber"
              type="tel"
              autoComplete="tel"
              aria-invalid={Boolean(errors.phoneNumber)}
              className={errors.phoneNumber ? 'input-error' : ''}
              {...register('phoneNumber')}
            />
            {errors.phoneNumber && <span className="field-error" role="alert">{errors.phoneNumber.message}</span>}
          </div>
        </div>

        <h2>Ganti password</h2>
        <small>Kosongkan jika tidak ingin mengganti password.</small>
        <div className="two">
          <div className="field">
            <label htmlFor="currentPassword">Password lama</label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.currentPassword)}
              className={errors.currentPassword ? 'input-error' : ''}
              {...register('currentPassword')}
            />
            {errors.currentPassword && <span className="field-error" role="alert">{errors.currentPassword.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="newPassword">Password baru</label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.newPassword)}
              className={errors.newPassword ? 'input-error' : ''}
              {...register('newPassword')}
            />
            {errors.newPassword && <span className="field-error" role="alert">{errors.newPassword.message}</span>}
          </div>
          <div className="field">
            <label htmlFor="confirmPassword">Konfirmasi password baru</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className={errors.confirmPassword ? 'input-error' : ''}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && <span className="field-error" role="alert">{errors.confirmPassword.message}</span>}
          </div>
        </div>

        <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
          <button type="submit" className="btn on" disabled={isSubmitting}>
            {isSubmitting ? 'Menyimpan...' : 'Simpan perubahan'}
          </button>
        </div>
      </form>

      <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
        {user.role === 'organizer' && (
          <Link to="/organizer/dashboard" className="btn on">
            Buka Panel Organizer
          </Link>
        )}
        <button type="button" onClick={handleLogout} className="btn">
          Keluar
        </button>
      </div>
    </div>
  )
}
