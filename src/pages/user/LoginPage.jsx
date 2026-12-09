import { useState } from 'react'
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'

const SEED_USERS = {
  peserta1: {
    username: 'peserta1',
    email: 'peserta1@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta 1',
    ticketCodes: ['EVN-2026-A7K9Q2'],
  },
  peserta2: {
    username: 'peserta2',
    email: 'peserta2@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta 2',
    ticketCodes: ['EVN-2026-T4R9P1'],
  },
  peserta3: {
    username: 'peserta3',
    email: 'peserta3@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta 3',
    ticketCodes: ['EVN-2026-X1Y7W4'],
  },
}

// eslint-disable-next-line react-refresh/only-export-components
export function findParticipantAccount(identifier = '') {
  const key = identifier.trim().toLowerCase()
  return Object.values(SEED_USERS).find(
    (u) => u.email === key || u.username === key
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { email, login } = useOutletContext()
  const { users, showToast } = useOrganizer()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  if (email) {
    return <Navigate to="/profil" replace />
  }

  const submit = (ev) => {
    ev.preventDefault()
    const key = identifier.trim().toLowerCase()
    const seed = findParticipantAccount(key)

    if (seed) {
      if (password !== seed.password) {
        showToast('Email/username atau password salah.', 'danger')
        return
      }
      login(seed.email)
      showToast(`Berhasil masuk sebagai ${seed.fullName}.`)
      navigate('/tiket')
      return
    }

    const participant = users.find(
      (u) =>
        u.role === 'participant' &&
        (u.email.toLowerCase() === key || u.username.toLowerCase() === key)
    )
    if (participant) {
      login(participant.email)
      showToast(`Berhasil masuk sebagai ${participant.fullName}.`)
      navigate('/tiket')
      return
    }

    showToast('Akun peserta tidak ditemukan.', 'warning')
  }

  return (
    <div className="box" style={{ maxWidth: 440 }}>
      <h1>Masuk</h1>
      <small>
        Masuk ke akun peserta E-Evenant untuk melihat tiket dan mendaftar event.
      </small>
      <form onSubmit={submit} className="stack">
        <input
          name="identifier"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
          placeholder="Email atau username"
        />
        <input
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Password"
        />
        <button type="submit" className="btn on">
          Masuk
        </button>
      </form>
      <small>
        Kembali ke{' '}
        <Link to="/" className="underline">
          Beranda
        </Link>
        .
      </small>
    </div>
  )
}
