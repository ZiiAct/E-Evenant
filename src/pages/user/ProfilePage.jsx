import { Navigate, useNavigate, useOutletContext } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { email, login, account } = useOutletContext()
  const { users, showToast } = useOrganizer()

  if (!email) {
    return <Navigate to="/login" replace />
  }

  const matchedUser = users.find((u) => u.email.toLowerCase() === email)
  const displayName = account?.fullName || matchedUser?.fullName

  return (
    <div className="box">
      <h1>Profil</h1>
      {displayName && <b>{displayName}</b>}
      <p>{email}</p>
      {account && <small>Username: {account.username}</small>}
      <button
        type="button"
        onClick={() => {
          login('')
          showToast('Anda telah keluar dari akun peserta.')
          navigate('/login')
        }}
        className="btn"
      >
        Keluar
      </button>
    </div>
  )
}
