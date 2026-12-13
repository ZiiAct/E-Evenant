
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useOrganizer } from '../context/OrganizerContext'
import '../pages/user/User.css'

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export default function UserLayout() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { showToast } = useOrganizer()
  const [wishlist, setWishlist] = useState(() => read('ev-wishlist', []))
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const closeSidebar = () => setIsSidebarOpen(false)

  const handleLogout = async () => {
    await logout()
    closeSidebar()
    showToast('Anda telah keluar dari akun.')
    navigate('/login', { replace: true })
  }

  const save = (key, value, set) => {
    localStorage.setItem(key, JSON.stringify(value))
    set(value)
  }

  const toggleWish = (id) =>
    save(
      'ev-wishlist',
      wishlist.includes(id)
        ? wishlist.filter((x) => x !== id)
        : [...wishlist, id],
      setWishlist
    )

  const displayName =
    user?.fullName || (user?.email ? user.email.split('@')[0] : '')

  return (
    <div className={`u ${isSidebarOpen ? 'sidebar-open' : ''}`}>

      <button
        type="button"
        className="u-sidebar-backdrop"
        onClick={closeSidebar}
        aria-label="Tutup navigasi"
        tabIndex={isSidebarOpen ? 0 : -1}
      />

      <nav
        id="user-sidebar"
        className="u-sidebar"
        aria-label="Navigasi Peserta"
      >
        <div className="u-sidebar-heading">
          <b>E-Evenant</b>

          <button
            type="button"
            className="u-sidebar-close"
            onClick={closeSidebar}
            aria-label="Tutup sidebar"
          >
            &times;
          </button>
        </div>

        <NavLink to="/" end onClick={closeSidebar}>
          Beranda
        </NavLink>

        <NavLink to="/wishlist" onClick={closeSidebar}>
          Wishlist
        </NavLink>

        <NavLink to="/tiket" onClick={closeSidebar}>
          Tiket Saya
        </NavLink>

        {user?.role === 'organizer' && (
          <NavLink
            to="/organizer/dashboard"
            onClick={closeSidebar}
          >
            Panel Organizer
          </NavLink>
        )}

        <NavLink
          to={user ? '/profil' : '/login'}
          className="me"
          onClick={closeSidebar}
        >
          <i>{displayName ? displayName[0].toUpperCase() : '?'}</i>
          <span>{displayName ? displayName.split(' ')[0] : 'Masuk'}</span>
        </NavLink>

        {user && (
          <button type="button" className="u-logout" onClick={handleLogout}>
            Keluar
          </button>
        )}
      </nav>

      <main>
        <div className="u-mobile-header">
          <button
            type="button"
            className="u-hamburger"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Buka sidebar"
            aria-expanded={isSidebarOpen}
            aria-controls="user-sidebar"
          >
            &#9776;
          </button>

          <b>E-Evenant</b>
        </div>

        <Outlet
          context={{
            user,
            email: user?.email || '',
            account: user,
            logout,
            wishlist,
            toggleWish,
          }}
        />
      </main>

      <Toast />
    </div>
  )
}


//tes cuy