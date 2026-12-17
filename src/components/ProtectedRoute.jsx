import { useEffect, useRef } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useOrganizer } from '../context/OrganizerContext'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, isLoading, isAuthenticated } = useAuth()
  const { showToast } = useOrganizer()
  const location = useLocation()
  const navigate = useNavigate()
  const hasRedirectedRef = useRef(false)

  const isRoleDenied = Boolean(
    !isLoading &&
      isAuthenticated &&
      allowedRoles?.length &&
      !allowedRoles.includes(user.role)
  )

  useEffect(() => {
    if (isRoleDenied && !hasRedirectedRef.current) {
      hasRedirectedRef.current = true
      showToast('Akses ditolak: halaman ini khusus penyelenggara.', 'warning')
      navigate('/', { replace: true })
    } else if (!isRoleDenied) {
      hasRedirectedRef.current = false
    }
  }, [isRoleDenied, showToast, navigate])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#103a52] text-sm font-medium">
        Memeriksa sesi...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (isRoleDenied) {
    return null
  }

  return children ?? <Outlet />
}
