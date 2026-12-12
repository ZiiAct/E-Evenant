import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

export default function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { email, account } = useOutletContext()
  const { events, users, registrations, getEventStats, addParticipantRegistration, showToast } = useOrganizer()
  const event = events.find((e) => e.eventId === id && e.status === 'published')
  if (!event) {
    return (
      <div className="box">
        <p>Event tidak ditemukan.</p>
        <Link to="/" className="btn">Kembali ke Beranda</Link>
      </div>
    )
  }
  const stats = getEventStats(id)
  const full = stats.isFull
  const left = Math.max(0, event.quota - stats.confirmedCount)
  const normalizedEmail = (email || '').toLowerCase()
  const loggedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail)
  const defaultName = account?.fullName || loggedUser?.fullName || ''

  const submit = (ev) => {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    const mail = form.get('email').trim().toLowerCase()
    const user = users.find((u) => u.email.toLowerCase() === mail)
    const accountCodes = new Set(
      mail === normalizedEmail ? account?.ticketCodes || [] : []
    )
    if (
      registrations.some(
        (r) =>
          r.eventId === id &&
          r.status === 'confirmed' &&
          ((user && r.userId === user.userId) || accountCodes.has(r.ticketCode))
      )
    )
      return showToast('Email ini sudah terdaftar di event tersebut.', 'warning')
    addParticipantRegistration({ fullName: form.get('fullName'), email: mail, eventId: id })
    navigate('/tiket')
  }

  return (
    <div className="two">
      <div className="box">
        <Link to="/" className="underline">← Kembali ke Beranda</Link>
        <h1>{event.title}</h1>
        <small>{formatDateLong(event.startAt)}, {formatTimeWib(event.startAt)}, {event.location}</small>
        <small>{left ? `Sisa ${left} dari ${event.quota} kursi` : 'Kuota penuh'}</small>
        <p>{event.description}</p>
      </div>
      {full ? (
        <div className="box">
          <h2>Pendaftaran ditutup</h2>
          <p>Kuota penuh</p>
        </div>
      ) : (
        <form onSubmit={submit} className="box" key={email}>
          <h2>Daftar acara</h2>
          <input name="fullName" required defaultValue={defaultName} placeholder="Nama lengkap" />
          <input name="email" type="email" required defaultValue={email} placeholder="Email" />
          <button type="submit" className="btn on">Daftar sekarang</button>
        </form>
      )}
    </div>
  )
}
