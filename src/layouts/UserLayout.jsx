import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Toast from '../components/Toast'
import { useOrganizer } from '../context/OrganizerContext'
import { findDemoParticipant } from '../pages/user/demoAccounts'
import '../pages/user/User.css'

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export default function UserLayout() {
  const { users } = useOrganizer()
  const [email, setEmail] = useState(() => read('ev-email', ''))
  const [wishlist, setWishlist] = useState(() => read('ev-wishlist', []))

  const save = (key, value, set) => {
    localStorage.setItem(key, JSON.stringify(value))
    set(value)
  }

  const login = (value) => save('ev-email', value.trim().toLowerCase(), setEmail)

  const toggleWish = (id) =>
    save(
      'ev-wishlist',
      wishlist.includes(id)
        ? wishlist.filter((x) => x !== id)
        : [...wishlist, id],
      setWishlist
    )

  const demoUser = findDemoParticipant(email)
  const matchedUser = users.find((u) => u.email.toLowerCase() === email)
  const displayName =
    demoUser?.fullName ||
    matchedUser?.fullName ||
    (email ? email.split('@')[0] : '')

  return (
    <div className="u">
      <nav aria-label="Navigasi Peserta">
        <b>E-Evenant</b>
        <NavLink to="/" end>
          Beranda
        </NavLink>
        <NavLink to="/wishlist">Wishlist</NavLink>
        <NavLink to="/tiket">Tiket Saya</NavLink>
        <NavLink to="/profil" className="me">
          <i>{displayName ? displayName[0].toUpperCase() : '?'}</i>
          <span>{displayName ? displayName.split(' ')[0] : 'Masuk'}</span>
        </NavLink>
      </nav>
      <main>
        <Outlet context={{ email, login, wishlist, toggleWish, demoUser }} />
      </main>
      <Toast />
    </div>
  )
}
