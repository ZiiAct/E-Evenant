import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

function mapApiEvent(row) {
  return {
    eventId: String(row.id),
    title: row.title,
    description: row.description || '',
    startAt: row.start_at,
    endAt: row.end_at,
    location: row.location,
    quota: Number(row.quota || 0),
    confirmedCount: Number(row.confirmed_count || 0),
    remainingQuota: Number(row.remaining_quota ?? row.quota ?? 0),
    status: row.status,
  }
}

export default function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { email, account } = useOutletContext()
  const { refreshAuth } = useAuth()
  const {
    events,
    users,
    registrations,
    getEventStats,
    addParticipantRegistration,
    showToast,
  } = useOrganizer()

  const [dbEvent, setDbEvent] = useState(null)
  const [isLoadingEvent, setIsLoadingEvent] = useState(() => /^\d+$/.test(id || ''))
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    if (!id || !/^\d+$/.test(id)) {
      return undefined
    }

    fetch('/api/events', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active) return
        const found = Array.isArray(payload?.data)
          ? payload.data.find((row) => String(row.id) === id)
          : null
        setDbEvent(found ? mapApiEvent(found) : null)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingEvent(false)
      })

    return () => {
      active = false
    }
  }, [id])

  const contextEvent = events.find(
    (e) => e.eventId === id && e.status === 'published'
  )
  const event = dbEvent?.status === 'published' ? dbEvent : contextEvent

  if (isLoadingEvent && !event) {
    return (
      <div className="box">
        <p>Memuat detail event...</p>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="box">
        <p>Event tidak ditemukan.</p>
        <Link to="/" className="btn">Kembali ke Beranda</Link>
      </div>
    )
  }

  const isDbEvent = Boolean(dbEvent)
  const stats = getEventStats(id)
  const left = isDbEvent
    ? Math.max(0, dbEvent.remainingQuota)
    : Math.max(0, event.quota - stats.confirmedCount)
  const full = isDbEvent ? left === 0 : stats.isFull

  const normalizedEmail = (email || '').toLowerCase()
  const loggedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail)
  const defaultName = account?.fullName || loggedUser?.fullName || ''

  const submit = async (ev) => {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    const mail = form.get('email').trim().toLowerCase()

    if (isDbEvent) {
      if (!account) {
        showToast('Silakan masuk terlebih dahulu untuk mendaftar event.', 'warning')
        navigate('/login')
        return
      }

      setIsSubmitting(true)
      try {
        const res = await fetch('/api/registrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ eventId: Number(id) }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok) {
          showToast(data?.error || 'Gagal mendaftar event.', 'warning')
          return
        }
        await refreshAuth()
        showToast(`Pendaftaran berhasil! Tiket ${data.registration.ticketCode} diterbitkan.`)
        navigate('/tiket')
      } catch {
        showToast('Gagal terhubung ke server.', 'danger')
      } finally {
        setIsSubmitting(false)
      }
      return
    }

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
    ) {
      return showToast('Email ini sudah terdaftar di event tersebut.', 'warning')
    }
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
          <button type="submit" className="btn on" disabled={isSubmitting}>
            {isSubmitting ? 'Memproses...' : 'Daftar sekarang'}
          </button>
        </form>
      )}
    </div>
  )
}
