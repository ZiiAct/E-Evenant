import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import TicketQrGraphic from '../../components/TicketQrGraphic'
import { useAuth } from '../../context/AuthContext'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

export default function TicketsPage() {
  const { email, account } = useOutletContext()
  const { refreshAuth } = useAuth()
  const {
    users,
    events,
    registrations,
    checkins,
    cancelRegistration,
    showToast,
  } = useOrganizer()

  const [dbTickets, setDbTickets] = useState([])
  const [isLoading, setIsLoading] = useState(Boolean(account))

  const fetchMyTickets = useCallback(async () => {
    if (!account) return
    try {
      const res = await fetch('/api/registrations/my', { credentials: 'include' })
      if (!res.ok) return
      const payload = await res.json().catch(() => null)
      if (Array.isArray(payload?.data)) {
        setDbTickets(payload.data)
      }
    } finally {
      setIsLoading(false)
    }
  }, [account])

  useEffect(() => {
    if (!account) return
    fetchMyTickets()
  }, [account, fetchMyTickets])

  const normalizedEmail = (email || '').toLowerCase()
  const user = normalizedEmail
    ? users.find((u) => u.email.toLowerCase() === normalizedEmail)
    : undefined

  const localMine = useMemo(() => {
    const accountCodes = new Set(account?.ticketCodes || [])
    return registrations
      .filter(
        (r) =>
          (user && r.userId === user.userId) ||
          accountCodes.has(r.ticketCode)
      )
      .map((r) => {
        const event = events.find((e) => e.eventId === r.eventId)
        const isCheckedIn = checkins.some(
          (c) => c.registrationId === r.registrationId
        )
        return {
          registrationId: r.registrationId,
          ticketCode: r.ticketCode,
          status: r.status,
          eventTitle: event?.title || 'Event',
          eventStartAt: event?.startAt || null,
          eventLocation: event?.location || '',
          isCheckedIn,
          isDb: false,
        }
      })
  }, [registrations, user, account?.ticketCodes, events, checkins])

  const mine = useMemo(() => {
    const seen = new Set(dbTickets.map((t) => t.ticketCode))
    const merged = dbTickets.map((t) => ({ ...t, isDb: true }))
    for (const localItem of localMine) {
      if (!seen.has(localItem.ticketCode)) {
        merged.push(localItem)
      }
    }
    return merged
  }, [dbTickets, localMine])

  const handleCancel = async (ticket) => {
    if (!ticket.isDb) {
      cancelRegistration(ticket.registrationId)
      return
    }
    try {
      const res = await fetch(
        `/api/registrations/${encodeURIComponent(ticket.registrationId)}/cancel`,
        {
          method: 'POST',
          credentials: 'include',
        }
      )
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        showToast(data?.error || 'Gagal membatalkan tiket.', 'warning')
        return
      }
      showToast('Pendaftaran berhasil dibatalkan.')
      await fetchMyTickets()
      await refreshAuth()
    } catch {
      showToast('Gagal terhubung ke server.', 'danger')
    }
  }

  return (
    <>
      <h1>Tiket Saya</h1>
      {isLoading && <p>Memuat tiket...</p>}
      {!isLoading && !mine.length && (
        <p>
          Belum ada tiket.{' '}
          {!account ? (
            <>
              <Link to="/login" className="underline">
                Masuk
              </Link>{' '}
              atau{' '}
            </>
          ) : null}
          <Link to="/" className="underline">
            daftar event
          </Link>{' '}
          terlebih dahulu.
        </p>
      )}
      <div className="cards">
        {mine.map((t) => (
          <article key={t.registrationId} className="box">
            <b>{t.eventTitle}</b>
            {t.eventStartAt && (
              <small>
                {formatDateLong(t.eventStartAt)}, {formatTimeWib(t.eventStartAt)}
                <br />
                {t.eventLocation}
              </small>
            )}
            {t.status === 'confirmed' ? (
              <>
                <TicketQrGraphic code={t.ticketCode} />
                <span>{t.ticketCode}</span>
                {t.isCheckedIn ? (
                  <span className="status-ok">Sudah Check-in</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCancel(t)}
                    className="btn"
                  >
                    Batalkan
                  </button>
                )}
              </>
            ) : (
              <span className="text-orange-full">Dibatalkan</span>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
