import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'
import { DEMO_PARTICIPANTS, findDemoParticipant } from './demoAccounts'

export default function ProfilePage() {
  const { email, login, demoUser } = useOutletContext()
  const { users, showToast } = useOrganizer()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  const matchedUser = users.find((u) => u.email.toLowerCase() === email)
  const displayName = demoUser?.fullName || matchedUser?.fullName

  const submit = (ev) => {
    ev.preventDefault()
    const key = identifier.trim().toLowerCase()
    const demo = findDemoParticipant(key)

    if (demo) {
      if (password !== demo.password) {
        showToast('Password salah untuk akun peserta demo.', 'danger')
        return
      }
      login(demo.email)
      setIdentifier('')
      setPassword('')
      showToast(`Berhasil masuk sebagai ${demo.fullName}.`)
      return
    }

    const participant = users.find(
      (u) =>
        u.role === 'participant' &&
        (u.email.toLowerCase() === key || u.username.toLowerCase() === key)
    )
    if (participant) {
      login(participant.email)
      setIdentifier('')
      setPassword('')
      showToast(`Berhasil masuk sebagai ${participant.fullName}.`)
      return
    }

    showToast(
      'Akun peserta tidak ditemukan. Gunakan peserta1, peserta2, atau peserta3.',
      'warning'
    )
  }

  return (
    <div className="two">
      <div className="box">
        <h1>{email ? 'Profil' : 'Masuk'}</h1>
        {email ? (
          <>
            {displayName && <b>{displayName}</b>}
            <p>{email}</p>
            {demoUser && <small>Username: {demoUser.username}</small>}
            <button
              type="button"
              onClick={() => {
                login('')
                showToast('Anda telah keluar dari akun peserta.')
              }}
              className="btn"
            >
              Keluar
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="stack">
            <input
              name="identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              placeholder="Email atau username (mis. peserta1)"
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
        )}
      </div>

      {!email && (
        <div className="box">
          <h2>Akun Demo Peserta</h2>
          <small>Klik akun di bawah untuk mengisi form login (password: Peserta123!):</small>
          <div className="demo-list">
            {DEMO_PARTICIPANTS.map((acc) => (
              <button
                key={acc.username}
                type="button"
                className="demo-item"
                onClick={() => {
                  setIdentifier(acc.email)
                  setPassword(acc.password)
                }}
              >
                <b>{acc.username}</b>
                <span>{acc.email}</span>
                <small>{acc.note}</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
