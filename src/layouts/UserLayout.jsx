import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import '../pages/user/User.css'

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export default function UserLayout() {
  const { user, logout } = useAuth()
  const [wishlist, setWishlist] = useState(() => read('ev-wishlist', []))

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
    <div className="u">
      <nav aria-label="Navigasi Peserta">
        <b>E-Evenant</b>
        <NavLink to="/" end>
          Beranda
        </NavLink>
        <NavLink to="/wishlist">Wishlist</NavLink>
        <NavLink to="/tiket">Tiket Saya</NavLink>
        {user?.role === 'organizer' && (
          <NavLink to="/organizer/dashboard">Panel Organizer</NavLink>
        )}
        <NavLink to={user ? '/profil' : '/login'} className="me">
          <i>{displayName ? displayName[0].toUpperCase() : '?'}</i>
          <span>{displayName ? displayName.split(' ')[0] : 'Masuk'}</span>
        </NavLink>
      </nav>
      <main>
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
