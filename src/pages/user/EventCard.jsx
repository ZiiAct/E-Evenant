import { Link, useOutletContext } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

const COLORS = ['#103a52', '#3b6f8c', '#1d7a52', '#a85b17']

export default function EventCard({ event }) {
  const { wishlist, toggleWish } = useOutletContext()
  const { categories, getEventStats } = useOrganizer()
  const index = categories.findIndex((c) => c.categoryId === event.categoryId)
  const color = COLORS[Math.max(0, index) % COLORS.length]
  const taken = getEventStats(event.eventId).confirmedCount
  const left = Math.max(0, event.quota - taken)
  const date = new Date(event.startAt)

  return (
    <article className="tix">
      <div className="day" style={{ background: color }}>
        <b>{date.getDate()}</b>
        {date.toLocaleDateString('id-ID', { month: 'short' })}
      </div>
      <div className="in">
        <div className="top">
          <strong style={{ color }}>{categories[index]?.name}</strong>
          <button type="button" className="love" aria-label="Wishlist" onClick={() => toggleWish(event.eventId)}>
            {wishlist.includes(event.eventId) ? '♥' : '♡'}
          </button>
        </div>
        <h2>{event.title}</h2>
        <small>{formatDateLong(event.startAt)}, {formatTimeWib(event.startAt)}<br />{event.location}</small>
        <small>{left ? `Sisa ${left} kursi` : 'Kuota penuh'}</small>
        <div className="track"><i style={{ width: `${Math.min(100, (taken / event.quota) * 100)}%` }} /></div>
        <Link to={`/event/${event.eventId}`} className="btn on">Lihat detail</Link>
      </div>
    </article>
  )
}
