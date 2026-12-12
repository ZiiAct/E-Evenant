import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, isLoading, logout } = useAuth()
  const { showToast } = useOrganizer()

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

  return (
    <div className="box" style={{ maxWidth: 520 }}>
      <h1>Profil</h1>
      <span className="role-badge">{roleLabel}</span>
      <b>{user.fullName}</b>
      <p>{user.email}</p>
      <small>Username: {user.username}</small>
      {user.jobTitle && <small>Jabatan: {user.jobTitle}</small>}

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
