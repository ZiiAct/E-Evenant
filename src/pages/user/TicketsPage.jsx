import { Link, useOutletContext } from 'react-router-dom'
import TicketQrGraphic from '../../components/TicketQrGraphic'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

export default function TicketsPage() {
  const { email, account } = useOutletContext()
  const { users, events, registrations, checkins, cancelRegistration } = useOrganizer()
  const normalizedEmail = (email || '').toLowerCase()
  const user = normalizedEmail
    ? users.find((u) => u.email.toLowerCase() === normalizedEmail)
    : undefined
  const accountCodes = new Set(account?.ticketCodes || [])
  const mine = registrations.filter(
    (r) =>
      (user && r.userId === user.userId) ||
      accountCodes.has(r.ticketCode)
  )

  return (
    <>
      <h1>Tiket Saya</h1>
      {!mine.length && (
        <p>
          Belum ada tiket.{' '}
          <Link to="/login" className="underline">
            Masuk
          </Link>{' '}
          atau daftar event dulu.
        </p>
      )}
      <div className="cards">
        {mine.map((r) => {
          const event = events.find((e) => e.eventId === r.eventId)
          const isCheckedIn = checkins.some(
            (c) => c.registrationId === r.registrationId
          )
          return (
            <article key={r.registrationId} className="box">
              <b>{event?.title}</b>
              {event && (
                <small>
                  {formatDateLong(event.startAt)}, {formatTimeWib(event.startAt)}
                  <br />
                  {event.location}
                </small>
              )}
              {r.status === 'confirmed' ? (
                <>
                  <TicketQrGraphic code={r.ticketCode} />
                  <span>{r.ticketCode}</span>
                  {isCheckedIn ? (
                    <span className="status-ok">Sudah Check-in</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cancelRegistration(r.registrationId)}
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
          )
        })}
      </div>
    </>
  )
}
